import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle2, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import type { OrderDto } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { motionTokens } from '../../lib/motionTokens';

/* UI 07 — Giỏ hàng & Thanh toán COD (chống đúp đơn bằng Idempotency-Key) */
export function CartCheckoutPage() {
  const { session, cart, removeFromCart, clearCart } = useAuth();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState('');
  const [isWithinMekong, setIsWithinMekong] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<OrderDto | null>(null);

  // Giữ cố định 1 khóa chống trùng đơn cho phiên bấm nút đặt hàng
  const idempotencyKeyRef = useRef<string>(crypto.randomUUID());

  const subtotal = cart.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
  const estimatedShipping = cart.length === 0 ? 0 : isWithinMekong ? 20000 : 40000;
  const grandTotal = subtotal + estimatedShipping;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) {
      navigate('/dang-nhap');
      return;
    }
    if (cart.length === 0) return;

    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<OrderDto>(
        '/api/orders',
        {
          shippingAddress: shippingAddress.trim(),
          isWithinMekongDelta: isWithinMekong,
          items: cart.map((c) => ({ batchId: c.batchId, quantity: c.quantity })),
        },
        { headers: { 'Idempotency-Key': idempotencyKeyRef.current } }
      );
      setPlacedOrder(data);
      clearCart();
      idempotencyKeyRef.current = crypto.randomUUID();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={motionTokens.spring.smooth}
          className="rounded-[24px] border border-emerald-200 bg-surface p-8 text-center shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">Đặt hàng COD thành công!</h1>
          <p className="mt-2 text-sm text-slate-muted">
            Mã đơn hàng của bạn: <span className="font-mono font-bold text-ink">{placedOrder.orderId.slice(0, 8).toUpperCase()}</span>
          </p>
          <p className="mt-1 text-sm text-slate-muted">
            Tổng thanh toán khi nhận hàng:{' '}
            <span className="font-mono font-bold text-primary">{formatVnd(placedOrder.totalAmount)}</span>
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/tai-khoan/don-hang"
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
            >
              Xem đơn hàng của tôi
            </Link>
            <Link
              to="/san-pham"
              className="rounded-xl border border-hairline bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-mist"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Giỏ hàng &amp; Thanh toán COD</h1>

      {cart.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-[24px] border border-dashed border-hairline bg-surface px-6 py-14 text-center">
          <ShoppingBag className="h-10 w-10 text-slate-muted" />
          <p className="mt-3 text-base font-semibold text-ink">Giỏ hàng của bạn đang trống</p>
          <p className="mt-1 text-sm text-slate-muted">Hãy chọn những lô nông sản sạch ĐBSCL có tem QR ngay nhé.</p>
          <Link
            to="/san-pham"
            className="mt-5 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            Khám phá nông sản sạch
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Cart Items */}
          <div className="space-y-3 lg:col-span-7">
            <div className="divide-y divide-hairline rounded-[22px] border border-hairline bg-surface">
              {cart.map((item) => (
                <div key={item.batchId} className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-display text-base font-bold text-ink">{item.productName}</p>
                    <p className="mt-0.5 font-mono text-xs text-slate-muted">
                      Mã lô: {item.batchCode} • Đơn giá: {formatVnd(item.unitPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="rounded-lg bg-mist px-3 py-1 font-mono text-xs font-semibold tabular-nums">
                      x {item.quantity}
                    </span>
                    <span className="font-mono text-sm font-bold text-primary tabular-nums">
                      {formatVnd(item.unitPrice * item.quantity)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.batchId)}
                      title="Xóa khỏi giỏ"
                      className="rounded-lg p-2 text-slate-muted hover:bg-recall-soft hover:text-recall"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Checkout Summary */}
          <form
            onSubmit={handleCheckout}
            className="h-fit space-y-4 rounded-[22px] border border-hairline bg-surface p-6 lg:col-span-5"
          >
            <h2 className="font-display text-lg font-bold text-ink">Thông tin giao hàng COD</h2>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Địa chỉ nhận hàng chi tiết</label>
              <textarea
                rows={3}
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố..."
                className="w-full rounded-xl border border-hairline p-3 text-sm outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Khu vực giao hàng</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsWithinMekong(true)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                    isWithinMekong ? 'border-primary bg-primary-soft text-primary' : 'border-hairline text-slate-muted'
                  }`}
                >
                  Nội vùng ĐBSCL
                  <span className="mt-0.5 block font-mono font-normal">20.000 đ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsWithinMekong(false)}
                  className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                    !isWithinMekong ? 'border-primary bg-primary-soft text-primary' : 'border-hairline text-slate-muted'
                  }`}
                >
                  Ngoại tỉnh
                  <span className="mt-0.5 block font-mono font-normal">40.000 đ</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 border-t border-hairline pt-4 text-sm">
              <div className="flex justify-between text-slate-muted">
                <span>Tạm tính</span>
                <span className="font-mono tabular-nums">{formatVnd(subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4" /> Phí vận chuyển dự kiến
                </span>
                <span className="font-mono tabular-nums">{formatVnd(estimatedShipping)}</span>
              </div>
              <div className="flex justify-between border-t border-hairline pt-3 text-base font-bold text-ink">
                <span>Tổng thanh toán (COD)</span>
                <span className="font-mono text-primary tabular-nums">{formatVnd(grandTotal)}</span>
              </div>
            </div>

            {error && <p className="rounded-xl bg-recall-soft px-3.5 py-2.5 text-xs font-medium text-recall">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-primary text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? 'Đang xác nhận đơn hàng...' : session ? 'Đặt hàng ngay (COD)' : 'Đăng nhập để đặt hàng'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
