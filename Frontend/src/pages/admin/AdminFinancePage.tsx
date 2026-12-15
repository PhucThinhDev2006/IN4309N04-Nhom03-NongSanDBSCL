import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Banknote, PackageCheck, Percent, Truck } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { AdminRevenueReport } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

/* UI 17 — Bảng điều khiển Doanh thu & Tài chính Toàn sàn */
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

  const kpis = report
    ? [
        { label: 'Tổng giá trị hàng hóa (GMV)', value: formatVnd(report.totalSubtotal), icon: <Banknote className="h-5 w-5 text-primary" /> },
        { label: 'Hoa hồng sàn (5%)', value: formatVnd(report.totalCommissionFee), icon: <Percent className="h-5 w-5 text-primary" /> },
        { label: 'Tổng cước vận chuyển', value: formatVnd(report.totalShippingFee), icon: <Truck className="h-5 w-5 text-primary" /> },
        { label: 'Đơn hàng hoàn thành', value: String(report.completedOrderCount), icon: <PackageCheck className="h-5 w-5 text-primary" /> },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Tài chính toàn sàn</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">Báo cáo Doanh thu &amp; Hoa hồng</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-10 rounded-xl border border-hairline bg-surface px-3 font-mono text-xs outline-none focus:border-primary"
          />
          <span className="text-xs text-slate-muted">đến</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-10 rounded-xl border border-hairline bg-surface px-3 font-mono text-xs outline-none focus:border-primary"
          />
        </div>
      </div>

      <StatusView loading={loading} error={error} />

      {!loading && report && (
        <>
          <motion.div initial="hidden" animate="visible" variants={staggerList} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((k) => (
              <motion.div key={k.label} variants={fadeUp} className="rounded-2xl border border-hairline bg-surface p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-muted">{k.label}</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft">{k.icon}</div>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-ink tabular-nums">{k.value}</p>
              </motion.div>
            ))}
          </motion.div>

          <div className="rounded-2xl border border-hairline bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline px-5 py-4">
              <h2 className="font-display text-base font-bold text-ink">Doanh thu theo Hợp tác xã &amp; Nông sản</h2>
              <span className="text-xs text-slate-muted">
                Thực nhận HTX toàn sàn:{' '}
                <strong className="font-mono text-primary">{formatVnd(report.totalCooperativeNetRevenue)}</strong>
              </span>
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
