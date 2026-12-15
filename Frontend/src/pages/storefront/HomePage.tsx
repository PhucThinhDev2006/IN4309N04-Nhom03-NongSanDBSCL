import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  MapPin,
  QrCode,
  ShieldCheck,
  Sprout,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PagedResult, ProductCard } from '../../types/api';
import { CERT_TYPES, MEKONG_PROVINCES, formatCert, formatProvince, formatVnd } from '../../lib/format';
import { fadeUp, motionTokens, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

export function HomePage() {
  const navigate = useNavigate();
  const [batchCode, setBatchCode] = useState('');
  const [products, setProducts] = useState<ProductCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<PagedResult<ProductCard>>('/api/products', { params: { page: 1, pageSize: 8 } })
      .then((res) => setProducts(res.data.items))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleTrace = (e: React.FormEvent) => {
    e.preventDefault();
    const code = batchCode.trim();
    if (code) navigate(`/truy-xuat/${encodeURIComponent(code)}`);
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-14 px-4 py-8 sm:px-6 sm:py-12">
      {/* UI 01 — Asymmetric Split Hero (chuẩn DESIGN.md + Stitch) */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={staggerList}
          className="space-y-6 lg:col-span-7"
        >
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-primary-soft px-3.5 py-1.5 text-xs font-semibold text-primary">
            <ShieldCheck className="h-4 w-4" />
            Nông sản chuẩn VietGAP • GlobalGAP • OCOP miền Tây
          </motion.div>

          <motion.h1
            variants={fadeUp}
            className="font-display text-3xl font-bold leading-[1.14] text-ink sm:text-5xl"
          >
            Nông sản sạch từ vườn{' '}
            <span className="text-primary">Đồng bằng sông Cửu Long</span>, minh bạch đến từng mã QR.
          </motion.h1>

          <motion.p variants={fadeUp} className="max-w-xl text-base leading-relaxed text-slate-muted">
            Đặt mua trực tiếp từ Hợp tác xã có chứng nhận còn hiệu lực. Mọi lô thu hoạch đều hoàn tất thời gian cách ly an toàn và công khai toàn bộ nhật ký canh tác khi quét mã QR.
          </motion.p>

          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-3">
            <Link
              to="/san-pham"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover active:-translate-y-px"
            >
              Khám phá nông sản sạch
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          {/* Inline QR quick lookup */}
          <motion.form
            variants={fadeUp}
            onSubmit={handleTrace}
            className="flex max-w-lg flex-col gap-2 rounded-2xl border border-hairline bg-surface p-2 shadow-sm sm:flex-row"
          >
            <div className="relative flex-1">
              <QrCode className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="Nhập mã lô hàng (VD: LO-XOAI-2026-01)"
                className="h-10 w-full rounded-xl bg-transparent pl-10 pr-3 font-mono text-sm text-ink outline-none placeholder:font-sans placeholder:text-slate-muted"
              />
            </div>
            <button
              type="submit"
              className="h-10 shrink-0 rounded-xl border border-hairline bg-mist px-4 text-sm font-semibold text-ink transition hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
            >
              Truy xuất ngay
            </button>
          </motion.form>
        </motion.div>

        {/* Right Editorial Feature Panel */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={motionTokens.spring.smooth}
          className="lg:col-span-5"
        >
          <div className="rounded-[24px] border border-hairline bg-surface p-6 shadow-[0_12px_32px_-16px_rgba(24,24,27,0.12)]">
            <div className="rounded-2xl bg-primary p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                Kiểm chứng nguồn gốc tại vườn
              </p>
              <p className="mt-2 font-display text-2xl font-bold leading-snug">
                13 tỉnh thành ĐBSCL • 100% lô mở bán có tem QR
              </p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-mono text-xl font-bold tabular-nums">4 chuẩn</p>
                  <p className="mt-0.5 text-xs text-emerald-100">VietGAP, GlobalGAP, OCOP, Hữu cơ</p>
                </div>
                <div className="rounded-xl bg-white/10 p-3.5">
                  <p className="font-mono text-xl font-bold tabular-nums">COD</p>
                  <p className="mt-0.5 text-xs text-emerald-100">Nhận hàng kiểm tra tem mới trả tiền</p>
                </div>
              </div>
            </div>

            <div className="mt-4 divide-y divide-hairline">
              <div className="flex items-center gap-3 py-3 text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                <span className="text-slate-muted">Chặn thu hoạch sớm nếu chưa hết ngày cách ly thuốc</span>
              </div>
              <div className="flex items-center gap-3 py-3 text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                <span className="text-slate-muted">Nhật ký canh tác khóa cứng bất biến ngay khi chốt lô</span>
              </div>
              <div className="flex items-center gap-3 py-3 text-sm">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                <span className="text-slate-muted">Cảnh báo đỏ tức thời nếu lô hàng bị thu hồi khẩn cấp</span>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Quick Filter Chips: Chứng nhận & Tỉnh ĐBSCL */}
      <section className="space-y-4 rounded-2xl border border-hairline bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-ink">Lọc nhanh theo chứng nhận &amp; vùng trồng</h2>
          <Link to="/san-pham" className="text-sm font-semibold text-primary hover:underline">
            Xem tất cả →
          </Link>
        </div>
        <div className="flex flex-wrap gap-2">
          {CERT_TYPES.map((c) => (
            <Link
              key={c.id}
              to={`/san-pham?certType=${c.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-primary-soft px-3.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
            >
              <Award className="h-3.5 w-3.5" />
              {c.label}
            </Link>
          ))}
          {MEKONG_PROVINCES.slice(0, 7).map((p) => (
            <Link
              key={p.id}
              to={`/san-pham?province=${p.id}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-mist/70 px-3.5 py-1.5 text-xs font-medium text-ink transition hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
            >
              <MapPin className="h-3.5 w-3.5 text-slate-muted" />
              {p.label}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Products Grid */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Mùa vụ đang mở bán</p>
            <h2 className="mt-1 font-display text-2xl font-bold text-ink">Nông sản nổi bật từ các Hợp tác xã</h2>
          </div>
          <Link
            to="/san-pham"
            className="hidden items-center gap-1.5 text-sm font-semibold text-primary hover:underline sm:inline-flex"
          >
            Xem toàn bộ danh mục <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <StatusView
          loading={loading}
          error={error}
          empty={!loading && !error && products.length === 0}
          emptyText="Hiện chưa có lô nông sản nào đang mở bán. Vui lòng quay lại sau."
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
                  className="group flex h-full flex-col justify-between rounded-[20px] border border-hairline bg-surface p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_28px_-14px_rgba(27,107,74,0.22)]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-semibold text-primary">
                        <Award className="h-3 w-3" />
                        {formatCert(p.certificationType)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-muted">
                        <MapPin className="h-3.5 w-3.5" />
                        {formatProvince(p.province)}
                      </span>
                    </div>

                    <h3 className="mt-4 font-display text-lg font-bold text-ink transition group-hover:text-primary">
                      {p.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-muted">{p.cooperativeName}</p>
                  </div>

                  <div className="mt-5 flex items-end justify-between border-t border-hairline pt-4">
                    <div>
                      <p className="font-mono text-lg font-bold text-primary tabular-nums">
                        {formatVnd(p.unitPrice)}
                      </p>
                      <p className="text-[11px] text-slate-muted">/ {p.unit}</p>
                    </div>
                    <span className="rounded-lg bg-mist px-2.5 py-1 font-mono text-xs font-medium text-ink tabular-nums">
                      Còn {p.totalAvailableStock}
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      {/* Asymmetric Transparency Section (no 3-equal-card cliché) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-[22px] border border-hairline bg-surface p-7 lg:col-span-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Sprout className="h-5 w-5" />
          </div>
          <h3 className="mt-4 font-display text-xl font-bold text-ink">
            Quy trình minh bạch 3 bước từ vườn đến tay người mua
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-muted">
            Mỗi Hợp tác xã ghi chép đầy đủ nhật ký gieo trồng, bón phân và phun thuốc. Hệ thống tự động kiểm soát thời gian cách ly an toàn trước khi cấp tem QR mở bán.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:col-span-7">
          <div className="rounded-[22px] border border-hairline bg-surface p-6">
            <ClipboardCheck className="h-6 w-6 text-primary" />
            <h4 className="mt-3 font-display text-base font-bold text-ink">1. Đủ ngày cách ly mới được chốt thu hoạch</h4>
            <p className="mt-1.5 text-sm text-slate-muted">
              Hệ thống đối chiếu ngày phun thuốc gần nhất cùng số ngày cách ly quy định, ngăn chặn triệt để việc thu hoạch non.
            </p>
          </div>
          <div className="rounded-[22px] border border-hairline bg-surface p-6">
            <QrCode className="h-6 w-6 text-primary" />
            <h4 className="mt-3 font-display text-base font-bold text-ink">2. Quét mã QR kiểm tra toàn bộ nhật ký</h4>
            <p className="mt-1.5 text-sm text-slate-muted">
              Người tiêu dùng không cần đăng nhập vẫn xem được chứng nhận, ngày thu hoạch và mọi mốc chăm sóc đã khóa bất biến.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
