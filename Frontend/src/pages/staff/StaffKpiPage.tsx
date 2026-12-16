import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Flag, ShieldAlert, XCircle } from 'lucide-react';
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

/* UI 14 — Bảng điều khiển Công việc Nhân viên Kiểm duyệt (đầy đặn + xem trước hàng chờ trực tiếp) */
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

  const cards = [
    {
      label: 'Sản phẩm đang chờ duyệt',
      value: kpi.pendingProductsQueue,
      sub: 'Cần kiểm tra chứng nhận còn hạn',
      tone: 'text-amber-warn bg-amber-soft',
      icon: <ClipboardCheck className="h-5 w-5" />,
    },
    {
      label: 'Phản ánh cần xác minh',
      value: kpi.openViolationsQueue,
      sub: 'Ưu tiên an toàn thực phẩm',
      tone: 'text-recall bg-recall-soft',
      icon: <ShieldAlert className="h-5 w-5" />,
    },
    {
      label: 'Sản phẩm bạn đã duyệt',
      value: kpi.approvedProducts,
      sub: `Tỷ lệ đạt chuẩn: ${approvalRate}%`,
      tone: 'text-primary bg-primary-soft',
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    {
      label: 'Từ chối / Phản ánh đã xử lý',
      value: `${kpi.rejectedProducts} / ${totalViolationsHandled}`,
      sub: 'Hồ sơ từ chối & vi phạm đã đóng',
      tone: 'text-slate-muted bg-mist',
      icon: <XCircle className="h-5 w-5" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Hiệu suất kiểm duyệt cá nhân</p>
          <h1 className="mt-0.5 font-display text-2xl font-bold text-ink">Bảng điều khiển Nhân viên Kiểm duyệt</h1>
          <p className="mt-1 text-xs text-slate-muted">
            Phân tách quyền hạn: tập trung thẩm định chất lượng nông sản &amp; xử lý phản ánh vi phạm (không hiển thị số liệu tài chính).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/nhan-vien/kiem-duyet"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            Duyệt sản phẩm ({kpi.pendingProductsQueue}) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/nhan-vien/vi-pham"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-red-200 bg-recall-soft px-4 text-xs font-semibold text-recall hover:bg-recall hover:text-white"
          >
            <Flag className="h-3.5 w-3.5" /> Phản ánh ({kpi.openViolationsQueue})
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
        {cards.map((c) => (
          <motion.div key={c.label} variants={fadeUp} className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted">{c.label}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.tone}`}>{c.icon}</div>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-ink tabular-nums">{c.value}</p>
            <p className="mt-1 text-[11px] text-slate-muted">{c.sub}</p>
          </motion.div>
        ))}
      </motion.div>

      {/* Thanh tiến độ kiểm duyệt */}
      <div className="rounded-2xl border border-hairline bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-ink">Tỷ lệ thẩm định hồ sơ cá nhân</h2>
          <span className="font-mono text-xs font-bold text-primary">
            {kpi.approvedProducts} đạt chuẩn / {totalReviewed} tổng đã duyệt ({approvalRate}%)
          </span>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-mist">
          <div
            style={{ width: `${approvalRate}%` }}
            className="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-500"
          />
        </div>
      </div>

      {/* Hàng chờ trực tiếp 2 cột: Sản phẩm chờ duyệt + Phản ánh mới nhất */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <h2 className="font-display text-base font-bold text-ink">Sản phẩm chờ duyệt gần đây</h2>
            <Link to="/nhan-vien/kiem-duyet" className="text-xs font-semibold text-primary hover:underline">
              Mở toàn bộ →
            </Link>
          </div>
          {pendingProds.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-muted">Tuyệt vời! Hiện không còn sản phẩm nào tồn đọng chờ duyệt.</p>
          ) : (
            <div className="mt-2 divide-y divide-hairline">
              {pendingProds.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="truncate font-semibold text-ink">{p.name}</span>
                  <span className="shrink-0 font-mono text-xs font-bold text-primary">
                    {formatVnd(p.unitPrice)} / {p.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between border-b border-hairline pb-3.5">
            <h2 className="font-display text-base font-bold text-ink">Phản ánh vi phạm đang mở</h2>
            <Link to="/nhan-vien/vi-pham" className="text-xs font-semibold text-recall hover:underline">
              Xử lý ngay →
            </Link>
          </div>
          {openViolations.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-muted">Không có phản ánh an toàn thực phẩm nào đang chờ xử lý.</p>
          ) : (
            <div className="mt-2 divide-y divide-hairline">
              {openViolations.slice(0, 5).map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                  <p className="line-clamp-1 font-medium text-ink">{v.reason}</p>
                  <span className="shrink-0 font-mono text-slate-muted">{formatDate(v.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
