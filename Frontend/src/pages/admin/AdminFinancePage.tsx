import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Banknote, BarChart3, Eye, PackageCheck, Percent, Truck, Users } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { AdminRevenueReport } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

/* UI 17 — Bảng điều khiển Doanh thu & Tài chính Toàn sàn (đầy đặn biểu đồ & cơ cấu dòng tiền) */
export function AdminFinancePage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [report, setReport] = useState<AdminRevenueReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .get<AdminRevenueReport>('/api/reports/admin', {
        params: {
          fromUtc: fromDate ? new Date(fromDate).toISOString() : undefined,
          toUtc: toDate ? new Date(`${toDate}T23:59:59Z`).toISOString() : undefined,
        },
      })
      .then((res) => setReport(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromDate, toDate]);

  // Gom tổng doanh thu theo từng Hợp tác xã để vẽ biểu đồ cột ngang
  const coopTotals = report
    ? Object.values(
        report.byCooperativeAndProduct.reduce<Record<string, { name: string; revenue: number; qty: number }>>(
          (acc, row) => {
            const cur = acc[row.cooperativeId] ?? { name: row.cooperativeName, revenue: 0, qty: 0 };
            cur.revenue += row.grossRevenue;
            cur.qty += row.totalQuantitySold;
            acc[row.cooperativeId] = cur;
            return acc;
          },
          {}
        )
      ).sort((a, b) => b.revenue - a.revenue)
    : [];

  const maxCoopRev = Math.max(1, ...coopTotals.map((c) => c.revenue));

  const kpis = report
    ? [
        {
          label: 'Tổng giá trị giao dịch (GMV)',
          value: formatVnd(report.totalSubtotal),
          sub: 'Tổng doanh thu đơn hoàn thành',
          icon: <Banknote className="h-5 w-5 text-primary" />,
        },
        {
          label: 'Hoa hồng sàn (5%)',
          value: formatVnd(report.totalCommissionFee),
          sub: 'Doanh thu vận hành sàn ĐBSCL',
          icon: <Percent className="h-5 w-5 text-primary" />,
        },
        {
          label: 'Tổng cước vận chuyển',
          value: formatVnd(report.totalShippingFee),
          sub: 'Nội vùng ĐBSCL & ngoại tỉnh',
          icon: <Truck className="h-5 w-5 text-primary" />,
        },
        {
          label: 'Đơn hàng hoàn thành',
          value: String(report.completedOrderCount),
          sub: `Thực nhận HTX: ${formatVnd(report.totalCooperativeNetRevenue)}`,
          icon: <PackageCheck className="h-5 w-5 text-primary" />,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Tài chính toàn sàn</p>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-ink">Báo cáo Doanh thu &amp; Hoa hồng</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-10 rounded-xl border border-hairline bg-canvas px-3 font-mono text-xs outline-none focus:border-primary"
          />
          <span className="text-xs text-slate-muted">đến</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-10 rounded-xl border border-hairline bg-canvas px-3 font-mono text-xs outline-none focus:border-primary"
          />
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
              className="h-10 rounded-xl border border-hairline px-3 text-xs font-semibold text-slate-muted hover:text-primary"
            >
              Tất cả
            </button>
          )}
        </div>
      </div>

      <StatusView loading={loading} error={error} />

      {!loading && report && (
        <>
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

          {/* Biểu đồ Top HTX (7 cột) + Cơ cấu dòng tiền & Lối tắt (5 cột) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-hairline pb-3.5">
                <h2 className="inline-flex items-center gap-2 font-display text-base font-bold text-ink">
                  <BarChart3 className="h-4 w-4 text-primary" /> Xếp hạng doanh thu theo Hợp tác xã
                </h2>
                <span className="text-xs text-slate-muted">{coopTotals.length} HTX phát sinh doanh thu</span>
              </div>
              {coopTotals.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-muted">
                  Chưa có đơn hàng hoàn thành trong kỳ để vẽ biểu đồ doanh thu.
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {coopTotals.slice(0, 6).map((c) => {
                    const pct = Math.max(8, Math.round((c.revenue / maxCoopRev) * 100));
                    return (
                      <div key={c.name} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-ink">{c.name}</span>
                          <span className="font-mono font-bold text-primary tabular-nums">
                            {formatVnd(c.revenue)} ({c.qty} SP)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-mist">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-hairline bg-surface p-5">
                <h2 className="font-display text-base font-bold text-ink">Cơ cấu phân bổ dòng tiền</h2>
                <p className="mt-1 text-xs text-slate-muted">Chính sách chuẩn 95% về Hợp tác xã • 5% hoa hồng sàn</p>
                <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-mist">
                  <div className="w-[95%] bg-primary" />
                  <div className="w-[5%] bg-amber-500" />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-canvas p-3">
                    <p className="text-slate-muted">Thực nhận HTX (95%)</p>
                    <p className="mt-1 font-mono font-bold text-primary">{formatVnd(report.totalCooperativeNetRevenue)}</p>
                  </div>
                  <div className="rounded-xl bg-canvas p-3">
                    <p className="text-slate-muted">Hoa hồng sàn (5%)</p>
                    <p className="mt-1 font-mono font-bold text-amber-warn">{formatVnd(report.totalCommissionFee)}</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  to="/admin/tai-khoan"
                  className="flex items-center gap-2.5 rounded-2xl border border-hairline bg-surface p-4 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
                >
                  <Users className="h-4 w-4 text-primary" /> Quản lý tài khoản
                </Link>
                <Link
                  to="/admin/don-hang"
                  className="flex items-center gap-2.5 rounded-2xl border border-hairline bg-surface p-4 text-xs font-semibold text-ink transition hover:border-primary/40 hover:text-primary"
                >
                  <Eye className="h-4 w-4 text-primary" /> Giám sát đơn hàng
                </Link>
              </div>
            </div>
          </div>

          {/* Bảng chi tiết theo HTX & Nông sản */}
          <div className="rounded-2xl border border-hairline bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-4">
              <h2 className="font-display text-base font-bold text-ink">Chi tiết doanh thu theo HTX &amp; Nông sản</h2>
              <span className="text-xs text-slate-muted">Chỉ tính các đơn hàng đã Hoàn thành</span>
            </div>

            {report.byCooperativeAndProduct.length === 0 ? (
              <p className="p-6 text-sm text-slate-muted">Chưa có đơn hàng hoàn thành trong khoảng thời gian này.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Hợp tác xã</th>
                      <th className="px-5 py-3 font-semibold">Nông sản</th>
                      <th className="px-5 py-3 text-right font-semibold">Sản lượng</th>
                      <th className="px-5 py-3 text-right font-semibold">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {report.byCooperativeAndProduct.map((row) => (
                      <tr key={`${row.cooperativeId}-${row.productId}`} className="hover:bg-canvas/60">
                        <td className="px-5 py-3.5 font-medium text-ink">{row.cooperativeName}</td>
                        <td className="px-5 py-3.5 text-slate-muted">{row.productName}</td>
                        <td className="px-5 py-3.5 text-right font-mono tabular-nums">{row.totalQuantitySold}</td>
                        <td className="px-5 py-3.5 text-right font-mono font-bold text-primary tabular-nums">
                          {formatVnd(row.grossRevenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
