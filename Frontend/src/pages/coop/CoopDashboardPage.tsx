import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Calendar,
  ClipboardCheck,
  Plus,
  QrCode,
  Truck,
  Wallet,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { CoopRevenueReport, OrderDto } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface BatchLite {
  id: string;
  batchCode: string;
  season: string;
  availableQuantity: number;
  status: string;
}

/* UI 10 — Tổng quan Hợp tác xã (chuẩn bố cục Stitch) */
export function CoopDashboardPage() {
  const [report, setReport] = useState<CoopRevenueReport | null>(null);
  const [batches, setBatches] = useState<BatchLite[]>([]);
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [chartMode, setChartMode] = useState<'revenue' | 'quantity'>('revenue');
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

  const now = new Date();
  const monthLabel = `Tháng ${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const onSaleCount = batches.filter((b) => b.status === 'OnSale').length;
  const pendingOrders = orders.filter((o) => o.status === 'Pending');

  const totalGross = report.byProduct.reduce((s, p) => s + p.grossRevenue, 0);
  const totalQty = report.byProduct.reduce((s, p) => s + p.totalQuantitySold, 0);
  const maxVal = Math.max(
    1,
    ...report.byProduct.map((p) => (chartMode === 'revenue' ? p.grossRevenue : p.totalQuantitySold))
  );
  const todoCount = 1 + (pendingOrders.length > 0 ? 1 : 0);

  const kpis = [
    {
      label: 'Tổng doanh thu hoàn thành',
      value: formatVnd(report.grossRevenue),
      sub: `Phí sàn 5%: ${formatVnd(report.commissionFee)}`,
      icon: <Banknote className="h-5 w-5 text-primary" />,
    },
    {
      label: 'Doanh thu thực nhận (sau 5% hoa hồng)',
      value: formatVnd(report.netRevenue),
      sub: 'Đã khấu trừ 5% phí vận hành sàn',
      icon: <Wallet className="h-5 w-5 text-primary" />,
    },
    {
      label: 'Tổng đơn hàng',
      value: `${report.completedOrderCount} đơn`,
      sub: `Chỉ tính đơn đã giao thành công (${orders.length} tổng đơn)`,
      icon: <Truck className="h-5 w-5 text-primary" />,
    },
    {
      label: 'Số lô hàng đang mở bán',
      value: `${onSaleCount} lô`,
      sub: `${batches.length} tổng lô • Đều đã gắn tem truy xuất QR`,
      icon: <QrCode className="h-5 w-5 text-primary" />,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header chuẩn Stitch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Tổng quan Hợp tác xã</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            {report.cooperativeName} • Theo dõi doanh thu hoàn thành, đơn hàng và tình trạng lô thu hoạch
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink">
            <Calendar className="h-4 w-4 text-slate-muted" /> {monthLabel}
          </span>
          <Link
            to="/htx/lo-hang"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" /> Tạo lô thu hoạch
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
          <motion.div
            key={k.label}
            variants={fadeUp}
            className="rounded-2xl border border-hairline bg-surface p-5 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium leading-snug text-slate-muted">{k.label}</span>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
                {k.icon}
              </div>
            </div>
            <p className="mt-3 font-mono text-2xl font-bold text-ink tabular-nums">{k.value}</p>
            <p className="mt-1.5 text-[11px] text-slate-muted">{k.sub}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Hàng 2: 8 cột Doanh thu & Sản lượng theo sản phẩm + 4 cột Việc cần làm ngay */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái: Biểu đồ ngang + Bảng sản phẩm chủ lực */}
        <div className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">Doanh thu &amp; Sản lượng theo sản phẩm</h2>
              <p className="mt-0.5 text-xs text-slate-muted">
                Thống kê từ {report.completedOrderCount} đơn hàng hoàn thành trong kỳ
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-hairline bg-canvas p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setChartMode('revenue')}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  chartMode === 'revenue' ? 'bg-surface text-ink shadow-2xs' : 'text-slate-muted hover:text-ink'
                }`}
              >
                Doanh thu
              </button>
              <button
                type="button"
                onClick={() => setChartMode('quantity')}
                className={`rounded-lg px-3 py-1.5 transition-colors ${
                  chartMode === 'quantity' ? 'bg-surface text-ink shadow-2xs' : 'text-slate-muted hover:text-ink'
                }`}
              >
                Sản lượng
              </button>
            </div>
          </div>

          {report.byProduct.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-muted">
              Chưa có đơn hàng hoàn thành nào trong kỳ. Khi khách nhận hàng và HTX xác nhận hoàn thành, biểu đồ sẽ tự động hiển thị tại đây.
            </div>
          ) : (
            <>
              {/* Horizontal progress bars */}
              <div className="mt-5 space-y-4">
                {report.byProduct.slice(0, 5).map((p, idx) => {
                  const val = chartMode === 'revenue' ? p.grossRevenue : p.totalQuantitySold;
                  const sum = chartMode === 'revenue' ? totalGross : totalQty;
                  const share = sum > 0 ? ((val / sum) * 100).toFixed(1) : '0.0';
                  const barPct = Math.max(8, Math.round((val / maxVal) * 100));
                  const barTone =
                    idx === 0 ? 'bg-primary' : idx === 1 ? 'bg-emerald-700' : 'bg-emerald-400';

                  return (
                    <div key={p.productId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-ink">{p.productName}</span>
                        <span className="shrink-0 font-mono font-bold text-ink tabular-nums">
                          {chartMode === 'revenue' ? formatVnd(p.grossRevenue) : `${p.totalQuantitySold} đơn vị`}{' '}
                          <span className="font-normal text-slate-muted">({share}%)</span>
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-mist">
                        <div
                          style={{ width: `${barPct}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${barTone}`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Summary table inside card */}
              <div className="mt-6 overflow-x-auto border-t border-hairline pt-4">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-semibold text-slate-muted">
                    <tr className="border-b border-hairline">
                      <th className="pb-2.5 pr-3">Sản phẩm chủ lực</th>
                      <th className="pb-2.5 px-3 text-right">Sản lượng đã giao</th>
                      <th className="pb-2.5 pl-3 text-right">Doanh thu hoàn thành</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {report.byProduct.slice(0, 5).map((p) => (
                      <tr key={p.productId} className="hover:bg-canvas/60">
                        <td className="py-2.5 pr-3 font-semibold text-ink">{p.productName}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-muted tabular-nums">
                          {p.totalQuantitySold.toLocaleString('vi-VN')}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono font-bold text-ink tabular-nums">
                          {formatVnd(p.grossRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {/* Cột phải: Việc cần làm ngay */}
        <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Việc cần làm ngay</h2>
              <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold text-slate-muted">
                {todoCount} mục
              </span>
            </div>

            {/* Thẻ cảnh báo chứng nhận */}
            <div className="rounded-xl border border-amber-200 bg-amber-soft/70 p-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-warn" />
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-ink">Kiểm tra hạn chứng nhận VietGAP / OCOP</p>
                  <p className="text-[11px] leading-relaxed text-slate-muted">
                    Đảm bảo hồ sơ chứng nhận nông sản luôn còn hiệu lực để duy trì tem truy xuất QR hợp lệ trên sàn.
                  </p>
                  <Link
                    to="/htx/san-pham"
                    className="inline-flex items-center gap-1 pt-0.5 text-xs font-semibold text-amber-warn hover:underline"
                  >
                    Cập nhật chứng nhận <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Thẻ đơn chờ xác nhận */}
            <div className="rounded-xl border border-hairline bg-canvas/70 p-4">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-ink">{pendingOrders.length} đơn hàng chờ xác nhận</p>
                  <p className="mt-0.5 text-[11px] text-slate-muted">
                    {pendingOrders.length > 0
                      ? 'Cần đóng gói & bàn giao vận chuyển trong ngày'
                      : 'Tất cả đơn hàng hiện tại đã được xử lý'}
                  </p>
                </div>
              </div>
              <Link
                to="/htx/don-hang"
                className="mt-3.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
              >
                {pendingOrders.length > 0
                  ? `Xác nhận ${pendingOrders.length} đơn hàng ngay`
                  : 'Xem danh sách đơn hàng'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Trạng thái đồng bộ tem QR */}
          <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3.5 text-[11px]">
            <span className="text-slate-muted">Trạng thái đồng bộ tem QR</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" /> Hoạt động bình thường
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
