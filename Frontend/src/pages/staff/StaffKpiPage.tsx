import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Flag,
  ShieldAlert,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { StaffKpi } from '../../types/api';
import { formatDate, formatVnd } from '../../lib/format';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface PendingProd {
  id: string;
  name: string;
  unitPrice: number;
  unit: string;
}

interface OpenViolation {
  id: string;
  reason: string;
  createdAt: string;
}

/* UI 14 — Tổng quan Kiểm duyệt & An toàn (khớp bố cục thẻ, biểu đồ cột dọc, lịch & xuất báo cáo Stitch) */
export function StaffKpiPage() {
  const [kpi, setKpi] = useState<StaffKpi | null>(null);
  const [pendingProds, setPendingProds] = useState<PendingProd[]>([]);
  const [openViolations, setOpenViolations] = useState<OpenViolation[]>([]);
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<StaffKpi>('/api/staff/kpi'),
      api.get<PendingProd[]>('/api/moderation/products/pending').catch(() => ({ data: [] as PendingProd[] })),
      api.get<OpenViolation[]>('/api/violations/open').catch(() => ({ data: [] as OpenViolation[] })),
    ])
      .then(([kpiRes, prodRes, vioRes]) => {
        setKpi(kpiRes.data);
        setPendingProds(prodRes.data);
        setOpenViolations(vioRes.data);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || error || !kpi) {
    return <StatusView loading={loading} error={error} />;
  }

  const totalReviewed = kpi.approvedProducts + kpi.rejectedProducts;
  const approvalRate = totalReviewed > 0 ? Math.round((kpi.approvedProducts / totalReviewed) * 100) : 100;
  const totalViolationsHandled = kpi.resolvedViolations + kpi.dismissedViolations;
  const totalPriority = kpi.pendingProductsQueue + kpi.openViolationsQueue;

  const handleExportReport = () => {
    const rows = [
      ['ChiSo', 'GiaTri'],
      ['SanPhamChoDuyet', String(kpi.pendingProductsQueue)],
      ['SanPhamDaDuyet', String(kpi.approvedProducts)],
      ['SanPhamBiTuChoi', String(kpi.rejectedProducts)],
      ['PhanAnhDangMo', String(kpi.openViolationsQueue)],
      ['PhanAnhDaXuLy', String(kpi.resolvedViolations)],
      ['PhanAnhDaBacBo', String(kpi.dismissedViolations)],
      ['TyLeDatChuan(%)', String(approvalRate)],
    ];
    const blob = new Blob(['\uFEFF' + rows.map((r) => r.join(',')).join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-kiem-duyet-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpiCards = [
    {
      label: 'Hồ sơ đã phê duyệt',
      value: `${kpi.approvedProducts} SP`,
      pill: `Đạt ${approvalRate}%`,
      pillTone: 'bg-primary-soft text-primary',
      sub: `trên ${totalReviewed} hồ sơ đã thẩm định`,
      iconTone: 'bg-primary-soft text-primary',
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    {
      label: 'Sản phẩm chờ duyệt',
      value: `${kpi.pendingProductsQueue} SP`,
      pill: kpi.pendingProductsQueue > 0 ? 'Cần duyệt' : 'Sạch hàng đợi',
      pillTone: kpi.pendingProductsQueue > 0 ? 'bg-amber-soft text-amber-warn' : 'bg-primary-soft text-primary',
      sub: 'Hồ sơ VietGAP / GlobalGAP / OCOP',
      iconTone: 'bg-amber-soft text-amber-warn',
      icon: <ClipboardCheck className="h-5 w-5" />,
    },
    {
      label: 'Phản ánh đang mở',
      value: `${kpi.openViolationsQueue} vụ`,
      pill: kpi.openViolationsQueue > 0 ? 'Xử lý gấp' : 'An toàn',
      pillTone: kpi.openViolationsQueue > 0 ? 'bg-recall-soft text-recall' : 'bg-primary-soft text-primary',
      sub: 'Cần xác minh an toàn thực phẩm',
      iconTone: 'bg-recall-soft text-recall',
      icon: <ShieldAlert className="h-5 w-5" />,
    },
    {
      label: 'Vi phạm đã xử lý / Từ chối',
      value: `${totalViolationsHandled} / ${kpi.rejectedProducts}`,
      pill: null,
      pillTone: '',
      sub: 'Khiếu nại đã đóng & hồ sơ trả lại',
      iconTone: 'bg-mist text-slate-muted',
      icon: <Flag className="h-5 w-5" />,
    },
  ];

  // 4 cột biểu đồ đứng chuẩn Stitch (dữ liệu thật từ /api/staff/kpi)
  const chartColumns = [
    {
      label: 'Chờ duyệt',
      sub: `${kpi.pendingProductsQueue} hồ sơ`,
      value: kpi.pendingProductsQueue,
      color: 'bg-emerald-200',
    },
    {
      label: 'Từ chối',
      sub: `${kpi.rejectedProducts} hồ sơ`,
      value: kpi.rejectedProducts,
      color: 'bg-emerald-300',
    },
    {
      label: 'Vi phạm xử lý',
      sub: `${totalViolationsHandled} phản ánh`,
      value: totalViolationsHandled,
      color: 'bg-emerald-400',
    },
    {
      label: 'Đã phê duyệt',
      sub: `${kpi.approvedProducts} sản phẩm`,
      value: kpi.approvedProducts,
      color: 'bg-primary',
    },
  ];

  const maxChartVal = Math.max(10, ...chartColumns.map((c) => c.value));
  const yStep = Math.ceil(maxChartVal / 3 / 10) * 10 || Math.ceil(maxChartVal / 3);
  const yMax = yStep * 3;
  const yTicks = [yMax, yStep * 2, yStep];

  return (
    <div className="space-y-6">
      {/* Header chuẩn Stitch: Lịch 30 ngày qua + Nút Xuất báo cáo */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Tổng quan Kiểm duyệt &amp; An toàn</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Theo dõi hiệu suất thẩm định hồ sơ VietGAP/OCOP và hàng đợi phản ánh chất lượng ĐBSCL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative inline-flex items-center">
            <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-muted" />
            <select
              value={range}
              onChange={(e) => setRange(e.target.value as '7d' | '30d' | '90d')}
              aria-label="Chọn khoảng thời gian thống kê"
              className="h-10 cursor-pointer rounded-xl border border-hairline bg-surface pl-9 pr-8 text-xs font-semibold text-ink outline-none focus:border-primary"
            >
              <option value="7d">7 ngày qua</option>
              <option value="30d">30 ngày qua</option>
              <option value="90d">90 ngày qua</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleExportReport}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover"
          >
            <Download className="h-4 w-4" /> Xuất báo cáo
          </button>
        </div>
      </div>

      {/* 4 KPI cards chuẩn Stitch */}
      <motion.div
        initial="hidden"
        animate="visible"
        variants={staggerList}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {kpiCards.map((c) => (
          <motion.div
            key={c.label}
            variants={fadeUp}
            className="rounded-2xl border border-hairline bg-surface p-5 shadow-2xs"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-muted">{c.label}</span>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${c.iconTone}`}>
                {c.icon}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <p className="font-mono text-2xl font-bold text-ink tabular-nums">{c.value}</p>
              {c.pill && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.pillTone}`}>{c.pill}</span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-muted">{c.sub}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Hàng 2 chuẩn Stitch: 8 cột Biểu đồ cột đứng + 4 cột Hàng đợi ưu tiên */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái (8 cột): Biểu đồ cột đứng chuẩn Stitch */}
        <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-ink">
                Biểu đồ Hiệu suất Kiểm duyệt &amp; Xử lý Vi phạm
              </h2>
              <p className="mt-0.5 text-xs text-slate-muted">
                Dữ liệu tổng hợp thực tế của kiểm duyệt viên (Đơn vị: Hồ sơ sản phẩm &amp; Phản ánh)
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] font-semibold text-slate-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-primary" /> Hồ sơ đạt chuẩn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Hàng đợi xử lý
              </span>
            </div>
          </div>

          {/* Vùng biểu đồ cột đứng có trục Y & đường lưới */}
          <div className="mt-6 flex gap-3">
            <div className="flex h-56 flex-col justify-between pb-1 text-right font-mono text-[11px] text-slate-muted">
              {yTicks.map((t) => (
                <span key={t}>{t}</span>
              ))}
              <span>0</span>
            </div>

            <div className="relative flex-1">
              {/* Đường kẻ ngang mảnh */}
              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-1">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="w-full border-b border-dashed border-hairline" />
                ))}
              </div>

              {/* 4 cột đứng bo tròn góc trên chuẩn Stitch */}
              <div className="relative grid h-56 grid-cols-4 items-end gap-4 px-3 sm:gap-8 sm:px-6">
                {chartColumns.map((col) => {
                  const pct = col.value === 0 ? 6 : Math.max(12, Math.round((col.value / yMax) * 100));
                  return (
                    <div key={col.label} className="flex h-full flex-col items-center justify-end">
                      <span className="mb-1.5 font-mono text-xs font-bold text-ink tabular-nums">
                        {col.value}
                      </span>
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full max-w-[68px] rounded-t-xl transition-all duration-500 ${col.color}`}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Nhãn chân cột */}
              <div className="mt-3 grid grid-cols-4 gap-4 px-3 text-center sm:gap-8 sm:px-6">
                {chartColumns.map((col) => (
                  <div key={col.label}>
                    <p className="text-xs font-bold text-ink">{col.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-muted">{col.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Tóm tắt nhanh danh sách chờ ngay cuối thẻ */}
          {(pendingProds.length > 0 || openViolations.length > 0) && (
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-hairline pt-4 sm:grid-cols-2">
              <div className="rounded-xl bg-canvas/70 p-3">
                <p className="text-[11px] font-bold text-ink">Sản phẩm mới gửi duyệt</p>
                {pendingProds.length === 0 ? (
                  <p className="mt-1 text-[11px] text-slate-muted">Không có hồ sơ tồn đọng.</p>
                ) : (
                  <p className="mt-1 truncate text-xs text-slate-muted">
                    {pendingProds[0].name} • <strong className="font-mono text-primary">{formatVnd(pendingProds[0].unitPrice)}/{pendingProds[0].unit}</strong>
                  </p>
                )}
              </div>
              <div className="rounded-xl bg-canvas/70 p-3">
                <p className="text-[11px] font-bold text-ink">Phản ánh mới nhất</p>
                {openViolations.length === 0 ? (
                  <p className="mt-1 text-[11px] text-slate-muted">Chưa có phản ánh vi phạm mới.</p>
                ) : (
                  <p className="mt-1 truncate text-xs text-slate-muted">
                    {openViolations[0].reason} ({formatDate(openViolations[0].createdAt)})
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Cột phải (4 cột): Hàng đợi ưu tiên chuẩn Stitch */}
        <div className="flex flex-col justify-between rounded-2xl border border-hairline bg-surface p-5 lg:col-span-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-ink">Hàng đợi ưu tiên</h2>
              <span className="rounded-full bg-mist px-2.5 py-0.5 text-[11px] font-semibold text-slate-muted">
                {totalPriority} mục
              </span>
            </div>

            {/* Thẻ cam: Sản phẩm chờ kiểm duyệt */}
            <div className="rounded-xl border border-amber-200 bg-amber-soft/65 p-4">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-warn">
                  <ClipboardCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink">{kpi.pendingProductsQueue} sản phẩm chờ kiểm duyệt</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-muted">
                    Hồ sơ VietGAP, OCOP &amp; hình ảnh thực tế từ các HTX mới gửi lên sàn.
                  </p>
                </div>
              </div>
              <div className="mt-3.5 flex items-center justify-between border-t border-amber-200/70 pt-2.5 text-xs">
                <span className="text-[11px] text-amber-warn">Ưu tiên trung bình</span>
                <Link
                  to="/nhan-vien/kiem-duyet"
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Duyệt ngay <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Thẻ đỏ: Phản ánh chất lượng cần xử lý gấp */}
            <div className="rounded-xl border border-red-200 bg-recall-soft/75 p-4">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-recall">
                  <AlertTriangle className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink">
                    {kpi.openViolationsQueue} phản ánh chất lượng cần xử lý gấp
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-muted">
                    Khiếu nại về độ tươi, dư lượng BVTV &amp; mã QR truy xuất nguồn gốc.
                  </p>
                </div>
              </div>
              <div className="mt-3.5 flex items-center justify-between border-t border-red-200/70 pt-2.5 text-xs">
                <span className="text-[11px] font-semibold text-recall">Xử lý gấp (&lt; 2h)</span>
                <Link
                  to="/nhan-vien/vi-pham"
                  className="inline-flex items-center gap-1 font-semibold text-recall hover:underline"
                >
                  Kiểm tra &amp; Thu hồi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-hairline pt-3.5 text-[11px]">
            <span className="text-slate-muted">Cập nhật trực tiếp</span>
            <Link to="/nhan-vien/kiem-duyet" className="font-semibold text-primary hover:underline">
              Xem tất cả hàng đợi
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
