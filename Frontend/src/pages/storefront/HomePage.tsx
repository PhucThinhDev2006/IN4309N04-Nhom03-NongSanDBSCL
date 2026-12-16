import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  MapPin,
  QrCode,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PagedResult, ProductCard } from '../../types/api';
import { CERT_TYPES, MEKONG_PROVINCES, formatCert, formatProvince, formatVnd } from '../../lib/format';
import { HERO_IMAGE, getProductFallbackImage, getProductImage, hasDedicatedPhoto } from '../../lib/productImages';
import { fadeUp, motionTokens, staggerList } from '../../lib/motionTokens';
import { ImageSlot } from '../../components/ImageSlot';
import { StatusView } from '../../components/StatusView';

/* UI 01 — Trang chủ Sàn Nông Sản ĐBSCL (chuẩn khung thiết kế Stitch UI-01) */
export function HomePage() {
  const navigate = useNavigate();
  const [showQrInput, setShowQrInput] = useState(false);
  const [batchCode, setBatchCode] = useState('');

  const [selectedCert, setSelectedCert] = useState<number | null>(null);
  const [selectedProvince, setSelectedProvince] = useState<number | null>(null);

  const [products, setProducts] = useState<ProductCard[]>([]);
  const [totalCount, setTotalCount] = useState<number>(260);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .get<PagedResult<ProductCard>>('/api/products', {
        params: {
          certType: selectedCert ?? undefined,
          province: selectedProvince ?? undefined,
          page: 1,
          pageSize: 60,
        },
      })
      .then((res) => {
        // Ưu tiên hiển thị 8 nông sản chủ lực có ảnh chụp riêng đúng 100% trên Trang chủ
        const prioritized = [
          ...res.data.items.filter((p) => hasDedicatedPhoto(p.name)),
          ...res.data.items.filter((p) => !hasDedicatedPhoto(p.name)),
        ].slice(0, 8);
        setProducts(prioritized);
        if (!selectedCert && !selectedProvince && res.data.totalCount > 0) {
          setTotalCount(res.data.totalCount);
        }
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedCert, selectedProvince]);

  const handleTrace = (e: React.FormEvent) => {
    e.preventDefault();
    const code = batchCode.trim();
    if (code) navigate(`/truy-xuat/${encodeURIComponent(code)}`);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-10 px-4 py-6 sm:px-6 sm:py-8">
      {/* HERO CARD — Đúng bố cục Stitch UI-01 */}
      <section className="rounded-[28px] border border-hairline bg-surface p-6 shadow-[0_12px_36px_-20px_rgba(24,24,27,0.12)] sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Cột trái: Thông điệp + 2 CTA + 3 Chỉ số */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerList}
            className="space-y-5 lg:col-span-6"
          >
            <motion.div
              variants={fadeUp}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-primary-soft px-3.5 py-1.5 text-xs font-semibold text-primary"
            >
              <ShieldCheck className="h-4 w-4" />
              Nền tảng nông sản chuẩn hóa Đồng bằng sông Cửu Long
            </motion.div>

            <motion.h1
              variants={fadeUp}
              className="font-display text-3xl font-bold leading-[1.15] text-ink sm:text-[42px]"
            >
              Nông sản ĐBSCL đạt chuẩn —{' '}
              <span className="text-primary">Minh bạch từ vườn đến bàn ăn</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="max-w-lg text-sm leading-relaxed text-slate-muted sm:text-base">
              Kết nối trực tiếp Hợp tác xã và nhà vườn vùng Đồng bằng sông Cửu Long với người tiêu dùng. Mỗi lô hàng đều có nhật ký canh tác khóa bất biến và mã QR truy xuất nguồn gốc rõ ràng.
            </motion.p>

            {/* 2 nút hành động giống mẫu Stitch */}
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/san-pham"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover active:-translate-y-px"
              >
                Khám phá nông sản sạch
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowQrInput((v) => !v)}
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-hairline bg-surface px-5 text-sm font-semibold text-ink transition hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary"
              >
                <QrCode className="h-4 w-4 text-primary" />
                Nhập mã lô truy xuất ngay
              </button>
            </motion.div>

            {/* Thanh nhập mã lô QR mở gọn khi bấm nút */}
            {showQrInput && (
              <motion.form
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={motionTokens.spring.snappy}
                onSubmit={handleTrace}
                className="flex max-w-md gap-2 rounded-xl border border-primary/40 bg-canvas p-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="Nhập mã lô (VD: XOAI-DT-2026)"
                  className="h-10 flex-1 rounded-lg bg-transparent px-3 font-mono text-sm text-ink outline-none placeholder:font-sans placeholder:text-slate-muted"
                />
                <button
                  type="submit"
                  className="h-10 rounded-lg bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
                >
                  Tra cứu
                </button>
              </motion.form>
            )}

            {/* 3 con số thống kê chuẩn Stitch UI-01 */}
            <motion.div
              variants={fadeUp}
              className="grid grid-cols-3 gap-4 border-t border-hairline pt-5"
            >
              <div>
                <p className="font-mono text-2xl font-bold text-primary tabular-nums sm:text-3xl">13</p>
                <p className="mt-0.5 text-xs text-slate-muted">Tỉnh thành ĐBSCL</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-primary tabular-nums sm:text-3xl">
                  {totalCount}+
                </p>
                <p className="mt-0.5 text-xs text-slate-muted">Đặc sản đạt chuẩn</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-bold text-primary tabular-nums sm:text-3xl">100%</p>
                <p className="mt-0.5 text-xs text-slate-muted">Truy xuất mã QR</p>
              </div>
            </motion.div>
          </motion.div>

          {/* Cột phải: Khung ảnh vườn ĐBSCL + Thẻ kính mờ VietGAP */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.smooth}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-[24px] border border-hairline bg-canvas shadow-[0_14px_34px_-18px_rgba(24,24,27,0.22)]">
              <ImageSlot
                src={HERO_IMAGE}
                alt="Vườn nông sản đạt chuẩn ĐBSCL"
                className="h-[320px] w-full sm:h-[400px]"
              />

              {/* Thẻ kính mờ xác thực VietGAP ở góc dưới trái của ảnh */}
              <Link
                to="/truy-xuat/XOAI-DT-2026"
                className="absolute bottom-4 left-4 right-4 flex items-center gap-3 rounded-2xl border border-white/70 bg-white/90 p-3.5 shadow-lg backdrop-blur-md transition hover:bg-white sm:right-auto sm:max-w-xs"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                  <QrCode className="h-6 w-6" />
                </div>
                <div className="min-w-0 leading-tight">
                  <p className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đã xác thực VietGAP
                  </p>
                  <p className="mt-0.5 truncate font-mono text-xs font-semibold text-ink">
                    XOAI-DT-2026 • Xoài Cát Chu
                  </p>
                  <p className="truncate text-[11px] text-slate-muted">
                    HTX Nông Sản Xoài Cao Lãnh
                  </p>
                </div>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* THANH LỌC 2 DÒNG — Giống hệt Stitch UI-01 */}
      <section className="space-y-3 rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold text-slate-muted">Chứng nhận:</span>
          <button
            type="button"
            onClick={() => setSelectedCert(null)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedCert === null
                ? 'bg-primary text-white'
                : 'border border-hairline bg-surface text-ink hover:border-primary/40 hover:text-primary'
            }`}
          >
            Tất cả
          </button>
          {CERT_TYPES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCert(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedCert === c.id
                  ? 'bg-primary text-white'
                  : 'border border-hairline bg-surface text-ink hover:border-primary/40 hover:text-primary'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-hairline pt-3">
          <span className="mr-1 text-xs font-semibold text-slate-muted">Địa phương:</span>
          <button
            type="button"
            onClick={() => setSelectedProvince(null)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              selectedProvince === null
                ? 'bg-primary-soft text-primary'
                : 'bg-mist/70 text-slate-muted hover:text-ink'
            }`}
          >
            13 tỉnh ĐBSCL
          </button>
          {MEKONG_PROVINCES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProvince(p.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                selectedProvince === p.id
                  ? 'bg-primary text-white'
                  : 'bg-mist/70 text-slate-muted hover:bg-primary-soft hover:text-primary'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </section>

      {/* NÔNG SẢN THEO MÙA NỔI BẬT — 8 thẻ có khung ảnh 4:3 */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink sm:text-[28px]">
              Nông sản theo mùa nổi bật
            </h2>
            <p className="mt-1 text-sm text-slate-muted">
              Sản phẩm đạt chuẩn đang sẵn hàng tại các Hợp tác xã ĐBSCL
            </p>
          </div>
          <Link
            to="/san-pham"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            Xem tất cả sản phẩm <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <StatusView
          loading={loading}
          error={error}
          empty={!loading && !error && products.length === 0}
          emptyText="Không có sản phẩm nào khớp bộ lọc đang chọn. Hãy thử chọn lại chứng nhận hoặc tỉnh khác."
        />

        {!loading && !error && products.length > 0 && (
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerList}
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {products.map((p) => (
              <motion.div key={p.productId} variants={fadeUp}>
                <Link
                  to={`/san-pham/${p.productId}`}
                  className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-hairline bg-surface transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_14px_28px_-14px_rgba(27,107,74,0.22)]"
                >
                  {/* Khung ảnh 4:3 */}
                  <div className="overflow-hidden border-b border-hairline">
                    <ImageSlot
                      src={getProductImage(p.name)}
                      fallbackSrc={getProductFallbackImage(p.name)}
                      alt={p.name}
                      className="h-48 w-full transition duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  {/* Nội dung thẻ */}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                          <Award className="h-3 w-3" />
                          {formatCert(p.certificationType)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 font-mono text-xs font-semibold text-amber-warn">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> 4.9
                        </span>
                      </div>

                      <h3 className="mt-2.5 line-clamp-1 font-display text-base font-bold text-ink transition group-hover:text-primary">
                        {p.name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 truncate text-xs text-slate-muted">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                        <span className="truncate">
                          {p.cooperativeName} • {formatProvince(p.province)}
                        </span>
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                      <div>
                        <span className="font-mono text-base font-bold text-primary tabular-nums">
                          {formatVnd(p.unitPrice)}
                        </span>
                        <span className="text-xs text-slate-muted">/{p.unit}</span>
                      </div>
                      <span
                        title="Xem chi tiết & đặt mua"
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary transition group-hover:bg-primary group-hover:text-white"
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* QUY TRÌNH MINH BẠCH 3 BƯỚC — Đúng bố cục 01 / 02 / 03 của Stitch UI-01 */}
      <section className="rounded-[28px] border border-hairline bg-mist/50 px-6 py-10 sm:px-10">
        <div className="text-center">
          <span className="inline-flex rounded-full bg-primary-soft px-3.5 py-1 text-xs font-semibold text-primary">
            Quy trình minh bạch 3 bước
          </span>
          <h2 className="mt-2.5 font-display text-2xl font-bold text-ink sm:text-3xl">
            An tâm tuyệt đối với mọi lô nông sản
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              num: '01',
              icon: <ClipboardCheck className="h-5 w-5 text-primary" />,
              title: 'Ghi nhật ký canh tác',
              desc: 'Nông hộ và Hợp tác xã cập nhật đầy đủ ngày bón phân, tưới tiêu, chăm sóc theo tiêu chuẩn VietGAP/GlobalGAP.',
            },
            {
              num: '02',
              icon: <Clock className="h-5 w-5 text-primary" />,
              title: 'Đủ ngày cách ly an toàn mới thu hoạch',
              desc: 'Hệ thống tự động kiểm soát thời gian cách ly thuốc và chỉ cấp phép chốt thu hoạch khi lô hàng đạt chuẩn an toàn.',
            },
            {
              num: '03',
              icon: <QrCode className="h-5 w-5 text-primary" />,
              title: 'Quét mã QR xem tận vườn',
              desc: 'Người mua quét mã QR trên từng sản phẩm để xem ngay lịch sử canh tác bất biến, chứng nhận và nguồn gốc Hợp tác xã.',
            },
          ].map((step) => (
            <div key={step.num} className="rounded-2xl border border-hairline bg-surface p-6">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
                  {step.icon}
                </div>
                <span className="font-mono text-2xl font-bold text-hairline">{step.num}</span>
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-muted">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
