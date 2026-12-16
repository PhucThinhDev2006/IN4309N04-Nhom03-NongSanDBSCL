import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCcw,
  Search,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PagedResult, ProductCard } from '../../types/api';
import { CERT_TYPES, MEKONG_PROVINCES, formatCert, formatProvince, formatVnd } from '../../lib/format';
import { getProductFallbackImage, getProductImage } from '../../lib/productImages';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { ImageSlot } from '../../components/ImageSlot';
import { StatusView } from '../../components/StatusView';

const CERT_BADGE_TONE: Record<string, string> = {
  VietGAP: 'bg-emerald-500/90 text-white',
  GlobalGAP: 'bg-teal-600/90 text-white',
  OCOP: 'bg-amber-500/95 text-white',
  Organic: 'bg-primary/95 text-white',
};

const MAX_PRICE_SLIDER = 900_000;

/* UI 02 — Danh mục & Tìm kiếm Nông sản ĐBSCL (khớp chuẩn mẫu Stitch UI-02) */
export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [province, setProvince] = useState(searchParams.get('province') ?? '');
  const [certType, setCertType] = useState(searchParams.get('certType') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '0');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? String(MAX_PRICE_SLIDER));
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1') || 1);

  const [data, setData] = useState<PagedResult<ProductCard> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Đồng bộ khi người dùng gõ tìm kiếm mới trên thanh Header lúc đang ở sẵn trang /san-pham
  useEffect(() => {
    setSearch(searchParams.get('q') ?? '');
    setProvince(searchParams.get('province') ?? '');
    setCertType(searchParams.get('certType') ?? '');
    setPage(1);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const minVal = Number(minPrice);
    const maxVal = Number(maxPrice);
    api
      .get<PagedResult<ProductCard>>('/api/products', {
        params: {
          search: search.trim() || undefined,
          province: province ? Number(province) : undefined,
          certType: certType ? Number(certType) : undefined,
          minPrice: minVal > 0 ? minVal : undefined,
          maxPrice: maxVal > 0 && maxVal < MAX_PRICE_SLIDER ? maxVal : undefined,
          page,
          pageSize: 9,
        },
      })
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, province, certType, minPrice, maxPrice, page]);

  const syncUrl = (next: { q?: string; province?: string; certType?: string }) => {
    const params = new URLSearchParams();
    if (next.q) params.set('q', next.q);
    if (next.province) params.set('province', next.province);
    if (next.certType) params.set('certType', next.certType);
    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearch('');
    setProvince('');
    setCertType('');
    setMinPrice('0');
    setMaxPrice(String(MAX_PRICE_SLIDER));
    setSortBy('default');
    setPage(1);
    setSearchParams({});
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.totalCount / data.pageSize)) : 1;

  const sortedItems = data
    ? [...data.items].sort((a, b) =>
        sortBy === 'price-asc'
          ? a.unitPrice - b.unitPrice
          : sortBy === 'price-desc'
            ? b.unitPrice - a.unitPrice
            : 0
      )
    : [];

  // Tạo cửa sổ số trang gọn (tối đa 5 nút số quanh trang hiện tại)
  const pageNumbers: number[] = [];
  const startPage = Math.max(1, Math.min(page - 2, totalPages - 4));
  const endPage = Math.min(totalPages, startPage + 4);
  for (let p = startPage; p <= endPage; p++) pageNumbers.push(p);

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      {/* Breadcrumb + Tiêu đề */}
      <div className="mb-6">
        <nav className="flex items-center gap-1.5 text-xs text-slate-muted">
          <Link to="/" className="hover:text-primary">Trang chủ</Link>
          <span>/</span>
          <span className="font-medium text-ink">Danh mục nông sản</span>
        </nav>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-[32px]">
          Danh mục Nông sản ĐBSCL
        </h1>
        <p className="mt-1 text-sm text-slate-muted">
          Kết nối trực tiếp từ 13 tỉnh thành Đồng bằng sông Cửu Long với chứng nhận VietGAP, GlobalGAP, OCOP và truy xuất QR minh bạch.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* SIDEBAR BỘ LỌC TÌM KIẾM (khớp mẫu Stitch UI-02) */}
        <aside className="h-fit rounded-[20px] border border-hairline bg-surface p-5 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-ink">
              <Filter className="h-4 w-4 text-primary" /> Bộ lọc tìm kiếm
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Xóa bộ lọc
            </button>
          </div>

          <div className="mt-4 space-y-5">
            {/* Từ khóa */}
            <div>
              <label className="mb-1.5 block text-xs font-bold text-ink">Từ khóa</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                    syncUrl({ q: e.target.value, province, certType });
                  }}
                  placeholder="Xoài, gạo ST25, bưởi..."
                  className="h-10 w-full rounded-xl border border-hairline bg-canvas pl-9 pr-3 text-sm outline-none focus:border-primary focus:bg-surface"
                />
              </div>
            </div>

            {/* Chứng nhận chất lượng — Checkbox list */}
            <div>
              <p className="mb-2 text-xs font-bold text-ink">Chứng nhận chất lượng</p>
              <div className="space-y-2">
                {CERT_TYPES.map((c) => {
                  const checked = certType === String(c.id);
                  const displayLabel = c.key === 'OCOP' ? 'OCOP (3–5 sao)' : c.label;
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-ink hover:text-primary"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked ? '' : String(c.id);
                          setCertType(next);
                          setPage(1);
                          syncUrl({ q: search, province, certType: next });
                        }}
                        className="h-4 w-4 rounded border-hairline accent-primary"
                      />
                      <span className={checked ? 'font-semibold text-primary' : ''}>{displayLabel}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Tỉnh / Thành phố (13) — Checkbox list */}
            <div>
              <p className="mb-2 text-xs font-bold text-ink">Tỉnh / Thành phố (13)</p>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {MEKONG_PROVINCES.map((p) => {
                  const checked = province === String(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-ink hover:text-primary"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          const next = checked ? '' : String(p.id);
                          setProvince(next);
                          setPage(1);
                          syncUrl({ q: search, province: next, certType });
                        }}
                        className="h-4 w-4 rounded border-hairline accent-primary"
                      />
                      <span className={checked ? 'font-semibold text-primary' : ''}>{p.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Khoảng giá (VNĐ) + Slider xanh */}
            <div>
              <p className="mb-2 text-xs font-bold text-ink">Khoảng giá (VNĐ)</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-[11px] text-slate-muted">Từ</span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={minPrice}
                    onChange={(e) => {
                      setMinPrice(e.target.value);
                      setPage(1);
                    }}
                    className="mt-0.5 h-9 w-full rounded-lg border border-hairline px-2.5 font-mono text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-muted">Đến</span>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={maxPrice}
                    onChange={(e) => {
                      setMaxPrice(e.target.value);
                      setPage(1);
                    }}
                    className="mt-0.5 h-9 w-full rounded-lg border border-hairline px-2.5 font-mono text-xs outline-none focus:border-primary"
                  />
                </div>
              </div>
              <input
                type="range"
                min={20000}
                max={MAX_PRICE_SLIDER}
                step={10000}
                value={Math.min(MAX_PRICE_SLIDER, Number(maxPrice) || MAX_PRICE_SLIDER)}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className="mt-3 w-full cursor-pointer accent-primary"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-slate-muted">
                <span>0đ</span>
                <span>{formatVnd(Number(maxPrice) || MAX_PRICE_SLIDER)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-hairline bg-surface text-xs font-semibold text-ink transition hover:border-primary/40 hover:bg-primary-soft/50 hover:text-primary"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Xóa bộ lọc
            </button>
          </div>
        </aside>

        {/* KHU VỰC KẾT QUẢ BÊN PHẢI */}
        <div className="space-y-5 lg:col-span-9">
          {/* Thanh đếm & Sắp xếp (card trắng ngang chuẩn Stitch) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-hairline bg-surface px-5 py-3.5">
            <p className="text-sm text-slate-muted">
              Hiển thị{' '}
              <span className="font-mono font-bold text-ink tabular-nums">{data?.totalCount ?? 0}</span>{' '}
              nông sản đạt chuẩn
            </p>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-muted">Sắp xếp theo:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'default' | 'price-asc' | 'price-desc')}
                className="h-9 rounded-xl border border-hairline bg-canvas px-3 text-xs font-semibold text-ink outline-none focus:border-primary"
              >
                <option value="default">Mới nhất</option>
                <option value="price-asc">Giá: Thấp → Cao</option>
                <option value="price-desc">Giá: Cao → Thấp</option>
              </select>
            </div>
          </div>

          {/* Chip bộ lọc đang bật */}
          {(province || certType || search.trim()) && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-muted">Đang lọc:</span>
              {province && (
                <button
                  type="button"
                  onClick={() => {
                    setProvince('');
                    syncUrl({ q: search, certType });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"
                >
                  {formatProvince(province)} <X className="h-3.5 w-3.5" />
                </button>
              )}
              {certType && (
                <button
                  type="button"
                  onClick={() => {
                    setCertType('');
                    syncUrl({ q: search, province });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"
                >
                  {formatCert(certType)} <X className="h-3.5 w-3.5" />
                </button>
              )}
              {search.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    syncUrl({ province, certType });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink"
                >
                  &ldquo;{search.trim()}&rdquo; <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <StatusView
            loading={loading}
            error={error}
            empty={!loading && !error && sortedItems.length === 0}
            emptyText="Không tìm thấy nông sản nào khớp bộ lọc. Hãy thử bấm Xóa bộ lọc."
          />

          {/* Lưới 3 cột chuẩn Stitch UI-02 */}
          {!loading && !error && sortedItems.length > 0 && (
            <>
              <motion.div
                initial="hidden"
                animate="visible"
                variants={staggerList}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
              >
                {sortedItems.map((p) => {
                  const badgeTone = CERT_BADGE_TONE[p.certificationType] ?? 'bg-primary/90 text-white';
                  return (
                    <motion.div key={p.productId} variants={fadeUp}>
                      <Link
                        to={`/san-pham/${p.productId}`}
                        className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-hairline bg-surface transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_14px_28px_-14px_rgba(27,107,74,0.22)]"
                      >
                        {/* Ảnh 4:3 + Huy hiệu chứng nhận nổi góc trên trái */}
                        <div className="relative overflow-hidden border-b border-hairline">
                          <ImageSlot
                            src={getProductImage(p.name)}
                            fallbackSrc={getProductFallbackImage(p.name)}
                            alt={p.name}
                            className="h-48 w-full transition duration-300 group-hover:scale-[1.03]"
                          />
                          <span
                            className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-xs ${badgeTone}`}
                          >
                            <Award className="h-3 w-3" />
                            {formatCert(p.certificationType)}
                          </span>
                        </div>

                        {/* Nội dung thẻ */}
                        <div className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-muted">
                              <span className="truncate">
                                {p.cooperativeName} • {formatProvince(p.province)}
                              </span>
                              <span className="inline-flex shrink-0 items-center gap-0.5 font-mono font-semibold text-amber-warn">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> 4.9
                              </span>
                            </div>

                            <h2 className="mt-1.5 line-clamp-1 font-display text-base font-bold text-ink transition group-hover:text-primary">
                              {p.name}
                            </h2>
                          </div>

                          <div className="mt-4 flex items-center justify-between pt-2">
                            <div>
                              <span className="font-mono text-lg font-bold text-primary tabular-nums">
                                {formatVnd(p.unitPrice)}
                              </span>
                              <span className="text-xs text-slate-muted"> / {p.unit}</span>
                            </div>
                            <span
                              title="Xem chi tiết & đặt mua"
                              className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-canvas text-primary transition group-hover:border-primary group-hover:bg-primary group-hover:text-white"
                            >
                              <ShoppingCart className="h-4 w-4" />
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  );
                })}
              </motion.div>

              {/* Thanh phân trang đánh số chuẩn Stitch UI-02 */}
              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <span className="font-mono text-xs text-slate-muted tabular-nums">
                    Trang {page} / {totalPages}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      aria-label="Trang trước"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface text-ink hover:bg-mist disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>

                    {pageNumbers.map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg font-mono text-xs font-bold transition ${
                          num === page
                            ? 'bg-primary text-white shadow-xs'
                            : 'border border-hairline bg-surface text-ink hover:border-primary/40 hover:text-primary'
                        }`}
                      >
                        {num}
                      </button>
                    ))}

                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      aria-label="Trang sau"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface text-ink hover:bg-mist disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
