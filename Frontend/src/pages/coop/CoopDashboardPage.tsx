import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Banknote, Boxes, CheckCircle2, PackageCheck, Wallet } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { CoopRevenueReport } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

/* UI 10 — Tổng quan Doanh thu & Vận hành Hợp tác xã */
export function CoopDashboardPage() {
  const [report, setReport] = useState<CoopRevenueReport | null>(null);
  const [batchCount, setBatchCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<CoopRevenueReport>('/api/reports/coop'),
      api.get<unknown[]>('/api/batches/me').catch(() => ({ data: [] })),
    ])
      .then(([repRes, batchRes]) => {
        setReport(repRes.data);
        setBatchCount(batchRes.data.length);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || error || !report) {
    return <StatusView loading={loading} error={error} empty={!loading && !error && !report} emptyText="Hãy cập nhật hồ sơ Hợp tác xã để bắt đầu xem báo cáo." />;
  }

  const kpis = [
    { label: 'Tổng doanh thu hoàn thành', value: formatVnd(report.grossRevenue), icon: <Banknote className="h-5 w-5 text-primary" /> },
    { label: 'Thực nhận (sau 5% phí sàn)', value: formatVnd(report.netRevenue), icon: <Wallet className="h-5 w-5 text-primary" /> },
    { label: 'Đơn hàng hoàn thành', value: String(report.completedOrderCount), icon: <PackageCheck className="h-5 w-5 text-primary" /> },
    { label: 'Tổng lô thu hoạch', value: String(batchCount), icon: <Boxes className="h-5 w-5 text-primary" /> },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Kênh Hợp tác xã</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">{report.cooperativeName}</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/htx/lo-hang" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover">
            Quản lý lô &amp; QR <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link to="/htx/don-hang" className="inline-flex h-10 items-center rounded-xl border border-hairline bg-surface px-4 text-xs font-semibold text-ink hover:bg-mist">
            Xử lý đơn hàng
          </Link>
        </div>
      </div>

      {/* 4 KPI cards */}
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

      {/* Revenue by product table */}
      <div className="rounded-2xl border border-hairline bg-surface">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
          <h2 className="font-display text-base font-bold text-ink">Doanh thu theo từng nông sản</h2>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
            <CheckCircle2 className="h-3.5 w-3.5" /> Chỉ tính đơn đã hoàn thành
          </span>
        </div>

        {report.byProduct.length === 0 ? (
          <p className="p-6 text-sm text-slate-muted">Chưa có đơn hàng hoàn thành nào trong kỳ.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Sản phẩm</th>
                  <th className="px-5 py-3 text-right font-semibold">Sản lượng bán</th>
                  <th className="px-5 py-3 text-right font-semibold">Doanh thu</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {report.byProduct.map((p) => (
                  <tr key={p.productId} className="hover:bg-canvas/60">
                    <td className="px-5 py-3.5 font-semibold text-ink">{p.productName}</td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums">{p.totalQuantitySold}</td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-primary tabular-nums">
                      {formatVnd(p.grossRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
