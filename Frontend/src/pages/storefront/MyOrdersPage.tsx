import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Star, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { OrderDto } from '../../types/api';
import { ORDER_STATUS_META, formatDate, formatVnd } from '../../lib/format';
import { fadeUp, motionTokens, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

const STATUS_TABS = [
  { key: '', label: 'Tất cả' },
  { key: '1', label: 'Chờ xác nhận' },
  { key: '2', label: 'Đã xác nhận' },
  { key: '3', label: 'Đang giao' },
  { key: '4', label: 'Hoàn thành' },
  { key: '5', label: 'Đã hủy' },
];

/* UI 08 — Đơn hàng của tôi, Hủy đơn & Đánh giá Sản phẩm */
export function MyOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('');
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Review modal state
  const [reviewTarget, setReviewTarget] = useState<{ orderId: string; productId: string } | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadOrders = () => {
    setLoading(true);
    setError(null);
    api
      .get<OrderDto[]>('/api/orders/me', {
        params: statusFilter ? { status: Number(statusFilter) } : undefined,
      })
      .then((res) => setOrders(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleCancel = async (orderId: string) => {
    if (!window.confirm('Bạn chắc chắn muốn hủy đơn hàng này? Tồn kho sẽ được hoàn lại tự động.')) return;
    setNotice(null);
    try {
      await api.post(`/api/orders/${orderId}/cancel`);
      setNotice('Đã hủy đơn hàng thành công.');
      loadOrders();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.post(`/api/orders/${reviewTarget.orderId}/reviews`, {
        productId: reviewTarget.productId,
        rating,
        comment: comment.trim(),
      });
      setNotice('Cảm ơn bạn đã gửi đánh giá sản phẩm!');
      setReviewTarget(null);
      setComment('');
      setRating(5);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] space-y-6 px-4 py-8 sm:px-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Đơn hàng của tôi</h1>
        <p className="mt-1 text-sm text-slate-muted">
          Theo dõi tiến trình giao hàng COD, hủy đơn khi chưa xác nhận và đánh giá sau khi nhận hàng.
        </p>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setStatusFilter(t.key)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              statusFilter === t.key
                ? 'bg-primary text-white'
                : 'border border-hairline bg-surface text-slate-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </p>
      )}

      <StatusView
        loading={loading}
        error={error}
        empty={!loading && !error && orders.length === 0}
        emptyText="Bạn chưa có đơn hàng nào ở trạng thái này."
      />

      {!loading && orders.length > 0 && (
        <motion.div initial="hidden" animate="visible" variants={staggerList} className="space-y-4">
          {orders.map((o) => {
            const meta = ORDER_STATUS_META[o.status] ?? {
              label: o.status,
              tone: 'bg-mist text-slate-muted border-hairline',
            };
            return (
              <motion.div
                key={o.orderId}
                variants={fadeUp}
                className="rounded-[20px] border border-hairline bg-surface p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3.5">
                  <div>
                    <p className="font-mono text-sm font-bold text-ink">
                      Đơn #{o.orderId.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="text-xs text-slate-muted">
                      Đặt ngày {formatDate(o.createdAt)} • Giao tới: {o.shippingAddress}
                    </p>
                  </div>
                  <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${meta.tone}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="divide-y divide-hairline py-2">
                  {o.items.map((it) => (
                    <div key={`${o.orderId}-${it.batchId}`} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-ink">
                          Sản phẩm <span className="font-mono text-xs text-slate-muted">({it.productId.slice(0, 8)})</span>
                        </p>
                        <p className="font-mono text-xs text-slate-muted">
                          SL: {it.quantity} × {formatVnd(it.unitPrice)}
                        </p>
                      </div>
                      {o.status === 'Completed' && (
                        <button
                          type="button"
                          onClick={() => setReviewTarget({ orderId: o.orderId, productId: it.productId })}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-soft px-3 py-1.5 text-xs font-semibold text-amber-warn hover:bg-amber-100"
                        >
                          <Star className="h-3.5 w-3.5" /> Đánh giá sản phẩm
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-3.5">
                  <div className="text-xs text-slate-muted">
                    Phí ship: <span className="font-mono">{formatVnd(o.shippingFee)}</span> • Tổng COD:{' '}
                    <span className="font-mono text-base font-bold text-primary tabular-nums">
                      {formatVnd(o.totalAmount)}
                    </span>
                  </div>
                  {o.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => handleCancel(o.orderId)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-recall-soft px-3.5 py-2 text-xs font-semibold text-recall hover:bg-recall hover:text-white"
                    >
                      <XCircle className="h-4 w-4" /> Hủy đơn hàng
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Review Modal */}
      {reviewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.snappy}
            onSubmit={handleReviewSubmit}
            className="w-full max-w-md space-y-4 rounded-[22px] border border-hairline bg-surface p-6 shadow-xl"
          >
            <h2 className="font-display text-lg font-bold text-ink">Đánh giá chất lượng nông sản</h2>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Mức độ hài lòng</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                      n <= rating ? 'border-amber-300 bg-amber-soft text-amber-500' : 'border-hairline text-slate-muted'
                    }`}
                  >
                    <Star className={`h-5 w-5 ${n <= rating ? 'fill-amber-500' : ''}`} />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Nhận xét của bạn</label>
              <textarea
                rows={3}
                required
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Trái cây tươi, ngọt, quét mã QR xem rõ nguồn gốc..."
                className="w-full rounded-xl border border-hairline p-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="rounded-xl border border-hairline px-4 py-2 text-sm font-semibold text-slate-muted"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </div>
  );
}
