import { useEffect, useMemo, useState } from 'react';
import { Award, Building2, CheckCircle2, Sprout, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { StaffKpi } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { getProductImage } from '../../lib/productImages';
import { ImageSlot } from '../../components/ImageSlot';
import { StatusView } from '../../components/StatusView';

interface PendingProduct {
  id: string;
  cooperativeId: string;
  name: string;
  unitPrice: number;
  unit: string;
}

/* UI 15 — Kiểm duyệt Sản phẩm & Chứng nhận HTX (bố cục 2 cột Master-Detail chuẩn Stitch) */
export function StaffModerationPage() {
  const [items, setItems] = useState<PendingProduct[]>([]);
  const [kpi, setKpi] = useState<StaffKpi | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    Promise.all([
      api.get<PendingProduct[]>('/api/moderation/products/pending'),
      api.get<StaffKpi>('/api/staff/kpi').catch(() => ({ data: null as StaffKpi | null })),
    ])
      .then(([prodRes, kpiRes]) => {
        setItems(prodRes.data);
        setKpi(kpiRes.data);
        setSelectedId((prev) =>
          prev && prodRes.data.some((p) => p.id === prev) ? prev : prodRes.data[0]?.id ?? null
        );
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const selected = useMemo(
    () => items.find((p) => p.id === selectedId) ?? items[0] ?? null,
    [items, selectedId]
  );

  useEffect(() => {
    setRejectReason('');
  }, [selected?.id]);

  const handleApprove = async (p: PendingProduct) => {
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/moderation/products/${p.id}/approve`);
      setNotice(`Đã phê duyệt hiển thị sản phẩm "${p.name}".`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (p: PendingProduct) => {
    const trimmed = rejectReason.trim();
    if (!trimmed) {
      setError('Vui lòng nhập lý do từ chối cụ thể để Hợp tác xã chỉnh sửa hồ sơ.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/moderation/products/${p.id}/reject`, { reason: trimmed });
      setNotice(`Đã từ chối sản phẩm "${p.name}" kèm lý do phản hồi.`);
      setRejectReason('');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const updatedTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="space-y-6">
      {/* Header + 3 thẻ trạng thái tổng hợp chuẩn Stitch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Kiểm duyệt Sản phẩm &amp; Chứng nhận</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Xem xét hồ sơ nông sản, đối chiếu chứng nhận VietGAP/GlobalGAP trước khi niêm yết.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-2xl border border-hairline bg-surface p-1.5 text-xs font-semibold shadow-2xs">
          <span className="inline-flex items-center gap-2 rounded-xl bg-primary px-3.5 py-2 text-white">
            Chờ duyệt
            <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px]">{items.length}</span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-slate-muted">
            Đã duyệt
            <span className="rounded-full bg-mist px-2 py-0.5 font-mono text-[11px] text-ink">
              {kpi?.approvedProducts ?? 0}
            </span>
          </span>
          <span className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-slate-muted">
            Bị từ chối
            <span className="rounded-full bg-mist px-2 py-0.5 font-mono text-[11px] text-ink">
              {kpi?.rejectedProducts ?? 0}
            </span>
          </span>
        </div>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <StatusView
        loading={loading}
        error={error}
        empty={!loading && !error && items.length === 0}
        emptyText="Tuyệt vời! Hiện không còn sản phẩm nào đang chờ kiểm duyệt."
      />

      {/* Master-Detail 2 cột chuẩn Stitch */}
      {!loading && items.length > 0 && selected && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Cột trái (7 cột): Danh sách chờ kiểm duyệt */}
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface lg:col-span-7">
            <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
              <h2 className="font-display text-base font-bold text-ink">Danh sách chờ kiểm duyệt</h2>
              <span className="text-xs text-slate-muted">Cập nhật lúc {updatedTime}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-hairline bg-mist/40 text-xs text-slate-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Sản phẩm &amp; HTX</th>
                    <th className="px-5 py-3 font-semibold">Giá đề xuất</th>
                    <th className="px-5 py-3 text-right font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {items.map((p) => {
                    const isSelected = p.id === selected.id;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedId(p.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-primary-soft/55' : 'hover:bg-canvas/70'
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                isSelected ? 'bg-primary/15 text-primary' : 'bg-mist text-slate-muted'
                              }`}
                            >
                              <Sprout className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">{p.name}</p>
                              <p className="font-mono text-[11px] text-slate-muted">
                                Mã HTX: {p.cooperativeId.slice(0, 8).toUpperCase()}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-xs font-bold text-ink tabular-nums">
                          {formatVnd(p.unitPrice)} / {p.unit}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
                            ● Chờ duyệt
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Cột phải (5 cột): Panel thẩm định chi tiết & Phê duyệt/Từ chối */}
          <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-5 shadow-2xs lg:sticky lg:top-6 lg:col-span-5">
            {/* Ảnh + Tên + Giá */}
            <div className="flex items-start gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-hairline bg-canvas">
                <ImageSlot
                  src={getProductImage(selected.name)}
                  alt={selected.name}
                  className="h-full w-full"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  <CheckCircle2 className="h-3 w-3" /> Chờ phê duyệt
                </span>
                <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                  {selected.name}
                </h2>
                <p className="mt-1 font-mono text-base font-bold text-primary tabular-nums">
                  {formatVnd(selected.unitPrice)} <span className="text-xs font-normal text-slate-muted">/ {selected.unit}</span>
                </p>
              </div>
            </div>

            {/* Khung thông tin HTX */}
            <div className="rounded-xl border border-hairline bg-canvas/70 p-4 text-xs">
              <p className="inline-flex items-center gap-1.5 font-bold text-ink">
                <Building2 className="h-4 w-4 text-primary" /> Hồ sơ Hợp tác xã đăng ký
              </p>
              <div className="mt-2.5 grid grid-cols-2 gap-2 text-slate-muted">
                <div>
                  <p className="text-[11px]">Mã HTX</p>
                  <p className="font-mono font-semibold text-ink">{selected.cooperativeId.slice(0, 8).toUpperCase()}</p>
                </div>
                <div>
                  <p className="text-[11px]">Đơn vị bán</p>
                  <p className="font-semibold text-ink">{selected.unit}</p>
                </div>
              </div>
            </div>

            {/* Khung đối chiếu chứng nhận */}
            <div className="rounded-xl border border-hairline bg-surface p-4 text-xs">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 font-bold text-ink">
                  <Award className="h-4 w-4 text-primary" /> Chứng nhận VietGAP / OCOP
                </p>
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                  Tự kiểm tra hạn
                </span>
              </div>
              <p className="mt-2 leading-relaxed text-slate-muted">
                Hệ thống tự động kiểm tra chứng nhận của Hợp tác xã còn hiệu lực trước khi cho phép phê duyệt hiển thị lên sàn.
              </p>
            </div>

            {/* Lý do từ chối */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">
                Lý do từ chối (bắt buộc nếu từ chối)
              </label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Nhập lý do chi tiết để HTX chỉnh sửa hồ sơ (VD: Chứng nhận hết hạn, mô tả chưa rõ)..."
                className="w-full rounded-xl border border-hairline bg-canvas/50 p-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
              />
            </div>

            {/* 2 nút hành động song song chuẩn Stitch */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleApprove(selected)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" /> Phê duyệt hiển thị
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleReject(selected)}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-surface px-3 text-xs font-semibold text-recall hover:bg-recall-soft disabled:opacity-50"
              >
                <XCircle className="h-4 w-4" /> Từ chối kèm lý do
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
