import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Star,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import type { ProductDetail } from '../../types/api';
import { formatCert, formatDate, formatProvince, formatVnd } from '../../lib/format';
import { getProductGallery } from '../../lib/productImages';
import { motionTokens } from '../../lib/motionTokens';
import { ProductGallery } from '../../components/ProductGallery';
import { StatusView } from '../../components/StatusView';

interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

/* UI 03 — Chi tiết Sản phẩm với bộ trượt ảnh (Carousel + Swipe + Thumbnails) & Chọn Lô thu hoạch */
export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useAuth();

  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [qty, setQty] = useState(1);
  const [addedMsg, setAddedMsg] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    Promise.all([
      api.get<ProductDetail>(`/api/products/${id}`),
      api.get<ReviewItem[]>(`/api/products/${id}/reviews`).catch(() => ({ data: [] as ReviewItem[] })),
    ])
      .then(([prodRes, revRes]) => {
        setDetail(prodRes.data);
        setReviews(revRes.data);
        const firstInStock = prodRes.data.availableBatches.find((b) => b.availableQuantity > 0);
        setSelectedBatchId(firstInStock?.batchId ?? prodRes.data.availableBatches[0]?.batchId ?? '');
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  const activeBatch = detail?.availableBatches.find((b) => b.batchId === selectedBatchId);

  const handleAdd = (goCart = false) => {
    if (!detail || !activeBatch || activeBatch.availableQuantity <= 0) return;
    addToCart({
      batchId: activeBatch.batchId,
      batchCode: activeBatch.batchCode,
      productId: detail.productId,
      productName: detail.name,
      unitPrice: detail.unitPrice,
      quantity: qty,
      maxStock: activeBatch.availableQuantity,
    });
    if (goCart) {
      navigate('/gio-hang');
    } else {
      setAddedMsg(true);
      setTimeout(() => setAddedMsg(false), 2400);
    }
  };

  if (loading || error || !detail) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
        <StatusView loading={loading} error={error} empty={!loading && !error && !detail} emptyText="Không tìm thấy sản phẩm." />
      </div>
    );
  }

  const avgRating =
    reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '4.9';

  const batchImages =
    activeBatch?.harvestImages && activeBatch.harvestImages.length > 0
      ? activeBatch.harvestImages
      : detail.availableBatches.find((b) => b.harvestImages && b.harvestImages.length > 0)?.harvestImages;

  const gallerySlides =
    batchImages && batchImages.length > 0
      ? batchImages.map((src, idx) => ({
          src,
          caption: `${detail.name} — Ảnh thực tế lô ${activeBatch?.batchCode ?? ''} (${idx + 1}/${batchImages.length})`,
        }))
      : getProductGallery(detail.name);

  return (
    <div className="mx-auto max-w-[1360px] space-y-10 px-4 py-8 sm:px-6">
      <Link to="/san-pham" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-muted hover:text-primary">
        <ArrowLeft className="h-4 w-4" /> Quay lại danh mục nông sản
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-[28px] border border-hairline bg-surface p-5 shadow-xs sm:p-8 lg:grid-cols-12">
        {/* Cột trái (6 cột): Bộ trượt nhiều ảnh + Thẻ cam kết chứng nhận */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={motionTokens.spring.smooth}
          className="space-y-4 lg:col-span-6"
        >
          <ProductGallery slides={gallerySlides} productName={detail.name} />

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-hairline bg-canvas p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-xs font-bold text-ink">Chứng nhận {formatCert(detail.certificationType)}</p>
                <p className="font-mono text-[11px] text-slate-muted">Số: {detail.certificateNumber}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-xs font-bold text-ink">Còn hiệu lực đến</p>
                <p className="font-mono text-[11px] text-slate-muted">{formatDate(detail.certificateExpiresAt)}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Cột phải (6 cột): Thông tin + Chọn lô + Đặt mua COD */}
        <div className="flex flex-col justify-between space-y-6 lg:col-span-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                <Award className="h-3.5 w-3.5" />
                {formatCert(detail.certificationType)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-soft px-2.5 py-1 font-mono text-xs font-bold text-amber-warn">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> {avgRating} ({reviews.length} đánh giá)
              </span>
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{detail.name}</h1>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-muted">
                <MapPin className="h-4 w-4 shrink-0 text-primary" />
                {detail.cooperativeName} — {detail.cooperativeAddress}, {formatProvince(detail.province)}
              </p>
            </div>

            <div className="flex items-baseline gap-2 rounded-2xl bg-canvas px-5 py-4">
              <span className="font-mono text-3xl font-bold text-primary tabular-nums">
                {formatVnd(detail.unitPrice)}
              </span>
              <span className="text-sm text-slate-muted">/ {detail.unit}</span>
            </div>

            {/* Chọn lô thu hoạch */}
            <div className="space-y-2.5">
              <p className="text-sm font-bold text-ink">Chọn lô thu hoạch đang mở bán</p>
              {detail.availableBatches.length === 0 ? (
                <p className="rounded-xl border border-dashed border-hairline p-4 text-sm text-slate-muted">
                  Sản phẩm hiện tạm hết lô hàng đang mở bán.
                </p>
              ) : (
                <div className="space-y-2">
                  {detail.availableBatches.map((b) => {
                    const selected = b.batchId === selectedBatchId;
                    const out = b.availableQuantity <= 0;
                    return (
                      <div
                        key={b.batchId}
                        onClick={() => {
                          if (!out) {
                            setSelectedBatchId(b.batchId);
                            setQty(1);
                          }
                        }}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 transition ${
                          out
                            ? 'cursor-not-allowed border-hairline bg-mist/60 opacity-60'
                            : selected
                              ? 'cursor-pointer border-primary bg-primary-soft/50'
                              : 'cursor-pointer border-hairline bg-surface hover:border-primary/40'
                        }`}
                      >
                        <div>
                          <p className="font-mono text-sm font-bold text-ink">{b.batchCode}</p>
                          <p className="mt-0.5 text-xs text-slate-muted">
                            Vụ {b.season} • Thu hoạch {formatDate(b.harvestedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-lg bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-ink tabular-nums">
                            {out ? 'Tạm hết' : `Còn ${b.availableQuantity} ${detail.unit}`}
                          </span>
                          <Link
                            to={`/truy-xuat/${encodeURIComponent(b.batchCode)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-surface px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                          >
                            <QrCode className="h-3.5 w-3.5" /> Nhật ký QR
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Số lượng & Nút đặt mua COD */}
          {activeBatch && activeBatch.availableQuantity > 0 && (
            <div className="space-y-4 border-t border-hairline pt-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-ink">Số lượng:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface hover:bg-mist"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-base font-bold tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(activeBatch.availableQuantity, q + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface hover:bg-mist"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-muted">Tạm tính: </span>
                  <span className="font-mono text-xl font-bold text-primary tabular-nums">
                    {formatVnd(detail.unitPrice * qty)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleAdd(false)}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-primary bg-surface px-4 text-sm font-semibold text-primary transition hover:bg-primary-soft"
                >
                  <ShoppingBag className="h-4 w-4" /> Thêm vào giỏ hàng
                </button>
                <button
                  type="button"
                  onClick={() => handleAdd(true)}
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover active:-translate-y-px"
                >
                  Mua ngay (Thanh toán COD)
                </button>
              </div>

              {addedMsg && (
                <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-3.5 py-2.5 text-xs font-semibold text-primary">
                  <CheckCircle2 className="h-4 w-4" /> Đã thêm vào giỏ hàng của bạn.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Đánh giá từ khách đã mua */}
      <section className="rounded-[24px] border border-hairline bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
          <h2 className="font-display text-xl font-bold text-ink">
            Đánh giá từ khách đã mua ({reviews.length})
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-soft px-3 py-1 font-mono text-sm font-bold text-amber-warn tabular-nums">
            <Star className="h-4 w-4 fill-amber-500 text-amber-500" /> {avgRating} / 5.0
          </span>
        </div>

        {reviews.length === 0 ? (
          <p className="mt-4 text-sm text-slate-muted">Chưa có đánh giá nào cho sản phẩm này.</p>
        ) : (
          <div className="mt-4 divide-y divide-hairline">
            {reviews.map((r) => (
              <div key={r.id} className="py-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-500">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-amber-500" />
                    ))}
                    <span className="ml-2 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                      Đã mua hàng xác thực
                    </span>
                  </div>
                  <span className="font-mono text-xs text-slate-muted">{formatDate(r.createdAt)}</span>
                </div>
                <p className="mt-2 text-sm text-ink">{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
