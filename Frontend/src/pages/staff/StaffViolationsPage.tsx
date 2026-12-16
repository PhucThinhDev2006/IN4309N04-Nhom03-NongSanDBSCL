import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Megaphone,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { formatDate } from '../../lib/format';
import { StatusView } from '../../components/StatusView';

interface OpenViolation {
  id: string;
  cooperativeId: string;
  batchId?: string;
  reason: string;
  createdAt: string;
}

const PAGE_SIZE = 6;

/* UI 16 — Xử lý Phản ánh Chất lượng & Thu hồi Khẩn cấp Lô hàng (chuẩn bố cục Stitch 2 cột) */
export function StaffViolationsPage() {
  const [reports, setReports] = useState<OpenViolation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'withBatch'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [resolutionNote, setResolutionNote] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .get<OpenViolation[]>('/api/violations/open')
      .then((res) => {
        setReports(res.data);
        setSelectedId((prev) =>
          prev && res.data.some((r) => r.id === prev) ? prev : res.data[0]?.id ?? null
        );
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [filterMode, search]);

  const withBatchCount = reports.filter((r) => Boolean(r.batchId)).length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      if (filterMode === 'withBatch' && !r.batchId) return false;
      if (!q) return true;
      return (
        r.id.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        (r.batchId && r.batchId.toLowerCase().includes(q))
      );
    });
  }, [reports, filterMode, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const selected = useMemo(
    () => reports.find((r) => r.id === selectedId) ?? pageItems[0] ?? null,
    [reports, selectedId, pageItems]
  );

  useEffect(() => {
    setResolutionNote('');
    setDismissed(false);
  }, [selected?.id]);

  const submitResolution = async (recallBatch: boolean) => {
    if (!selected) return;
    const note = resolutionNote.trim();
    if (!note) {
      setError('Vui lòng nhập lý do thu hồi hoặc ghi chú kết quả xác minh trước khi xử lý.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post(`/api/violations/${selected.id}/resolve`, {
        resolutionNote: note,
        dismissed: recallBatch ? false : dismissed,
        recallBatch,
      });
      setNotice(
        recallBatch
          ? `Đã kích hoạt THU HỒI KHẨN CẤP lô hàng liên quan đến phản ánh #PA-${selected.id.slice(0, 6).toUpperCase()}!`
          : `Đã đóng phản ánh #PA-${selected.id.slice(0, 6).toUpperCase()} thành công.`
      );
      setResolutionNote('');
      setDismissed(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = () => {
    if (reports.length === 0) return;
    const rows = [
      ['MaPhanAnh', 'MaHTX', 'MaLo', 'NoiDung', 'NgayGui'],
      ...reports.map((r) => [
        `PA-${r.id.slice(0, 6).toUpperCase()}`,
        r.cooperativeId,
        r.batchId ?? '',
        `"${r.reason.replace(/"/g, '""')}"`,
        formatDate(r.createdAt),
      ]),
    ];
    const blob = new Blob(['\uFEFF' + rows.map((row) => row.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bao-cao-phan-anh-chat-luong.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header chuẩn Stitch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-muted">
            Kiểm duyệt viên <span className="mx-1">›</span>{' '}
            <span className="font-semibold text-recall">Phản ánh &amp; Thu hồi</span>
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">
            Xử lý Phản ánh Chất lượng &amp; Thu hồi Lô hàng
          </h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Giám sát khiếu nại an toàn thực phẩm, xác minh truy xuất nguồn gốc và kích hoạt thu hồi khẩn cấp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-200 bg-amber-soft/70 px-3.5 text-xs font-semibold text-amber-warn">
            ● Chờ xử lý: <strong className="font-mono">{String(reports.length).padStart(2, '0')}</strong>
          </span>
          <button
            type="button"
            disabled={reports.length === 0}
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-mist disabled:opacity-40"
          >
            <Download className="h-4 w-4" /> Xuất báo cáo
          </button>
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
        empty={!loading && !error && reports.length === 0}
        emptyText="Hiện không có phản ánh vi phạm chất lượng nào đang chờ xử lý."
      />

      {/* Master-Detail 2 cột chuẩn Stitch */}
      {!loading && reports.length > 0 && selected && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Cột trái (7 cột): Thanh lọc + Bảng phản ánh + Phân trang */}
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3.5">
              <div className="inline-flex rounded-xl bg-canvas p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    filterMode === 'all' ? 'bg-surface text-ink shadow-2xs' : 'text-slate-muted hover:text-ink'
                  }`}
                >
                  Tất cả ({reports.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('withBatch')}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    filterMode === 'withBatch' ? 'bg-surface text-ink shadow-2xs' : 'text-slate-muted hover:text-ink'
                  }`}
                >
                  Có mã lô ({withBatchCount})
                </button>
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm mã phản ánh, nội dung..."
                  className="h-9 w-full rounded-xl border border-hairline bg-canvas pl-8 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-hairline bg-mist/40 text-[11px] text-slate-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Mã phản ánh</th>
                    <th className="px-4 py-3 font-semibold">Lô liên quan</th>
                    <th className="px-4 py-3 font-semibold">Tóm tắt vấn đề</th>
                    <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {pageItems.map((r) => {
                    const isSelected = r.id === selected.id;
                    return (
                      <tr
                        key={r.id}
                        onClick={() => setSelectedId(r.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-primary-soft/50' : 'hover:bg-canvas/70'
                        }`}
                      >
                        <td className="px-4 py-3.5 font-mono font-bold text-primary">
                          #PA-{r.id.slice(0, 6).toUpperCase()}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-slate-muted">
                          {r.batchId ? r.batchId.slice(0, 8).toUpperCase() : '—'}
                        </td>
                        <td className="max-w-xs px-4 py-3.5">
                          <p className="line-clamp-2 font-medium text-ink">{r.reason}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-slate-muted">{formatDate(r.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex whitespace-nowrap rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber-warn">
                            ● Chờ xử lý
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline px-4 py-3 text-xs text-slate-muted">
              <span>
                Hiển thị <strong className="text-ink">{pageItems.length}</strong> trên tổng số{' '}
                <strong className="text-ink">{filtered.length}</strong> phản ánh
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-mist disabled:opacity-40"
                >
                  Trước
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`h-7 w-7 rounded-lg font-mono text-xs font-bold ${
                      p === safePage
                        ? 'bg-primary text-white'
                        : 'border border-hairline bg-surface text-ink hover:bg-mist'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-mist disabled:opacity-40"
                >
                  Sau
                </button>
              </div>
            </div>
          </div>

          {/* Cột phải (5 cột): Chi tiết phản ánh + Khối Thu hồi khẩn cấp màu đỏ chuẩn Stitch */}
          <div className="space-y-4 lg:sticky lg:top-6 lg:col-span-5">
            {/* Thẻ trắng: Chi tiết phản ánh */}
            <div className="space-y-4 rounded-2xl border border-hairline bg-surface p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-mono text-lg font-bold text-ink">
                      #PA-{selected.id.slice(0, 6).toUpperCase()}
                    </h2>
                    <span className="rounded-full bg-amber-soft px-2.5 py-0.5 text-[11px] font-semibold text-amber-warn">
                      ● Chờ xử lý
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-muted">Gửi ngày {formatDate(selected.createdAt)}</p>
                </div>
                <ShieldAlert className="h-5 w-5 text-recall" />
              </div>

              <div className="rounded-xl border border-hairline bg-canvas/70 p-4 text-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-muted">
                  Thông tin lô hàng &amp; Hợp tác xã
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-[11px] text-slate-muted">Mã Hợp tác xã</p>
                    <p className="font-mono font-bold text-ink">{selected.cooperativeId.slice(0, 8).toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-muted">Mã lô bị phản ánh</p>
                    <p className="font-mono font-bold text-primary">
                      {selected.batchId ? selected.batchId.slice(0, 8).toUpperCase() : 'Không gắn lô'}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-ink">Mô tả chi tiết phản ánh</p>
                <p className="mt-1.5 rounded-xl bg-canvas/60 p-3.5 text-xs leading-relaxed text-ink">
                  {selected.reason}
                </p>
              </div>
            </div>

            {/* Thẻ đỏ nhạt: Thu hồi lô hàng khẩn cấp & Kết luận */}
            <div className="space-y-3.5 rounded-2xl border border-red-200 bg-recall-soft/60 p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-recall text-white">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-bold text-recall">Thu hồi lô hàng khẩn cấp</h3>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-muted">
                    Thao tác này sẽ tạm ngưng bán lô hàng ngay lập tức và bật cảnh báo đỏ trên trang quét mã QR công khai.
                  </p>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">
                  Lý do thu hồi / Ghi chú xử lý
                </label>
                <textarea
                  rows={3}
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Nhập lý do thu hồi khẩn cấp hoặc kết quả xác minh với Hợp tác xã..."
                  className="w-full rounded-xl border border-red-200/80 bg-surface p-3 text-xs text-ink outline-none focus:border-recall"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-ink">
                <input
                  type="checkbox"
                  checked={dismissed}
                  onChange={(e) => setDismissed(e.target.checked)}
                  className="accent-primary"
                />
                Bác bỏ phản ánh (không phát hiện sai phạm chất lượng)
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={busy || !selected.batchId}
                  onClick={() => submitResolution(true)}
                  title={!selected.batchId ? 'Phản ánh này không gắn mã lô cụ thể' : undefined}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-recall px-3 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-40"
                >
                  <Megaphone className="h-4 w-4" /> Thu hồi lô khẩn cấp
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submitResolution(false)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" /> Đánh dấu đã xử lý
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
