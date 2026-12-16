import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Banknote,
  Calendar,
  Download,
  Eye,
  PackageCheck,
  Percent,
  Search,
  Truck,
  Users,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { AdminRevenueReport } from '../../types/api';
import { formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

/* UI 17 — Tổng quan Quản trị Sàn & Tài chính (chuẩn bố cục Stitch: biểu đồ cột đứng, xuất báo cáo) */
export function AdminFinancePage() {
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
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

  const coopTotals = useMemo(() => {
    if (!report) return [];
    return Object.values(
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
    ).sort((a, b) => b.revenue - a.revenue);
  }, [report]);

  const filteredRows = useMemo(() => {
    if (!report) return [];
    const q = search.trim().toLowerCase();
    if (!q) return report.byCooperativeAndProduct;
    return report.byCooperativeAndProduct.filter(
      (r) =>
        r.cooperativeName.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q)
    );
  }, [report, search]);

  const handleExportCsv = () => {
    if (!report) return;
    const rows = [
      ['HopTacXa', 'NongSan', 'SanLuong', 'DoanhThuVND'],
      ...report.byCooperativeAndProduct.map((r) => [
        `"${r.cooperativeName.replace(/"/g, '""')}"`,
        `"${r.productName.replace(/"/g, '""')}"`,
        String(r.totalQuantitySold),
        String(r.grossRevenue),
      ]),
    ];
    const blob = new Blob(['\uFEFF' + rows.map((r) => r.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bao-cao-tai-chinh-nong-san-dbscl.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = report
    ? [
        {
          label: 'Tổng GMV Sàn',
          value: formatVnd(report.totalSubtotal),
          sub: 'Tổng giá trị đơn hàng hoàn thành',
          icon: <Banknote className="h-5 w-5 text-primary" />,
        },
        {
          label: 'Hoa hồng sàn (5%)',
          value: formatVnd(report.totalCommissionFee),
          sub: 'Đã khấu trừ tự động từ đơn COD',
          icon: <Percent className="h-5 w-5 text-primary" />,
        },
        {
          label: 'Thực nhận HTX (95%)',
          value: formatVnd(report.totalCooperativeNetRevenue),
          sub: `${coopTotals.length} Hợp tác xã phát sinh doanh thu`,
          icon: <Truck className="h-5 w-5 text-primary" />,
        },
        {
          label: 'Đơn hàng hoàn thành',
          value: `${report.completedOrderCount} đơn`,
          sub: `Tổng phí giao hàng: ${formatVnd(report.totalShippingFee)}`,
          icon: <PackageCheck className="h-5 w-5 text-primary" />,
        },
      ]
    : [];

  // 4 cột đứng chuẩn Stitch (hợp nhất cơ cấu tài chính thực tế từ /api/reports/admin)
  const chartColumns = report
    ? [
        { label: 'Phí giao hàng', value: report.totalShippingFee, color: 'bg-emerald-200' },
        { label: 'Hoa hồng 5%', value: report.totalCommissionFee, color: 'bg-emerald-300' },
        { label: 'Thực nhận HTX', value: report.totalCooperativeNetRevenue, color: 'bg-emerald-400' },
        { label: 'Tổng GMV Sàn', value: report.totalSubtotal, color: 'bg-primary' },
      ]
    : [];

  const maxChartVal = Math.max(100_000, ...chartColumns.map((c) => c.value));
  const yStep = Math.ceil(maxChartVal / 3 / 100_000) * 100_000;
  const yMax = yStep * 3;
  const formatCompact = (v: number) =>
    v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}tr` : `${Math.round(v / 1000)}k`;

  return (
    <div className="space-y-6">
      {/* Header chuẩn Stitch: Lọc ngày + Xuất báo cáo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Tổng quan Quản trị Sàn</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Theo dõi hiệu suất giao dịch, hoa hồng 5% và doanh thu đối soát các Hợp tác xã ĐBSCL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-surface px-2.5 py-1.5">
            <Calendar className="h-4 w-4 text-slate-muted" />
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-label="Từ ngày"
              className="bg-transparent font-mono text-xs text-ink outline-none"
            />
            <span className="text-xs text-slate-muted">–</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-label="Đến ngày"
              className="bg-transparent font-mono text-xs text-ink outline-none"
            />
            {(fromDate || toDate) && (
              <button
                type="button"
                onClick={() => {
                  setFromDate('');
                  setToDate('');
                }}
                className="ml-1 rounded-md bg-mist px-2 py-0.5 text-[11px] font-semibold text-ink hover:text-primary"
              >
                Xóa
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={!report}
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover disabled:opacity-40"
          >
            <Download className="h-4 w-4" /> Xuất báo cáo
          </button>
        </div>
      </div>

      <StatusView loading={loading} error={error} />

      {!loading && report && (
        <>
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
                  <span className="text-xs font-medium text-slate-muted">{k.label}</span>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
                    {k.icon}
                  </div>
                </div>
                <p className="mt-3 font-mono text-2xl font-bold text-ink tabular-nums">{k.value}</p>
                <p className="mt-1.5 text-[11px] text-slate-muted">{k.sub}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Hàng 2 chuẩn Stitch: 8 cột Biểu đồ cột đứng + 4 cột Phân bổ & Điều hướng nhanh */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Biểu đồ cột đứng */}
            <div className="rounded-2xl border border-hairline bg-surface p-5 lg:col-span-8">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-ink">
                    Biểu đồ Cơ cấu GMV &amp; Dòng tiền Toàn sàn
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-muted">
                    Tổng hợp từ {report.completedOrderCount} đơn hàng đã hoàn thành (Đơn vị: VNĐ)
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-primary" /> GMV Sàn
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-emerald-400" /> Thực nhận HTX
                  </span>
                </div>
              </div>

              <div className="mt-6 flex gap-3">
                <div className="flex h-56 flex-col justify-between pb-1 text-right font-mono text-[11px] text-slate-muted">
                  <span>{formatCompact(yMax)}</span>
                  <span>{formatCompact(yStep * 2)}</span>
                  <span>{formatCompact(yStep)}</span>
                  <span>0</span>
                </div>

                <div className="relative flex-1">
                  <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="w-full border-b border-dashed border-hairline" />
                    ))}
                  </div>

                  <div className="relative grid h-56 grid-cols-4 items-end gap-4 px-2 sm:gap-8 sm:px-6">
                    {chartColumns.map((col) => {
                      const pct = col.value === 0 ? 6 : Math.max(12, Math.round((col.value / yMax) * 100));
                      return (
                        <div key={col.label} className="flex h-full flex-col items-center justify-end">
                          <span className="mb-1.5 font-mono text-[11px] font-bold text-ink tabular-nums">
                            {formatCompact(col.value)}
                          </span>
                          <div
                            style={{ height: `${pct}%` }}
                            className={`w-full max-w-[68px] rounded-t-xl transition-all duration-500 ${col.color}`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 grid grid-cols-4 gap-4 px-2 text-center sm:gap-8 sm:px-6">
                    {chartColumns.map((col) => (
                      <div key={col.label}>
                        <p className="text-xs font-bold text-ink">{col.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-slate-muted">{formatVnd(col.value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Cột phải 4 cột: Cơ cấu 95/5 + Lối tắt quản trị */}
            <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink">Đối soát &amp; Phân quyền</h2>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    95% / 5%
                  </span>
                </div>

                <div className="rounded-xl border border-hairline bg-canvas/70 p-4">
                  <p className="text-xs font-bold text-ink">Tỷ lệ chia sẻ doanh thu sàn</p>
                  <p className="mt-0.5 text-[11px] text-slate-muted">
                    95% doanh thu thuộc về Hợp tác xã • 5% phí vận hành sàn ĐBSCL
                  </p>
                  <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-mist">
                    <div className="w-[95%] bg-primary" />
                    <div className="w-[5%] bg-amber-500" />
                  </div>
                </div>

                <Link
                  to="/admin/tai-khoan"
                  className="flex items-center justify-between rounded-xl border border-hairline bg-surface p-4 transition hover:border-primary/40 hover:bg-primary-soft/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-ink">Người dùng &amp; HTX</p>
                      <p className="text-[11px] text-slate-muted">Cấp tài khoản Nhân viên, khóa/mở</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-primary" />
                </Link>

                <Link
                  to="/admin/don-hang"
                  className="flex items-center justify-between rounded-xl border border-hairline bg-surface p-4 transition hover:border-primary/40 hover:bg-primary-soft/30"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-soft text-amber-warn">
                      <Eye className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-ink">Giám sát Đơn hàng</p>
                      <p className="text-[11px] text-slate-muted">Đối soát toàn sàn (chỉ xem)</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-primary" />
                </Link>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3.5 text-[11px]">
                <span className="text-slate-muted">Đối soát tự động COD</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-primary">
                  <span className="h-2 w-2 rounded-full bg-primary" /> Đang hoạt động
                </span>
              </div>
            </div>
          </div>

          {/* Bảng chi tiết theo HTX & Nông sản */}
          <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-5 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Chi tiết doanh thu theo HTX &amp; Nông sản</h2>
                <p className="text-xs text-slate-muted">Chỉ tính các đơn hàng đã giao thành công</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-muted" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên HTX, nông sản..."
                  className="h-9 w-full rounded-xl border border-hairline bg-canvas pl-8 pr-3 text-xs text-ink outline-none focus:border-primary focus:bg-surface"
                />
              </div>
            </div>

            {filteredRows.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-muted">
                Chưa có đơn hàng hoàn thành nào trong khoảng thời gian này.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-hairline bg-mist/40 text-xs text-slate-muted">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Hợp tác xã</th>
                      <th className="px-5 py-3 font-semibold">Nông sản</th>
                      <th className="px-5 py-3 text-right font-semibold">Sản lượng đã giao</th>
                      <th className="px-5 py-3 text-right font-semibold">Doanh thu hoàn thành</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {filteredRows.map((row) => (
                      <tr key={`${row.cooperativeId}-${row.productId}`} className="hover:bg-canvas/60">
                        <td className="px-5 py-3.5 text-xs font-semibold text-ink">{row.cooperativeName}</td>
                        <td className="px-5 py-3.5 text-xs text-slate-muted">{row.productName}</td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">
                          {row.totalQuantitySold.toLocaleString('vi-VN')}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs font-bold text-primary tabular-nums">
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
