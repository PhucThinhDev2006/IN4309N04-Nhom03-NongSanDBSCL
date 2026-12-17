using System.Text.Json;
using NongSanDBSCL.Domain.Enums;
using NongSanDBSCL.Domain.Exceptions;

namespace NongSanDBSCL.Domain.Entities;

public sealed class HarvestBatch
{
    private readonly List<CultivationLog> _logs = [];

    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid ProductId { get; private set; }
    public string BatchCode { get; private set; } = "";
    public string Season { get; private set; } = "";
    public int AvailableQuantity { get; private set; }
    public BatchStatus Status { get; private set; } = BatchStatus.Draft;
    public DateOnly? HarvestedAt { get; private set; }
    public string? QrCode { get; private set; }
    public string? HarvestImagesJson { get; private set; }
    public string? RecallReason { get; private set; }
    public byte[] RowVersion { get; private set; } = []; // SQL Server Concurrency Token
    public IReadOnlyCollection<CultivationLog> Logs => _logs.AsReadOnly();

    private HarvestBatch() { }

    public static HarvestBatch Create(Guid productId, string batchCode, string season, int initialQuantity)
    {
        if (string.IsNullOrWhiteSpace(batchCode))
        {
            throw new DomainException("Mã lô không được để trống.");
        }
        if (initialQuantity <= 0)
        {
            throw new DomainException("Sản lượng lô phải lớn hơn 0.");
        }
        return new HarvestBatch 
        { 
            ProductId = productId, 
            BatchCode = batchCode.Trim().ToUpperInvariant(), 
            Season = season.Trim(), 
            AvailableQuantity = initialQuantity 
        };
    }

    // Luật bất biến: đã chốt lô thì cấm thêm/sửa nhật ký
    public CultivationLog AddLog(LogActivityType type, DateOnly appliedAt, int quarantineDays, string note)
    {
        if (Status >= BatchStatus.Sealed)
        {
            throw new DomainException("Lô hàng đã chốt, không thể chỉnh sửa nhật ký canh tác.");
        }
        if (Status == BatchStatus.Draft)
        {
            Status = BatchStatus.Growing;
        }
        var log = CultivationLog.Create(Id, type, appliedAt, quarantineDays, note);
        _logs.Add(log);
        return log;
    }

    // Luật xóa lô: chỉ xóa khi còn nháp và chưa bán
    public void EnsureCanDelete(bool hasOrders)
    {
        if (Status != BatchStatus.Draft || hasOrders)
        {
            throw new DomainException("Chỉ được xóa lô khi còn ở trạng thái Nháp và chưa phát sinh đơn hàng.");
        }
    }

    public DateOnly? GetSafeHarvestDate() => _logs.Where(l => l.QuarantineDays > 0).Select(l => (DateOnly?)l.AppliedAt.AddDays(l.QuarantineDays)).Max();

    // Luật cách ly thuốc (PHI) & phát hành tem QR (kèm tối đa 4 ảnh thu hoạch thực tế khóa bất biến)
    public void SealAndHarvest(DateOnly harvestDate, IReadOnlyList<string>? harvestImages = null)
    {
        if (Status is not (BatchStatus.Draft or BatchStatus.Growing))
        {
            throw new DomainException("Lô hàng không ở trạng thái có thể thu hoạch.");
        }
        var safeDate = GetSafeHarvestDate();
        if (safeDate.HasValue && harvestDate < safeDate.Value)
        {
            throw new DomainException($"Chưa hết thời gian cách ly thuốc. Ngày thu hoạch an toàn từ {safeDate.Value:dd/MM/yyyy}.");
        }
        if (harvestImages is { Count: > 0 })
        {
            var cleaned = harvestImages
                .Where(u => !string.IsNullOrWhiteSpace(u))
                .Select(u => u.Trim())
                .Take(4)
                .ToList();
            if (cleaned.Count > 0)
            {
                HarvestImagesJson = JsonSerializer.Serialize(cleaned);
            }
        }
        Status = BatchStatus.Sealed;
        HarvestedAt = harvestDate;
        QrCode = $"QR-{BatchCode}";
    }

    public IReadOnlyList<string> GetHarvestImages() => ParseImages(HarvestImagesJson);

    public static IReadOnlyList<string> ParseImages(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return [];
        try
        {
            return JsonSerializer.Deserialize<List<string>>(json) ?? [];
        }
        catch
        {
            return [];
        }
    }

    public void PublishForSale()
    {
        if (Status != BatchStatus.Sealed) 
        {
            throw new DomainException("Chỉ mở bán lô đã chốt thu hoạch.");
        }
        Status = BatchStatus.OnSale;
    }

    // Chống âm tồn kho (Nghiệp vụ 2)
    public void DeductStock(int quantity)
    {
        if (Status != BatchStatus.OnSale) 
        {
            throw new DomainException("Lô hàng hiện không mở bán.");
        }
        if (quantity <= 0 || AvailableQuantity < quantity)
        {
            throw new DomainException("Tồn kho không đủ.");
        }
        AvailableQuantity -= quantity;
        if (AvailableQuantity == 0)
        {
            Status = BatchStatus.SoldOut;
        }
    }

    public void Recall(string reason)
    {
        if (string.IsNullOrWhiteSpace(reason))
        {
            throw new DomainException("Phải nhập lý do thu hồi lô.");
        }
        Status = BatchStatus.Recalled;
        RecallReason = reason.Trim();
    }
}

// Bất biến tuyệt đối: không có hàm Update hay public setter
public sealed class CultivationLog
{
    public Guid Id { get; private set; } = Guid.NewGuid();
    public Guid BatchId { get; private set; }
    public LogActivityType ActivityType { get; private set; }
    public DateOnly AppliedAt { get; private set; }
    public int QuarantineDays { get; private set; }
    public string Note { get; private set; } = "";
    public DateTime RecordedAt { get; private set; } = DateTime.UtcNow;

    private CultivationLog() { }

    internal static CultivationLog Create(Guid batchId, LogActivityType type, DateOnly appliedAt, int quarantineDays, string note)
    {
        if (quarantineDays < 0)
        {
            throw new DomainException("Số ngày cách ly không được âm.");
        }
        return new CultivationLog 
        { 
            BatchId = batchId, 
            ActivityType = type, 
            AppliedAt = appliedAt, 
            QuarantineDays = quarantineDays, 
            Note = note.Trim() 
        };
    }
}