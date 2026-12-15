import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, ClipboardCheck, Flag, ShieldAlert, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { StaffKpi } from '../../types/api';
import { fadeUp, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

/* UI 14 — Bảng điều khiển Công việc Nhân viên Kiểm duyệt (tách biệt hoàn toàn tài chính) */
export function StaffKpiPage() {
  const [kpi, setKpi] = useState<StaffKpi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<StaffKpi>('/api/staff/kpi')
      .then((res) => setKpi(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading || error || !kpi) {
    return <StatusView loading={loading} error={error} />;
  }

  const cards = [
    { label: 'Sản phẩm đang chờ duyệt', value: kpi.pendingProductsQueue, tone: 'text-amber-warn bg-amber-soft', icon: <ClipboardCheck className="h-5 w-5" /> },
    { label: 'Phản ánh cần xử lý', value: kpi.openViolationsQueue, tone: 'text-recall bg-recall-soft', icon: <ShieldAlert className="h-5 w-5" /> },
    { label: 'Sản phẩm bạn đã duyệt', value: kpi.approvedProducts, tone: 'text-primary bg-primary-soft', icon: <CheckCircle2 className="h-5 w-5" /> },
    { label: 'Sản phẩm bạn từ chối', value: kpi.rejectedProducts, tone: 'text-slate-muted bg-mist', icon: <XCircle className="h-5 w-5" /> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Hiệu suất kiểm duyệt cá nhân</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink">Bảng điều khiển Nhân viên Kiểm duyệt</h1>
        <p className="mt-1 text-sm text-slate-muted">
          Theo dõi hàng chờ chứng nhận nông sản và các phản ánh an toàn thực phẩm cần xác minh.
        </p>
      </div>

      <motion.div initial="hidden" animate="visible" variants={staggerList} className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <motion.div key={c.label} variants={fadeUp} className="rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-muted">{c.label}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.tone}`}>{c.icon}</div>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-ink tabular-nums">{c.value}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-hairline bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Hàng chờ kiểm duyệt sản phẩm</h2>
            <span className="rounded-full bg-amber-soft px-3 py-1 font-mono text-xs font-bold text-amber-warn">
              {kpi.pendingProductsQueue} chờ duyệt
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-muted">
            Đối chiếu giấy chứng nhận VietGAP, GlobalGAP, OCOP, Hữu cơ trước khi cho phép hiển thị trên sàn.
          </p>
          <Link
            to="/nhan-vien/kiem-duyet"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            Mở hàng chờ kiểm duyệt <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-hairline bg-surface p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-ink">Phản ánh vi phạm &amp; Thu hồi</h2>
            <span className="rounded-full bg-recall-soft px-3 py-1 font-mono text-xs font-bold text-recall">
              {kpi.openViolationsQueue} đang mở
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-muted">
            Đã xử lý: <span className="font-mono font-semibold text-ink">{kpi.resolvedViolations}</span> • Đã bác bỏ:{' '}
            <span className="font-mono font-semibold text-ink">{kpi.dismissedViolations}</span>.
          </p>
          <Link
            to="/nhan-vien/vi-pham"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-recall-soft px-4 py-2.5 text-xs font-semibold text-recall hover:bg-recall hover:text-white"
          >
            <Flag className="h-3.5 w-3.5" /> Xử lý phản ánh ngay
          </Link>
        </div>
      </div>
    </div>
  );
}
