import { useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { OrderDto } from '../../types/api';
import { ORDER_STATUS_META, formatDate, formatVnd } from '../../lib/format';
import { StatusView } from '../../components/StatusView';

/* UI 19 — Giám sát Đơn hàng Toàn sàn (Chỉ xem — tuân thủ phân tách quyền hạn) */
export function AdminOrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .get<OrderDto[]>('/api/orders/admin', {
        params: statusFilter ? { status: Number(statusFilter) } : undefined,
      })
      .then((res) => setOrders(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Đối soát &amp; Kiểm toán</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">Giám sát Đơn hàng Toàn sàn</h1>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-hairline bg-surface px-3.5 text-sm outline-none focus:border-primary"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="1">Chờ xác nhận</option>
          <option value="2">Đã xác nhận</option>
          <option value="3">Đang giao</option>
          <option value="4">Hoàn thành</option>
          <option value="5">Đã hủy</option>
        </select>
      </div>

      {/* Read-only transparency notice */}
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-primary-soft px-4 py-3 text-xs font-semibold text-primary">
        <Eye className="h-4 w-4 shrink-0" />
        Chế độ giám sát — Quản trị viên chỉ có quyền xem để đối soát, tuyệt đối không chỉnh sửa hoặc hủy đơn hàng của khách.
      </div>

      {/* 4 thẻ thống kê nhanh đơn toàn sàn */}
      {!loading && !error && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Tổng đơn toàn sàn', val: String(orders.length), tone: 'text-ink' },
            { label: 'Chờ xác nhận', val: String(orders.filter((o) => o.status === 'Pending').length), tone: 'text-amber-warn' },
            { label: 'Hoàn thành', val: String(orders.filter((o) => o.status === 'Completed').length), tone: 'text-primary' },
            {
              label: 'Tổng giá trị hiển thị',
              val: formatVnd(orders.reduce((s, o) => s + o.totalAmount, 0)),
              tone: 'text-primary',
            },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-hairline bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-slate-muted">{s.label}</p>
              <p className={`mt-1 font-mono text-lg font-bold tabular-nums ${s.tone}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <StatusView loading={loading} error={error} empty={!loading && !error && orders.length === 0} emptyText="Chưa có đơn hàng nào trên hệ thống." />

      {!loading && orders.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Mã đơn &amp; Ngày</th>
                <th className="px-5 py-3 font-semibold">Địa chỉ giao hàng</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 text-right font-semibold">Hoa hồng sàn (5%)</th>
                <th className="px-5 py-3 text-right font-semibold">Tổng thanh toán</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {orders.map((o) => {
                const meta = ORDER_STATUS_META[o.status] ?? { label: o.status, tone: 'bg-mist text-slate-muted border-hairline' };
                return (
                  <tr key={o.orderId} className="hover:bg-canvas/60">
                    <td className="px-5 py-4">
                      <p className="font-mono font-bold text-ink">#{o.orderId.slice(0, 8).toUpperCase()}</p>
                      <p className="text-xs text-slate-muted">{formatDate(o.createdAt)}</p>
                    </td>
                    <td className="max-w-xs px-5 py-4 text-xs text-slate-muted">{o.shippingAddress}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.tone}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs text-slate-muted tabular-nums">
                      {formatVnd(o.commissionFee)}
                    </td>
                    <td className="px-5 py-4 text-right font-mono font-bold text-primary tabular-nums">
                      {formatVnd(o.totalAmount)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
