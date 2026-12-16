import { useEffect, useState } from 'react';
import { CheckCircle2, Truck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { OrderDto } from '../../types/api';
import { ORDER_STATUS_META, formatDate, formatVnd } from '../../lib/format';
import { StatusView } from '../../components/StatusView';

/* UI 13 — Quản lý Đơn hàng của Hợp tác xã */
export function CoopOrdersPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .get<OrderDto[]>('/api/orders/coop', {
        params: statusFilter ? { status: Number(statusFilter) } : undefined,
      })
      .then((res) => setOrders(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const advance = async (orderId: string, action: 'confirm' | 'ship' | 'complete', label: string) => {
    setError(null);
    try {
      await api.post(`/api/orders/${orderId}/${action}`);
      setNotice(`Đã chuyển đơn #${orderId.slice(0, 8).toUpperCase()} sang trạng thái "${label}".`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Giao nhận COD</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">Đơn hàng của Hợp tác xã</h1>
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

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      {/* 4 thẻ tóm tắt đơn hàng HTX */}
      {!loading && !error && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Tổng đơn', val: orders.length, tone: 'text-ink' },
            { label: 'Chờ xác nhận', val: orders.filter((o) => o.status === 'Pending').length, tone: 'text-amber-warn' },
            { label: 'Đang giao', val: orders.filter((o) => o.status === 'Shipping').length, tone: 'text-sky-700' },
            { label: 'Hoàn thành', val: orders.filter((o) => o.status === 'Completed').length, tone: 'text-primary' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-hairline bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-slate-muted">{s.label}</p>
              <p className={`mt-1 font-mono text-xl font-bold tabular-nums ${s.tone}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <StatusView loading={loading} error={error} empty={!loading && !error && orders.length === 0} emptyText="Chưa có đơn hàng nào." />

      {!loading && orders.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Mã đơn &amp; Ngày</th>
                <th className="px-5 py-3 font-semibold">Địa chỉ giao hàng</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 text-right font-semibold">Tổng COD</th>
                <th className="px-5 py-3 text-right font-semibold">Xử lý</th>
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
                    <td className="px-5 py-4 text-right font-mono font-bold text-primary tabular-nums">
                      {formatVnd(o.totalAmount)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {o.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => advance(o.orderId, 'confirm', 'Đã xác nhận')}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                        >
                          Xác nhận đơn
                        </button>
                      )}
                      {o.status === 'Confirmed' && (
                        <button
                          type="button"
                          onClick={() => advance(o.orderId, 'ship', 'Đang giao hàng')}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Truck className="h-3.5 w-3.5" /> Giao hàng
                        </button>
                      )}
                      {o.status === 'Shipping' && (
                        <button
                          type="button"
                          onClick={() => advance(o.orderId, 'complete', 'Hoàn thành')}
                          className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                        >
                          Xác nhận hoàn thành
                        </button>
                      )}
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
