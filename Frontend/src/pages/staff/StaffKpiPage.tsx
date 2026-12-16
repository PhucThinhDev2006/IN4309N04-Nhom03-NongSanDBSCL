import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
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

/* UI 14 — Tổng quan Kiểm duyệt & An toàn (chuẩn bố cục Stitch, tách biệt tài chính theo RBAC) */
export function StaffKpiPage() {
  const [kpi, setKpi] = useState<StaffKpi | null>(null);
  const [pendingProds, setPendingProds] = useState<PendingProd[]>([]);
  const [openViolations, setOpenViolations] = useState<OpenViolation[]>([]);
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

  const kpiCards = [
    {
      label: 'Sản phẩm chờ duyệt',
      value: `${kpi.pendingProductsQueue} sản phẩm`,
      badge: kpi.pendingProductsQueue > 0 ? 'Cần duyệt' : 'Sạch hàng đợi',
      badgeTone: kpi.pendingProductsQueue > 0 ? 'bg-amber-soft text-amber-warn' : 'bg-primary-soft text-primary',
      sub: 'Hồ sơ VietGAP / GlobalGAP / OCOP',
      iconTone: 'bg-amber-soft text-amber-warn',
      icon: <ClipboardCheck className="h-5 w-5" />,
    },
    {
      label: 'Phản ánh đang mở',
      value: `${kpi.openViolationsQueue} phản ánh`,
      badge: kpi.openViolationsQueue > 0 ? 'Xử lý gấp' : 'An toàn',
      badgeTone: kpi.openViolationsQueue > 0 ? 'bg-recall-soft text-recall' : 'bg-primary-soft text-primary',
      sub: 'Ưu tiên an toàn thực phẩm & QR',
      iconTone: 'bg-recall-soft text-recall',
      icon: <ShieldAlert className="h-5 w-5" />,
    },
    {
      label: 'Hồ sơ đã phê duyệt',
      value: `${kpi.approvedProducts} sản phẩm`,
      badge: `Đạt ${approvalRate}%`,
      badgeTone: 'bg-primary-soft text-primary',
      sub: `Trên tổng ${totalReviewed} hồ sơ đã thẩm định`,
      iconTone: 'bg-primary-soft text-primary',
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    {
      label: 'Từ chối & Vi phạm đã đóng',
      value: `${kpi.rejectedProducts} / ${totalViolationsHandled}`,
      badge: null,
      badgeTone: '',
      sub: 'Hồ sơ trả lại & khiếu nại hoàn tất',
      iconTone: 'bg-mist text-slate-muted',
      icon: <Flag className="h-5 w-5" />,
    },
  ];

  const statsBars = [
    { label: 'Sản phẩm đã phê duyệt', val: kpi.approvedProducts, tone: 'bg-primary' },
    { label: 'Sản phẩm từ chối (chờ bổ sung)', val: kpi.rejectedProducts, tone: 'bg-amber-500' },
    { label: 'Phản ánh đã xác minh / thu hồi', val: kpi.resolvedViolations, tone: 'bg-recall' },
    { label: 'Phản ánh đã bác bỏ', val: kpi.dismissedViolations, tone: 'bg-slate-400' },
  ];
  const maxBar = Math.max(1, ...statsBars.map((b) => b.val));

  return (
    <div className="space-y-6">
      {/* Header chuẩn Stitch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Tổng quan Kiểm duyệt &amp; An toàn</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Theo dõi hiệu suất thẩm định hồ sơ nông sản đạt chuẩn và hàng đợi phản ánh chất lượng ĐBSCL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-10 items-center gap-2 rounded-xl border border-hairline bg-surface px-3.5 text-xs font-semibold text-ink">
            <Calendar className="h-4 w-4 text-slate-muted" /> Kỳ hiện tại
          </span>
          <Link
            to="/nhan-vien/kiem-duyet"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover"
          >
            Vào hàng đợi duyệt <ArrowRight className="h-4 w-4" />
          </Link>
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
              {c.badge && (
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${c.badgeTone}`}>{c.badge}</span>
              )}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-muted">{c.sub}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Hàng 2: 8 cột Thống kê & Hàng chờ trực tiếp + 4 cột Hàng đợi ưu tiên */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái 8 cột */}
        <div className="space-y-6 lg:col-span-8">
          {/* Biểu đồ thanh phân bổ kết quả kiểm duyệt */}
          <div className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-ink">Phân bổ kết quả thẩm định cá nhân</h2>
                <p className="mt-0.5 text-xs text-slate-muted">
                  Tỷ lệ đạt chuẩn VietGAP/OCOP: <strong className="text-primary">{approvalRate}%</strong>
                </p>
              </div>
              <span className="rounded-full bg-primary-soft px-3 py-1 font-mono text-xs font-bold text-primary">
                {totalReviewed + totalViolationsHandled} lượt xử lý
              </span>
            </div>

            <div className="mt-5 space-y-3.5">
              {statsBars.map((b) => {
                const widthPct = b.val === 0 ? 4 : Math.max(10, Math.round((b.val / maxBar) * 100));
                return (
                  <div key={b.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{b.label}</span>
                      <span className="font-mono font-bold text-ink tabular-nums">{b.val}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-mist">
                      <div
                        style={{ width: `${widthPct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${b.tone}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Xem nhanh sản phẩm chờ duyệt + phản ánh mới nhất */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <h3 className="font-display text-sm font-bold text-ink">Chờ duyệt gần đây</h3>
                <Link to="/nhan-vien/kiem-duyet" className="text-xs font-semibold text-primary hover:underline">
                  Xem tất cả →
                </Link>
              </div>
              {pendingProds.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-muted">Không có hồ sơ tồn đọng.</p>
              ) : (
                <div className="mt-2 divide-y divide-hairline">
                  {pendingProds.slice(0, 4).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <span className="truncate font-semibold text-ink">{p.name}</span>
                      <span className="shrink-0 font-mono font-bold text-primary">
                        {formatVnd(p.unitPrice)}/{p.unit}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-hairline bg-surface p-5">
              <div className="flex items-center justify-between border-b border-hairline pb-3">
                <h3 className="font-display text-sm font-bold text-ink">Phản ánh mới mở</h3>
                <Link to="/nhan-vien/vi-pham" className="text-xs font-semibold text-recall hover:underline">
                  Xử lý ngay →
                </Link>
              </div>
              {openViolations.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-muted">Không có phản ánh chất lượng nào.</p>
              ) : (
                <div className="mt-2 divide-y divide-hairline">
                  {openViolations.slice(0, 4).map((v) => (
                    <div key={v.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                      <p className="line-clamp-1 font-medium text-ink">{v.reason}</p>
                      <span className="shrink-0 font-mono text-[11px] text-slate-muted">{formatDate(v.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cột phải 4 cột: Hàng đợi ưu tiên chuẩn Stitch */}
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
                    Hồ sơ VietGAP, GlobalGAP, OCOP &amp; thông tin nông sản từ các HTX mới gửi lên sàn.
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
                    Khiếu nại về độ tươi, dư lượng BVTV &amp; mã QR truy xuất nguồn gốc từ người mua.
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
              Mở tất cả hàng đợi
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
