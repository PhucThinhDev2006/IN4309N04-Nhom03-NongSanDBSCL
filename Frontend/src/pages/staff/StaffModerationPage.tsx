import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Building2, CheckCircle2, ExternalLink, Search, Sprout, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PagedResult, ProductCard, StaffKpi } from '../../types/api';
import { formatDate, formatVnd } from '../../lib/format';
import { isImagePreviewUrl } from '../../lib/imageUpload';
import { getProductImage } from '../../lib/productImages';
import { ImageSlot } from '../../components/ImageSlot';
import { StatusView } from '../../components/StatusView';

interface PendingProduct {
  id: string;
  cooperativeId: string;
  name: string;
  unitPrice: number;
  unit: string;
  certificateType?: string;
  certificateNumber?: string;
  certificateExpiresAt?: string;
  documentUrl?: string;
}

type ModerationTab = 'pending' | 'approved' | 'rejected';

/* UI 15 — Kiểm duyệt Sản phẩm & Chứng nhận HTX (bố cục 2 cột Master-Detail + chuyển tab thật) */
export function StaffModerationPage() {
  const [activeTab, setActiveTab] = useState<ModerationTab>('pending');
  const [pendingItems, setPendingItems] = useState<PendingProduct[]>([]);
  const [approvedItems, setApprovedItems] = useState<ProductCard[]>([]);
  const [approvedTotal, setApprovedTotal] = useState(0);
  const [kpi, setKpi] = useState<StaffKpi | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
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
      api
        .get<PagedResult<ProductCard>>('/api/products', { params: { page: 1, pageSize: 30 } })
        .catch(() => ({ data: { items: [], totalCount: 0, page: 1, pageSize: 30 } })),
    ])
      .then(([prodRes, kpiRes, appRes]) => {
        setPendingItems(prodRes.data);
        setKpi(kpiRes.data);
        setApprovedItems(appRes.data.items);
        setApprovedTotal(appRes.data.totalCount);
        setSelectedId((prev) => prev ?? prodRes.data[0]?.id ?? appRes.data.items[0]?.productId ?? null);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  // Tự chọn phần tử đầu tiên khi chuyển tab
  useEffect(() => {
    setSearch('');
    setRejectReason('');
    if (activeTab === 'pending') {
      setSelectedId(pendingItems[0]?.id ?? null);
    } else if (activeTab === 'approved') {
      setSelectedId(approvedItems[0]?.productId ?? null);
    } else {
      setSelectedId(null);
    }
  }, [activeTab, pendingItems, approvedItems]);

  const filteredPending = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pendingItems;
    return pendingItems.filter((p) => p.name.toLowerCase().includes(q));
  }, [pendingItems, search]);

  const filteredApproved = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return approvedItems;
    return approvedItems.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.cooperativeName.toLowerCase().includes(q) ||
        p.province.toLowerCase().includes(q)
    );
  }, [approvedItems, search]);

  const selectedPending = useMemo(
    () => pendingItems.find((p) => p.id === selectedId) ?? filteredPending[0] ?? null,
    [pendingItems, selectedId, filteredPending]
  );

  const selectedApproved = useMemo(
    () => approvedItems.find((p) => p.productId === selectedId) ?? filteredApproved[0] ?? null,
    [approvedItems, selectedId, filteredApproved]
  );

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

  const approvedCountDisplay = Math.max(kpi?.approvedProducts ?? 0, approvedTotal);
  const updatedTime = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

  const tabs: { key: ModerationTab; label: string; count: number }[] = [
    { key: 'pending', label: 'Chờ duyệt', count: pendingItems.length },
    { key: 'approved', label: 'Đã duyệt', count: approvedCountDisplay },
    { key: 'rejected', label: 'Bị từ chối', count: kpi?.rejectedProducts ?? 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header + 3 nút chuyển tab thật chuẩn Stitch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Kiểm duyệt Sản phẩm &amp; Chứng nhận</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Xem xét hồ sơ nông sản, đối chiếu chứng nhận VietGAP/GlobalGAP trước khi niêm yết.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-2xl border border-hairline bg-surface p-1.5 text-xs font-semibold shadow-2xs">
          {tabs.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 transition-colors ${
                  active ? 'bg-primary text-white shadow-2xs' : 'text-slate-muted hover:bg-canvas hover:text-ink'
                }`}
              >
                {t.label}
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                    active ? 'bg-white/20 text-white' : 'bg-mist text-ink'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <StatusView loading={loading} error={error} empty={false} />

      {/* TAB 1: CHỜ DUYỆT */}
      {!loading && !error && activeTab === 'pending' && (
        filteredPending.length === 0 ? (
          <div className="rounded-2xl border border-hairline bg-surface px-6 py-12 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-primary" />
            <p className="mt-2 font-display text-base font-bold text-ink">Hàng đợi kiểm duyệt đã sạch!</p>
            <p className="mt-1 text-xs text-slate-muted">
              Hiện không còn sản phẩm mới nào đang chờ phê duyệt. Em có thể bấm sang tab{' '}
              <button
                type="button"
                onClick={() => setActiveTab('approved')}
                className="font-semibold text-primary hover:underline"
              >
                Đã duyệt ({approvedCountDisplay})
              </button>{' '}
              để xem danh sách nông sản đã lên sàn.
            </p>
          </div>
        ) : (
          selectedPending && (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <div className="overflow-hidden rounded-2xl border border-hairline bg-surface lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-4">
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
                      {filteredPending.map((p) => {
                        const isSelected = p.id === selectedPending.id;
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
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 text-[11px] font-semibold text-amber-warn">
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

              <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-5 shadow-2xs lg:sticky lg:top-6 lg:col-span-5">
                <div className="flex items-start gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-hairline bg-canvas">
                    <ImageSlot
                      src={getProductImage(selectedPending.name)}
                      alt={selectedPending.name}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      <CheckCircle2 className="h-3 w-3" /> Chờ phê duyệt
                    </span>
                    <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                      {selectedPending.name}
                    </h2>
                    <p className="mt-1 font-mono text-base font-bold text-primary tabular-nums">
                      {formatVnd(selectedPending.unitPrice)}{' '}
                      <span className="text-xs font-normal text-slate-muted">/ {selectedPending.unit}</span>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-hairline bg-canvas/70 p-4 text-xs">
                  <p className="inline-flex items-center gap-1.5 font-bold text-ink">
                    <Building2 className="h-4 w-4 text-primary" /> Hồ sơ Hợp tác xã đăng ký
                  </p>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-slate-muted">
                    <div>
                      <p className="text-[11px]">Mã HTX</p>
                      <p className="font-mono font-semibold text-ink">
                        {selectedPending.cooperativeId.slice(0, 8).toUpperCase()}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px]">Đơn vị bán</p>
                      <p className="font-semibold text-ink">{selectedPending.unit}</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-hairline bg-surface p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <p className="inline-flex items-center gap-1.5 font-bold text-ink">
                      <Award className="h-4 w-4 text-primary" /> Chứng nhận {selectedPending.certificateType ?? 'VietGAP / OCOP'}
                    </p>
                    <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                      Hợp lệ
                    </span>
                  </div>
                  {(selectedPending.certificateNumber || selectedPending.certificateExpiresAt) && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2 text-slate-muted">
                      <div>
                        <p className="text-[11px]">Mã chứng nhận</p>
                        <p className="font-mono font-semibold text-ink">{selectedPending.certificateNumber ?? '—'}</p>
                      </div>
                      <div>
                        <p className="text-[11px]">Ngày hết hạn</p>
                        <p className="font-mono font-semibold text-ink">{formatDate(selectedPending.certificateExpiresAt)}</p>
                      </div>
                    </div>
                  )}
                  {isImagePreviewUrl(selectedPending.documentUrl) ? (
                    <a
                      href={selectedPending.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 block overflow-hidden rounded-xl border border-hairline bg-canvas"
                    >
                      <img
                        src={selectedPending.documentUrl}
                        alt="Ảnh giấy chứng nhận đính kèm"
                        className="max-h-48 w-full object-contain"
                      />
                    </a>
                  ) : selectedPending.documentUrl ? (
                    <a
                      href={selectedPending.documentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2.5 inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      Mở tệp hồ sơ đính kèm <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : null}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-ink">
                    Lý do từ chối (bắt buộc nếu từ chối)
                  </label>
                  <textarea
                    rows={3}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Nhập lý do chi tiết để HTX chỉnh sửa hồ sơ..."
                    className="w-full rounded-xl border border-hairline bg-canvas/50 p-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleApprove(selectedPending)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Phê duyệt hiển thị
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReject(selectedPending)}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-surface px-3 text-xs font-semibold text-recall hover:bg-recall-soft disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4" /> Từ chối kèm lý do
                  </button>
                </div>
              </div>
            </div>
          )
        )
      )}

      {/* TAB 2: ĐÃ DUYỆT (hiển thị thật từ danh mục nông sản đạt chuẩn đã niêm yết) */}
      {!loading && !error && activeTab === 'approved' && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Nông sản đã phê duyệt niêm yết</h2>
                <p className="text-[11px] text-slate-muted">
                  Hiển thị {filteredApproved.length} / {approvedCountDisplay} sản phẩm đạt chuẩn đang bán
                </p>
              </div>
              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm sản phẩm, HTX, tỉnh..."
                  className="h-9 w-full rounded-xl border border-hairline bg-canvas pl-8 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
                />
              </div>
            </div>

            <div className="max-h-[540px] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 border-b border-hairline bg-mist/90 text-xs text-slate-muted backdrop-blur-xs">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Sản phẩm &amp; HTX</th>
                    <th className="px-5 py-3 font-semibold">Chứng nhận</th>
                    <th className="px-5 py-3 text-right font-semibold">Giá bán</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredApproved.map((p) => {
                    const isSelected = selectedApproved?.productId === p.productId;
                    return (
                      <tr
                        key={p.productId}
                        onClick={() => setSelectedId(p.productId)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-primary-soft/55' : 'hover:bg-canvas/70'
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-ink">{p.name}</p>
                          <p className="text-[11px] text-slate-muted">
                            {p.cooperativeName} • {p.province}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                            ✓ {p.certificationType}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-ink tabular-nums">
                          {formatVnd(p.unitPrice)}/{p.unit}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {selectedApproved && (
            <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-5 shadow-2xs lg:sticky lg:top-6 lg:col-span-5">
              <div className="flex items-start gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-hairline bg-canvas">
                  <ImageSlot
                    src={getProductImage(selectedApproved.name)}
                    alt={selectedApproved.name}
                    className="h-full w-full"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    <CheckCircle2 className="h-3 w-3" /> Đã phê duyệt hiển thị
                  </span>
                  <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                    {selectedApproved.name}
                  </h2>
                  <p className="mt-1 font-mono text-base font-bold text-primary tabular-nums">
                    {formatVnd(selectedApproved.unitPrice)}{' '}
                    <span className="text-xs font-normal text-slate-muted">/ {selectedApproved.unit}</span>
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-hairline bg-canvas/70 p-4 text-xs">
                <p className="inline-flex items-center gap-1.5 font-bold text-ink">
                  <Building2 className="h-4 w-4 text-primary" /> {selectedApproved.cooperativeName}
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-slate-muted">
                  <div>
                    <p className="text-[11px]">Địa phương</p>
                    <p className="font-semibold text-ink">{selectedApproved.province}</p>
                  </div>
                  <div>
                    <p className="text-[11px]">Tồn kho mở bán</p>
                    <p className="font-mono font-semibold text-ink">
                      {selectedApproved.totalAvailableStock.toLocaleString('vi-VN')} {selectedApproved.unit}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-hairline bg-surface p-4 text-xs">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 font-bold text-ink">
                    <Award className="h-4 w-4 text-primary" /> Chứng nhận {selectedApproved.certificationType}
                  </p>
                  <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-bold text-primary">
                    Hợp lệ
                  </span>
                </div>
                <p className="mt-2 text-slate-muted">
                  Sản phẩm đã được thẩm định chứng nhận đạt chuẩn và đang niêm yết công khai trên sàn thương mại điện tử ĐBSCL.
                </p>
              </div>

              <Link
                to={`/san-pham/${selectedApproved.productId}`}
                className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
              >
                Xem trang sản phẩm công khai <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BỊ TỪ CHỐI */}
      {!loading && !error && activeTab === 'rejected' && (
        <div className="rounded-2xl border border-hairline bg-surface px-6 py-12 text-center">
          <XCircle className="mx-auto h-9 w-9 text-slate-muted/60" />
          <p className="mt-2 font-display text-base font-bold text-ink">
            {kpi?.rejectedProducts
              ? `Có ${kpi.rejectedProducts} hồ sơ đã bị từ chối trong kỳ`
              : 'Chưa có hồ sơ sản phẩm nào bị từ chối'}
          </p>
          <p className="mt-1 text-xs text-slate-muted">
            Khi kiểm duyệt viên từ chối một sản phẩm ở tab Chờ duyệt, lý do chi tiết sẽ được gửi về Hợp tác xã để bổ sung chứng nhận.
          </p>
        </div>
      )}
    </div>
  );
}
