import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Search } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { OrderDto } from '../../types/api';
import { ORDER_STATUS_META, formatDate, formatVnd } from '../../lib/format';
import { StatusView } from '../../components/StatusView';

const STATUS_TABS = [
  { key: '', label: 'Tất cả' },
  { key: 'Pending', label: 'Chờ xác nhận' },
  { key: 'Confirmed', label: 'Đã xác nhận' },
  { key: 'Shipping', label: 'Đang giao' },
  { key: 'Completed', label: 'Hoàn thành' },
  { key: 'Cancelled', label: 'Đã hủy' },
] as const;

const PAGE_SIZE = 8;

/* UI 19 — Giám sát Đơn hàng Toàn sàn (Chỉ xem — chuẩn bố cục Stitch: tab trạng thái, tìm kiếm, phân trang) */
export function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [statusTab, setStatusTab] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .get<OrderDto[]>('/api/orders/admin')
      .then((res) => setOrders(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setPage(1);
  }, [statusTab, search]);

  const pendingCount = orders.filter((o) => o.status === 'Pending').length;
  const completedCount = orders.filter((o) => o.status === 'Completed').length;
  const totalValue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((s, o) => s + o.totalAmount, 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusTab && o.status !== statusTab) return false;
      if (!q) return true;
      return (
        o.orderId.toLowerCase().includes(q) ||
        o.shippingAddress.toLowerCase().includes(q)
      );
    });
  }, [orders, statusTab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageOrders = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleExportCsv = () => {
    if (orders.length === 0) return;
    const rows = [
      ['MaDon', 'NgayDat', 'DiaChiGiao', 'TrangThai', 'HoaHong5%', 'TongThanhToan'],
      ...orders.map((o) => [
        `DH-${o.orderId.slice(0, 8).toUpperCase()}`,
        formatDate(o.createdAt),
        `"${o.shippingAddress.replace(/"/g, '""')}"`,
        ORDER_STATUS_META[o.status]?.label ?? o.status,
        String(o.commissionFee),
        String(o.totalAmount),
      ]),
    ];
    const blob = new Blob(['\uFEFF' + rows.map((r) => r.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'giam-sat-don-hang-toan-san.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header + Search + Xuất CSV */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Giám sát Đơn hàng Toàn sàn</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Đối soát trạng thái đơn hàng COD và hoa hồng sàn 5% trên toàn hệ thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm mã đơn, địa chỉ giao..."
              className="h-10 w-full rounded-xl border border-hairline bg-surface pl-10 pr-3 text-xs text-ink outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            disabled={orders.length === 0}
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover disabled:opacity-40"
          >
            <Download className="h-4 w-4" /> Xuất báo cáo
          </button>
        </div>
      </div>

      {/* Read-only transparency notice */}
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-primary-soft px-4 py-3 text-xs font-semibold text-primary">
        <Eye className="h-4 w-4 shrink-0" />
        Chế độ chỉ xem — Quản trị viên chỉ đối soát dữ liệu đơn hàng, không chỉnh sửa hoặc hủy đơn trực tiếp của khách hàng và Hợp tác xã.
      </div>

      {/* 4 KPI cards */}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Tổng đơn toàn sàn', val: orders.length.toLocaleString('vi-VN'), tone: 'text-ink' },
            { label: 'Chờ xác nhận', val: pendingCount.toLocaleString('vi-VN'), tone: 'text-amber-warn' },
            { label: 'Hoàn thành', val: completedCount.toLocaleString('vi-VN'), tone: 'text-primary' },
            { label: 'Tổng giá trị đơn hoạt động', val: formatVnd(totalValue), tone: 'text-ink' },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-hairline bg-surface px-5 py-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-muted">{s.label}</p>
              <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${s.tone}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <StatusView loading={loading} error={error} empty={false} />

      {/* Khối Tab trạng thái + Bảng đơn hàng + Phân trang */}
      {!loading && !error && (
        <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-hairline px-4 pt-2">
            {STATUS_TABS.map((tab) => {
              const active = statusTab === tab.key;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setStatusTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-3 text-xs font-semibold transition-colors ${
                    active ? 'border-primary text-primary' : 'border-transparent text-slate-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                  {tab.key === 'Pending' && pendingCount > 0 && (
                    <span className="rounded-full bg-amber-soft px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-warn">
                      {pendingCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {pageOrders.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-muted">
              Không có đơn hàng nào khớp bộ lọc hiện tại.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-hairline bg-mist/40 text-xs text-slate-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Mã đơn</th>
                    <th className="px-5 py-3 font-semibold">Địa chỉ giao hàng</th>
                    <th className="px-5 py-3 font-semibold">Số lượng</th>
                    <th className="px-5 py-3 text-right font-semibold">Hoa hồng (5%)</th>
                    <th className="px-5 py-3 text-right font-semibold">Tổng thanh toán</th>
                    <th className="px-5 py-3 font-semibold">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {pageOrders.map((o) => {
                    const meta = ORDER_STATUS_META[o.status] ?? {
                      label: o.status,
                      tone: 'bg-mist text-slate-muted border-hairline',
                    };
                    const totalQty = o.items.reduce((s, it) => s + it.quantity, 0);
                    return (
                      <tr key={o.orderId} className="hover:bg-canvas/60">
                        <td className="px-5 py-3.5">
                          <p className="font-mono text-xs font-bold text-primary">
                            #DH-{o.orderId.slice(0, 8).toUpperCase()}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-muted">{formatDate(o.createdAt)}</p>
                        </td>
                        <td className="max-w-xs px-5 py-3.5 text-xs text-ink">{o.shippingAddress}</td>
                        <td className="px-5 py-3.5 text-xs text-slate-muted">
                          {o.items.length} SP • <strong className="font-mono text-ink">{totalQty}</strong> đv
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-muted tabular-nums">
                          {formatVnd(o.commissionFee)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-ink tabular-nums">
                          {formatVnd(o.totalAmount)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
                            {o.status === 'Completed' ? '✓ ' : '● '}
                            {meta.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3.5 text-xs text-slate-muted">
              <span>
                Hiển thị <strong className="text-ink">{pageOrders.length}</strong> trên{' '}
                <strong className="text-ink">{filtered.length}</strong> đơn hàng
              </span>
              <div className="flex items-center gap-1.5">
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
          )}
        </div>
      )}
    </div>
  );
}
