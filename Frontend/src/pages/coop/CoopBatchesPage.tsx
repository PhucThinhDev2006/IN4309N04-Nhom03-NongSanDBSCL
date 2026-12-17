import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  ImagePlus,
  Lock,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PublicTrace } from '../../types/api';
import { ACTIVITY_TYPES, BATCH_STATUS_META, formatDate } from '../../lib/format';
import { compressImageToDataUrl } from '../../lib/imageUpload';
import { motionTokens } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface BatchSummary {
  id: string;
  productId: string;
  batchCode: string;
  season: string;
  availableQuantity: number;
  status: string;
  harvestedAt?: string;
  safeHarvestDate?: string;
  qrCode?: string;
}

const ACTIVITY_LABELS: Record<string, string> = {
  Planting: 'Gieo trồng / Xuống giống',
  Watering: 'Tưới tiêu chăm sóc',
  Fertilizing: 'Bón phân hữu cơ / vi sinh',
  Pesticide: 'Phun thuốc BVTV (có cách ly)',
  Harvesting: 'Thu hoạch & đóng gói',
};

/* UI 12 — Quản lý Lô hàng, Nhật ký Canh tác & Tem QR (chuẩn bố cục Stitch) */
export function CoopBatchesPage() {
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Chi tiết nhật ký canh tác của lô đang chọn (tải từ GET /api/trace/{batchCode})
  const [traceData, setTraceData] = useState<PublicTrace | null>(null);
  const [traceLoading, setTraceLoading] = useState(false);
  const qrWrapRef = useRef<HTMLDivElement>(null);

  // Create batch modal
  const [showCreate, setShowCreate] = useState(false);
  const [productId, setProductId] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [season, setSeason] = useState('VuHe2026');
  const [initialQuantity, setInitialQuantity] = useState('100');

  // Slide-over Drawer for Cultivation Log & Harvest
  const [drawerBatch, setDrawerBatch] = useState<BatchSummary | null>(null);
  const [activityType, setActivityType] = useState(4); // Pesticide
  const [appliedAt, setAppliedAt] = useState(new Date().toISOString().slice(0, 10));
  const [quarantineDays, setQuarantineDays] = useState('14');
  const [note, setNote] = useState('');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [harvestPhotos, setHarvestPhotos] = useState<(string | null)[]>([null, null, null, null]);
  const [busy, setBusy] = useState(false);

  const HARVEST_PHOTO_LABELS = ['1. Vườn thu hoạch', '2. Cận cảnh nông sản', '3. Đóng gói / Phân loại', '4. Kiện hàng & Tem QR'];

  const handleHarvestPhotoPick = async (slotIndex: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    try {
      const next = [...harvestPhotos];
      const picked = Array.from(files).slice(0, 4 - slotIndex);
      for (let i = 0; i < picked.length; i++) {
        next[slotIndex + i] = await compressImageToDataUrl(picked[i], 900, 0.76);
      }
      setHarvestPhotos(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xử lý ảnh lô thu hoạch.');
    }
  };

  const loadBatches = () => {
    setLoading(true);
    setError(null);
    api
      .get<BatchSummary[]>('/api/batches/me')
      .then((res) => {
        setBatches(res.data);
        setSelectedId((prev) =>
          prev && res.data.some((b) => b.id === prev) ? prev : res.data[0]?.id ?? null
        );
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBatches();
  }, []);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) => b.batchCode.toLowerCase().includes(q) || b.season.toLowerCase().includes(q)
    );
  }, [batches, search]);

  const selectedBatch = useMemo(
    () => batches.find((b) => b.id === selectedId) ?? filteredBatches[0] ?? null,
    [batches, selectedId, filteredBatches]
  );

  const loadTrace = (code: string) => {
    setTraceLoading(true);
    api
      .get<PublicTrace>(`/api/trace/${encodeURIComponent(code)}`)
      .then((res) => setTraceData(res.data))
      .catch(() => setTraceData(null))
      .finally(() => setTraceLoading(false));
  };

  useEffect(() => {
    if (!selectedBatch) {
      setTraceData(null);
      return;
    }
    loadTrace(selectedBatch.batchCode);
  }, [selectedBatch?.batchCode]);

  const handleDownloadQr = () => {
    if (!selectedBatch || !qrWrapRef.current) return;
    const canvas = qrWrapRef.current.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `tem-qr-${selectedBatch.batchCode}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/batches', {
        productId: productId.trim(),
        batchCode: batchCode.trim(),
        season: season.trim(),
        initialQuantity: Number(initialQuantity),
      });
      setShowCreate(false);
      setBatchCode('');
      setNotice('Đã tạo lô thu hoạch mới ở trạng thái Bản nháp.');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerBatch) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<{ safeHarvestDate?: string }>(`/api/batches/${drawerBatch.id}/logs`, {
        activityType,
        appliedAt,
        quarantineDays: Number(quarantineDays),
        note: note.trim(),
      });
      setNotice(
        data.safeHarvestDate
          ? `Đã ghi nhật ký canh tác. Ngày an toàn để thu hoạch sớm nhất: ${formatDate(data.safeHarvestDate)}.`
          : 'Đã ghi nhận nhật ký canh tác.'
      );
      setNote('');
      loadBatches();
      loadTrace(drawerBatch.batchCode);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleHarvest = async () => {
    if (!drawerBatch) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = harvestPhotos.filter((u): u is string => Boolean(u));
      const { data } = await api.post<{ qrCode: string }>(`/api/batches/${drawerBatch.id}/harvest`, {
        harvestDate,
        harvestImages: uploaded.length > 0 ? uploaded : undefined,
      });
      setNotice(
        `Đã chốt sổ thu hoạch & cấp mã QR: ${data.qrCode}${uploaded.length > 0 ? ` (đã khóa kèm ${uploaded.length} ảnh thực tế)` : ''}. Nhật ký hiện đã khóa bất biến.`
      );
      const code = drawerBatch.batchCode;
      setDrawerBatch(null);
      setHarvestPhotos([null, null, null, null]);
      loadBatches();
      loadTrace(code);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (id: string) => {
    setError(null);
    try {
      await api.post(`/api/batches/${id}/publish`);
      setNotice('Đã mở bán lô hàng công khai lên sàn!');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Xóa lô bản nháp này?')) return;
    setError(null);
    try {
      await api.delete(`/api/batches/${id}`);
      setNotice('Đã xóa lô bản nháp.');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const canEditSelected = selectedBatch && (selectedBatch.status === 'Draft' || selectedBatch.status === 'Growing');
  const qrUrl = selectedBatch
    ? `${window.location.origin}/truy-xuat/${encodeURIComponent(selectedBatch.batchCode)}`
    : '';

  return (
    <div className="space-y-6">
      {/* Header chuẩn Stitch */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-muted">
            Cổng HTX <span className="mx-1">›</span> <span className="font-semibold text-primary">Lô hàng &amp; Tem QR</span>
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">Quản lý Lô hàng &amp; Tem QR</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" /> Tạo lô thu hoạch mới
        </button>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <StatusView
        loading={loading}
        error={error}
        empty={!loading && !error && batches.length === 0}
        emptyText="Chưa có lô thu hoạch nào. Hãy tạo lô đầu tiên."
      />

      {/* Bảng Danh sách Lô hàng (tìm kiếm + chọn dòng) */}
      {!loading && batches.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base font-bold text-ink">Danh sách Lô hàng</h2>
              <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold text-slate-muted">
                {filteredBatches.length} lô
              </span>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã lô, vụ mùa..."
                className="h-9 w-full rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline bg-mist/50 text-xs text-slate-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Mã lô</th>
                  <th className="px-5 py-3 font-semibold">Vụ mùa</th>
                  <th className="px-5 py-3 font-semibold">Ngày thu hoạch / Cách ly</th>
                  <th className="px-5 py-3 font-semibold">Tồn kho</th>
                  <th className="px-5 py-3 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredBatches.map((b) => {
                  const meta = BATCH_STATUS_META[b.status] ?? {
                    label: b.status,
                    tone: 'bg-mist text-slate-muted border-hairline',
                  };
                  const isSelected = selectedBatch?.id === b.id;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setSelectedId(b.id)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-primary-soft/50' : 'hover:bg-canvas/70'
                      }`}
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-primary">{b.batchCode}</td>
                      <td className="px-5 py-3.5 text-xs text-ink">Vụ {b.season}</td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-muted">
                        {b.harvestedAt
                          ? formatDate(b.harvestedAt)
                          : b.safeHarvestDate
                            ? `An toàn từ ${formatDate(b.safeHarvestDate)}`
                            : 'Chưa chốt'}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-ink tabular-nums">
                        {b.availableQuantity.toLocaleString('vi-VN')}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
                          ● {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2">
                          {b.status === 'Sealed' && (
                            <button
                              type="button"
                              onClick={() => handlePublish(b.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-primary-hover"
                            >
                              <Rocket className="h-3 w-3" /> Mở bán
                            </button>
                          )}
                          {b.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => handleDelete(b.id)}
                              title="Xóa bản nháp"
                              className="rounded-lg p-1 text-slate-muted hover:bg-recall-soft hover:text-recall"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedId(b.id)}
                            className={`text-xs font-semibold ${
                              isSelected ? 'text-primary' : 'text-slate-muted hover:text-ink'
                            }`}
                          >
                            {isSelected ? 'Đang chọn' : 'Xem chi tiết'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Hàng 2 chuẩn Stitch: 8 cột Nhật ký canh tác lô đang chọn + 4 cột Tem QR Truy xuất Nguồn gốc */}
      {!loading && selectedBatch && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cột trái: Nhật ký canh tác timeline */}
          <div className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">
                  Nhật ký canh tác lô {selectedBatch.batchCode}
                </h2>
                <p className="mt-0.5 text-xs text-slate-muted">
                  {traceData?.productName ? `${traceData.productName} • ` : ''}
                  Vụ {selectedBatch.season}
                  {traceData?.certificateType ? ` • Tiêu chuẩn ${traceData.certificateType}` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {canEditSelected ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setDrawerBatch(selectedBatch)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary-soft px-3 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                    >
                      <Lock className="h-3.5 w-3.5" /> Chốt sổ thu hoạch &amp; Cấp mã QR
                    </button>
                    <button
                      type="button"
                      onClick={() => setDrawerBatch(selectedBatch)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-xs font-semibold text-ink hover:bg-mist"
                    >
                      <Plus className="h-3.5 w-3.5" /> Thêm mốc canh tác
                    </button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary">
                    <ShieldCheck className="h-4 w-4" /> Nhật ký đã khóa bất biến
                  </span>
                )}
              </div>
            </div>

            {traceData?.harvestImages && traceData.harvestImages.length > 0 && (
              <div className="mt-4 border-b border-hairline pb-4">
                <p className="mb-2 text-xs font-bold text-ink">
                  Ảnh thực tế lô thu hoạch ({traceData.harvestImages.length} ảnh đã khóa)
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {traceData.harvestImages.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt={`Ảnh thu hoạch ${i + 1}`}
                      className="h-20 w-full rounded-xl border border-hairline object-cover"
                    />
                  ))}
                </div>
              </div>
            )}

            {traceLoading ? (
              <div className="space-y-3 py-6">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-mist" />
                ))}
              </div>
            ) : !traceData || traceData.cultivationLogs.length === 0 ? (
              <div className="py-10 text-center">
                <Sprout className="mx-auto h-8 w-8 text-slate-muted/50" />
                <p className="mt-2 text-sm font-medium text-ink">Chưa có mốc nhật ký canh tác nào</p>
                <p className="mt-1 text-xs text-slate-muted">
                  Ghi nhận đầy đủ các mốc bón phân, phun thuốc và cách ly trước khi chốt thu hoạch để minh bạch nguồn gốc.
                </p>
                {canEditSelected && (
                  <button
                    type="button"
                    onClick={() => setDrawerBatch(selectedBatch)}
                    className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
                  >
                    <ClipboardList className="h-3.5 w-3.5" /> Ghi mốc nhật ký đầu tiên
                  </button>
                )}
              </div>
            ) : (
              <ol className="relative mt-5 space-y-5 border-l-2 border-primary/20 pl-6">
                {traceData.cultivationLogs.map((log, idx) => (
                  <li key={`${log.recordedAt}-${idx}`} className="relative">
                    <span className="absolute -left-[31px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary-soft ring-4 ring-surface">
                      <span className="h-2 w-2 rounded-full bg-primary" />
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">
                        {ACTIVITY_LABELS[log.activityType] ?? log.activityType}
                      </p>
                      <span className="font-mono text-xs text-slate-muted">{formatDate(log.appliedAt)}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-muted">{log.note}</p>
                    {log.quarantineDays > 0 && (
                      <span className="mt-1.5 inline-block rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber-warn">
                        Cách ly an toàn: {log.quarantineDays} ngày
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Cột phải: Tem QR Truy xuất Nguồn gốc + Tải PNG */}
          <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-4">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-ink">Tem QR Truy xuất Nguồn gốc</h2>
                <CheckCircle2 className="h-4 w-4 text-primary" />
              </div>

              <div className="mt-4 rounded-2xl border border-hairline bg-canvas/70 p-4 text-center">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink">
                  {traceData?.cooperativeName ?? 'HỢP TÁC XÃ NÔNG SẢN ĐBSCL'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-muted">
                  Truy xuất nguồn gốc {traceData?.certificateType ?? 'VietGAP'}
                </p>

                <div
                  ref={qrWrapRef}
                  className="mx-auto my-4 inline-flex rounded-xl border border-hairline bg-white p-2.5 shadow-2xs"
                >
                  <QRCodeCanvas value={qrUrl} size={164} includeMargin />
                </div>

                <div className="flex items-center justify-between border-t border-hairline pt-3 text-xs">
                  <span className="font-semibold text-slate-muted">MÃ LÔ</span>
                  <span className="font-mono font-bold text-primary">{selectedBatch.batchCode}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <button
                type="button"
                onClick={handleDownloadQr}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
              >
                <Download className="h-4 w-4" /> Tải xuống Tem QR (PNG)
              </button>
              <Link
                to={`/truy-xuat/${encodeURIComponent(selectedBatch.batchCode)}`}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-xs font-semibold text-ink hover:bg-mist"
              >
                Mở trang truy xuất công khai <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Create Batch Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.snappy}
            onSubmit={handleCreateBatch}
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-surface p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Tạo lô thu hoạch mới</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Mã sản phẩm</label>
              <input
                type="text"
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                placeholder="Dán mã sản phẩm của HTX..."
                className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-xs outline-none focus:border-primary"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Mã lô</label>
                <input
                  type="text"
                  required
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="XOAI-DT-2026-02"
                  className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Vụ mùa</label>
                <input
                  type="text"
                  required
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline px-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Sản lượng dự kiến</label>
              <input
                type="number"
                min={1}
                required
                value={initialQuantity}
                onChange={(e) => setInitialQuantity(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? 'Đang tạo...' : 'Tạo lô bản nháp'}
            </button>
          </motion.form>
        </div>
      )}

      {/* Slide-over Drawer: Nhật ký canh tác & Chốt thu hoạch QR */}
      {drawerBatch && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-xs">
          <motion.div
            initial={{ x: 420 }}
            animate={{ x: 0 }}
            transition={motionTokens.spring.snappy}
            className="h-full w-full max-w-md overflow-y-auto bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-hairline pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-primary">{drawerBatch.batchCode}</p>
                <h2 className="font-display text-lg font-bold text-ink">Nhật ký Canh tác &amp; Chốt sổ QR</h2>
              </div>
              <button type="button" onClick={() => setDrawerBatch(null)} className="rounded-lg p-1.5 text-slate-muted hover:bg-mist">
                <X className="h-5 w-5" />
              </button>
            </div>

            {drawerBatch.safeHarvestDate && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-soft p-3.5 text-xs font-semibold text-amber-warn">
                Ngày thu hoạch an toàn sớm nhất (hết cách ly thuốc): {formatDate(drawerBatch.safeHarvestDate)}
              </div>
            )}

            {/* Add Cultivation Log */}
            <form onSubmit={handleAddLog} className="mt-5 space-y-3 border-b border-hairline pb-6">
              <p className="text-sm font-bold text-ink">1. Ghi thêm mốc nhật ký canh tác</p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Hoạt động</label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm outline-none focus:border-primary"
                >
                  {ACTIVITY_TYPES.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Ngày thực hiện</label>
                  <input
                    type="date"
                    required
                    value={appliedAt}
                    onChange={(e) => setAppliedAt(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Số ngày cách ly</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={quarantineDays}
                    onChange={(e) => setQuarantineDays(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Ghi chú chi tiết</label>
                <textarea
                  rows={2}
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tên chế phẩm, liều lượng, tình trạng vườn..."
                  className="w-full rounded-xl border border-hairline p-2.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="h-10 w-full rounded-xl border border-primary bg-primary-soft text-xs font-semibold text-primary hover:bg-primary hover:text-white disabled:opacity-50"
              >
                Lưu mốc nhật ký
              </button>
            </form>

            {/* Seal & Issue QR */}
            <div className="mt-5 space-y-3">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                <Lock className="h-4 w-4 text-primary" /> 2. Chốt thu hoạch &amp; Cấp mã QR
              </p>
              <p className="text-xs text-slate-muted">
                Hệ thống sẽ kiểm tra đã qua hết ngày cách ly thuốc chưa. Sau khi chốt, toàn bộ nhật ký sẽ bị khóa cứng bất biến.
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Ngày thu hoạch</label>
                <input
                  type="date"
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                />
              </div>

              {/* 4 ảnh thực tế lô thu hoạch (tự nén nhẹ + khóa cùng mã QR) */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">
                  Tải lên 4 ảnh thực tế của lô hàng (hiển thị trên trang sản phẩm &amp; QR)
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {HARVEST_PHOTO_LABELS.map((lbl, idx) => {
                    const src = harvestPhotos[idx];
                    return src ? (
                      <div key={lbl} className="relative overflow-hidden rounded-xl border border-hairline bg-canvas">
                        <img src={src} alt={lbl} className="h-24 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setHarvestPhotos((prev) => prev.map((v, i) => (i === idx ? null : v)))
                          }
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink/70 text-white hover:bg-recall"
                          title="Xóa ảnh"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                        <span className="absolute bottom-1 left-1.5 rounded bg-ink/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          {lbl}
                        </span>
                      </div>
                    ) : (
                      <label
                        key={lbl}
                        className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-hairline bg-canvas/70 p-2 text-center text-[11px] font-medium text-slate-muted transition hover:border-primary hover:bg-primary-soft/30 hover:text-primary"
                      >
                        <ImagePlus className="h-4 w-4" />
                        <span>{lbl}</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) => handleHarvestPhotoPick(idx, e)}
                          className="hidden"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-center rounded-xl bg-canvas p-3">
                <QRCodeSVG value={`${window.location.origin}/truy-xuat/${drawerBatch.batchCode}`} size={96} />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleHarvest}
                className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {busy ? 'Đang kiểm tra cách ly...' : 'Chốt thu hoạch & Phát hành tem QR'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
