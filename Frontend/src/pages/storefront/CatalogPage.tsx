import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Award, Filter, MapPin, RotateCcw, Search, ShoppingCart, X } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PagedResult, ProductCard } from '../../types/api';
import { CERT_TYPES, MEKONG_PROVINCES, formatCert, formatProvince, formatVnd } from '../../lib/format';
import { getProductFallbackImage, getProductImage } from '../../lib/productImages';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { ImageSlot } from '../../components/ImageSlot';
import { StatusView } from '../../components/StatusView';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [province, setProvince] = useState(searchParams.get('province') ?? '');
  const [certType, setCertType] = useState(searchParams.get('certType') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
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
    api
      .get<PagedResult<ProductCard>>('/api/products', {
        params: {
          search: search.trim() || undefined,
          province: province ? Number(province) : undefined,
          certType: certType ? Number(certType) : undefined,
          minPrice: minPrice ? Number(minPrice) : undefined,
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          page,
          pageSize: 9,
        },
      })
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [search, province, certType, minPrice, maxPrice, page]);

  const syncUrl = (next: Record<string, string>) => {
    const params = new URLSearchParams();
    Object.entries(next).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    setSearchParams(params);
  };

  const resetFilters = () => {
    setSearch('');
    setProvince('');
    setCertType('');
    setMinPrice('');
    setMaxPrice('');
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

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Danh mục nông sản sạch</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
            Nông sản đạt chuẩn ĐBSCL
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {data && (
            <p className="text-sm text-slate-muted">
              <span className="font-mono font-semibold text-ink tabular-nums">{data.totalCount}</span> sản phẩm đạt chuẩn
            </p>
          )}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'default' | 'price-asc' | 'price-desc')}
            className="h-10 rounded-xl border border-hairline bg-surface px-3 text-xs font-semibold text-ink outline-none focus:border-primary"
          >
            <option value="default">Sắp xếp: Nổi bật</option>
            <option value="price-asc">Giá: Thấp → Cao</option>
            <option value="price-desc">Giá: Cao → Thấp</option>
          </select>
        </div>
      </div>

      {/* Chip bộ lọc đang áp dụng */}
      {(province || certType || search.trim()) && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-muted">Đang lọc:</span>
          {province && (
            <button
              type="button"
              onClick={() => setProvince('')}
              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"
            >
              {formatProvince(province)} <X className="h-3.5 w-3.5" />
            </button>
          )}
          {certType && (
            <button
              type="button"
              onClick={() => setCertType('')}
              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary"
            >
              {formatCert(certType)} <X className="h-3.5 w-3.5" />
            </button>
          )}
          {search.trim() && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink"
            >
              &ldquo;{search.trim()}&rdquo; <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside className="h-fit rounded-2xl border border-hairline bg-surface p-5 lg:col-span-3">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <span className="inline-flex items-center gap-2 text-sm font-bold text-ink">
              <Filter className="h-4 w-4 text-primary" /> Bộ lọc tìm kiếm
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-muted hover:text-primary"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Từ khóa</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                    syncUrl({ q: e.target.value, province, certType, minPrice, maxPrice });
                  }}
                  placeholder="Tên trái cây, gạo, HTX..."
                  className="h-10 w-full rounded-xl border border-hairline bg-surface pl-9 pr-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Tỉnh / Thành ĐBSCL</label>
              <select
                value={province}
                onChange={(e) => {
                  setProvince(e.target.value);
                  setPage(1);
                  syncUrl({ q: search, province: e.target.value, certType, minPrice, maxPrice });
                }}
                className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm outline-none focus:border-primary"
              >
                <option value="">Tất cả 13 tỉnh ĐBSCL</option>
                {MEKONG_PROVINCES.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Chứng nhận chất lượng</label>
              <select
                value={certType}
                onChange={(e) => {
                  setCertType(e.target.value);
                  setPage(1);
                  syncUrl({ q: search, province, certType: e.target.value, minPrice, maxPrice });
                }}
                className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm outline-none focus:border-primary"
              >
                <option value="">Tất cả chứng nhận</option>
                {CERT_TYPES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Khoảng giá (VNĐ)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Từ"
                  className="h-10 rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                />
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Đến"
                  className="h-10 rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Product Results */}
        <div className="space-y-6 lg:col-span-9">
          <StatusView
            loading={loading}
            error={error}
            empty={!loading && !error && (data?.items.length ?? 0) === 0}
            emptyText="Không tìm thấy nông sản nào khớp bộ lọc. Hãy thử xóa bớt điều kiện lọc."
          />

          {!loading && !error && data && data.items.length > 0 && (
            <>
              <motion.div
                initial="hidden"
                animate="visible"
                variants={staggerList}
                className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
              >
                {sortedItems.map((p) => (
                  <motion.div key={p.productId} variants={fadeUp}>
                    <Link
                      to={`/san-pham/${p.productId}`}
                      className="group flex h-full flex-col overflow-hidden rounded-[20px] border border-hairline bg-surface transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_12px_28px_-14px_rgba(27,107,74,0.22)]"
                    >
                      <div className="overflow-hidden border-b border-hairline">
                        <ImageSlot
                          src={getProductImage(p.name)}
                          fallbackSrc={getProductFallbackImage(p.name)}
                          alt={p.name}
                          className="h-44 w-full transition duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                              <Award className="h-3 w-3" />
                              {formatCert(p.certificationType)}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-slate-muted">
                              <MapPin className="h-3.5 w-3.5" />
                              {formatProvince(p.province)}
                            </span>
                          </div>
                          <h2 className="mt-3 line-clamp-1 font-display text-base font-bold text-ink group-hover:text-primary">
                            {p.name}
                          </h2>
                          <p className="mt-1 truncate text-xs text-slate-muted">{p.cooperativeName}</p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3">
                          <div>
                            <span className="font-mono text-base font-bold text-primary tabular-nums">
                              {formatVnd(p.unitPrice)}
                            </span>
                            <span className="text-xs text-slate-muted">/{p.unit}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg bg-mist px-2 py-1 font-mono text-[11px] font-medium text-ink tabular-nums">
                              Còn {p.totalAvailableStock}
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-soft text-primary group-hover:bg-primary group-hover:text-white">
                              <ShoppingCart className="h-3.5 w-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="h-10 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium disabled:opacity-45"
                  >
                    Trang trước
                  </button>
                  <span className="px-3 font-mono text-sm text-slate-muted tabular-nums">
                    {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="h-10 rounded-xl border border-hairline bg-surface px-4 text-sm font-medium disabled:opacity-45"
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
