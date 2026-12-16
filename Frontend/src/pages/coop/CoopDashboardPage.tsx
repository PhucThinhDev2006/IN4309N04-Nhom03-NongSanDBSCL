import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  PackageCheck,
  QrCode,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { CoopRevenueReport, OrderDto } from '../../types/api';
import { BATCH_STATUS_META, ORDER_STATUS_META, formatDate, formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface BatchLite {
  id: string;
  batchCode: string;
  season: string;
  availableQuantity: number;
  status: string;
  safeHarvestDate?: string;
}

/* UI 10 — Tổng quan Doanh thu & Vận hành Hợp tác xã (đầy đặn chuẩn sàn TMĐT) */
export function CoopDashboardPage() {
  const [report, setReport] = useState<CoopRevenueReport | null>(null);
  const [batches, setBatches] = useState<BatchLite[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<CoopRevenueReport>('/api/reports/coop'),
      api.get<BatchLite[]>('/api/batches/me').catch(() => ({ data: [] as BatchLite[] })),
      api.get<OrderDto[]>('/api/orders/coop').catch(() => ({ data: [] as OrderDto[] })),
    ])
      .then(([repRes, batchRes, ordRes]) => {
        setReport(repRes.data);
        setBatches(batchRes.data);
        setOrders(ordRes.data);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || error || !report) {
    return (
      <StatusView
        loading={loading}
        error={error}
        empty={!loading && !error && !report}
        emptyText="Hãy cập nhật hồ sơ Hợp tác xã để bắt đầu xem báo cáo."
      />
    );
  }

  const onSaleCount = batches.filter((b) => b.status === 'OnSale').length;
  const pendingOrders = orders.filter((o) => o.status === 'Pending');
  const maxProductRev = Math.max(1, ...report.byProduct.map((p) => p.grossRevenue));

  const kpis = [
    {
      label: 'Tổng doanh thu hoàn thành',
      value: formatVnd(report.grossRevenue),
      sub: `Phí sàn 5%: ${formatVnd(report.commissionFee)}`,
      icon: <Banknote className="h-5 w-5 text-primary" />,
    },
    {
      label: 'Doanh thu thực nhận (95%)',
      value: formatVnd(report.netRevenue),
      sub: 'Đối soát trực tiếp đơn hoàn thành',
      icon: <Wallet className="h-5 w-5 text-primary" />,
    },
    {
      label: 'Đơn hàng COD',
      value: `${report.completedOrderCount} / ${orders.length}`,
      sub: `${pendingOrders.length} đơn đang chờ xác nhận`,
      icon: <PackageCheck className="h-5 w-5 text-primary" />,
    },
    {
      label: 'Lô hàng & Tem QR',
      value: `${onSaleCount} / ${batches.length}`,
      sub: 'Lô đang mở bán công khai',
      icon: <Boxes className="h-5 w-5 text-primary" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner chào HTX */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Kênh Hợp tác xã</p>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-ink">{report.cooperativeName}</h1>
          <p className="mt-1 text-xs text-slate-muted">
            Theo dõi doanh thu, tình trạng lô thu hoạch cách ly thuốc và đơn đặt hàng COD trong ngày.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/htx/lo-hang"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <QrCode className="h-4 w-4" /> Quản lý lô &amp; QR
          </Link>
          <Link
            to="/htx/don-hang"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-canvas px-4 text-xs font-semibold text-ink hover:border-primary/40"
          >
            Xử lý đơn ({pendingOrders.length} mới) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* 4 KPI cards */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerList}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpis.map((k) => (
          <motion.div key={k.label} variants={fadeUp} className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted">{k.label}</span>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft">{k.icon}</div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-ink tabular-nums">{k.value}</p>
            <p className="mt-1 text-[11px] text-slate-muted">{k.sub}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Hàng 2: Biểu đồ doanh thu theo sản phẩm (7 cột) + Lô hàng cần chú ý (5 cột) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
              <TrendingUp className="h-4 w-4 text-primary" /> Biểu đồ doanh thu theo nông sản
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" /> Đơn hoàn thành
            </span>
          </div>

          {report.byProduct.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-muted">
              Chưa có đơn hàng hoàn thành nào trong kỳ. Khi đơn được xác nhận hoàn thành, biểu đồ doanh thu sẽ tự động cập nhật tại đây.
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {report.byProduct.slice(0, 6).map((p) => {
                const pct = Math.max(8, Math.round((p.grossRevenue / maxProductRev) * 100));
                return (
                  <div key={p.productId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">{p.productName}</span>
                      <span className="font-mono font-bold text-primary tabular-nums">
                        {formatVnd(p.grossRevenue)} ({p.totalQuantitySold} đã bán)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-mist">
                      <div
                        style={{ width: `${pct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-500"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tình trạng Lô thu hoạch gần nhất */}
        <div className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <h2 className="font-display text-base font-bold text-ink">Lô thu hoạch gần nhất</h2>
            <Link to="/htx/lo-hang" className="text-xs font-semibold text-primary hover:underline">
              Xem tất cả ({batches.length})
            </Link>
          </div>

          {batches.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-muted">Chưa có lô thu hoạch nào.</p>
          ) : (
            <div className="mt-3 divide-y divide-hairline">
              {batches.slice(0, 5).map((b) => {
                const meta = BATCH_STATUS_META[b.status] ?? {
                  label: b.status,
                  tone: 'bg-mist text-slate-muted border-hairline',
                };
                return (
                  <div key={b.id} className="flex items-center justify-between gap-2 py-3 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-mono font-bold text-ink">{b.batchCode}</p>
                      <p className="text-[11px] text-slate-muted">
                        Vụ {b.season} • Tồn: <strong className="font-mono">{b.availableQuantity}</strong>
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
                      {meta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Hàng 3: Đơn hàng COD mới nhất cần HTX xử lý */}
      <div className="rounded-2xl border border-hairline bg-surface">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
            {pendingOrders.length > 0 && <AlertCircle className="h-4 w-4 text-amber-warn" />}
            Đơn hàng gần đây của Hợp tác xã
          </h2>
          <Link to="/htx/don-hang" className="text-xs font-semibold text-primary hover:underline">
            Quản lý toàn bộ đơn →
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="p-6 text-sm text-slate-muted">Chưa có đơn đặt mua nào gửi tới Hợp tác xã.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Mã đơn</th>
                  <th className="px-5 py-3 font-semibold">Địa chỉ giao</th>
                  <th className="px-5 py-3 font-semibold">Trạng thái</th>
                  <th className="px-5 py-3 text-right font-semibold">Tổng COD</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {orders.slice(0, 5).map((o) => {
                  const meta = ORDER_STATUS_META[o.status] ?? {
                    label: o.status,
                    tone: 'bg-mist text-slate-muted border-hairline',
                  };
                  return (
                    <tr key={o.orderId} className="hover:bg-canvas/60">
                      <td className="px-5 py-3">
                        <p className="font-mono text-xs font-bold text-ink">#{o.orderId.slice(0, 8).toUpperCase()}</p>
                        <p className="text-[11px] text-slate-muted">{formatDate(o.createdAt)}</p>
                      </td>
                      <td className="max-w-xs truncate px-5 py-3 text-xs text-slate-muted">{o.shippingAddress}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.tone}`}>
                          {meta.label}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-bold text-primary tabular-nums">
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
    </div>
  );
}
