import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Award, Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PagedResult, ProductCard } from '../../types/api';
import { CERT_TYPES, MEKONG_PROVINCES, formatCert, formatProvince, formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [province, setProvince] = useState(searchParams.get('province') ?? '');
  const [certType, setCertType] = useState(searchParams.get('certType') ?? '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1') || 1);

  const [data, setData] = useState<PagedResult<ProductCard> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Danh mục nông sản sạch</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
            Nông sản đạt chuẩn ĐBSCL
          </h1>
        </div>
        {data && (
          <p className="text-sm text-slate-muted">
            Hiển thị <span className="font-mono font-semibold text-ink tabular-nums">{data.items.length}</span> /{' '}
            <span className="font-mono font-semibold text-ink tabular-nums">{data.totalCount}</span> sản phẩm
          </p>
        )}
      </div>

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
                {data.items.map((p) => (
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
                        <h2 className="mt-4 font-display text-lg font-bold text-ink group-hover:text-primary">
                          {p.name}
                        </h2>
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
