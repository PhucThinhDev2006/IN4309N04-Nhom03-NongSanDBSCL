import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { formatDate } from '../../lib/format';
import { motionTokens } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface OpenViolation {
  id: string;
  cooperativeId: string;
  batchId?: string;
  reason: string;
  createdAt: string;
}

/* UI 16 — Xử lý Phản ánh & Thu hồi Khẩn cấp Lô hàng */
export function StaffViolationsPage() {
  const [reports, setReports] = useState<OpenViolation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [active, setActive] = useState<OpenViolation | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const [recallBatch, setRecallBatch] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .get<OpenViolation[]>('/api/violations/open')
      .then((res) => setReports(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    setError(null);
    try {
      await api.post(`/api/violations/${active.id}/resolve`, {
        resolutionNote: resolutionNote.trim(),
        dismissed,
        recallBatch: !dismissed && recallBatch,
      });
      setNotice(
        !dismissed && recallBatch
          ? 'Đã xử lý phản ánh và kích hoạt lệnh THU HỒI KHẨN CẤP lô hàng trên toàn hệ thống!'
          : 'Đã cập nhật kết luận xử lý phản ánh.'
      );
      setActive(null);
      setResolutionNote('');
      setDismissed(false);
      setRecallBatch(false);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-recall">An toàn thực phẩm</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink">Xử lý Phản ánh &amp; Thu hồi Lô hàng</h1>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <StatusView
        loading={loading}
        error={error}
        empty={!loading && !error && reports.length === 0}
        emptyText="Hiện không có phản ánh vi phạm nào đang chờ xử lý."
      />

      {!loading && reports.length > 0 && (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-hairline bg-surface p-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-recall" />
                  <span className="font-mono text-xs font-bold text-ink">Phản ánh #{r.id.slice(0, 8).toUpperCase()}</span>
                  <span className="font-mono text-xs text-slate-muted">• {formatDate(r.createdAt)}</span>
                </div>
                <p className="text-sm text-ink">{r.reason}</p>
                {r.batchId && (
                  <p className="font-mono text-xs text-slate-muted">Lô liên quan: {r.batchId}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActive(r)}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
              >
                Xử lý ngay
              </button>
            </div>
          ))}
        </div>
      )}

      {active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.snappy}
            onSubmit={handleResolve}
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-surface p-6 shadow-xl"
          >
            <h2 className="font-display text-lg font-bold text-ink">Kết luận xử lý phản ánh</h2>
            <p className="rounded-xl bg-canvas p-3 text-xs text-slate-muted">{active.reason}</p>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Nội dung kết luận</label>
              <textarea
                rows={3}
                required
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Ghi rõ kết quả xác minh với Hợp tác xã..."
                className="w-full rounded-xl border border-hairline p-3 text-sm outline-none focus:border-primary"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-ink">
              <input type="checkbox" checked={dismissed} onChange={(e) => setDismissed(e.target.checked)} />
              Bác bỏ phản ánh (không phát hiện sai phạm)
            </label>

            {!dismissed && active.batchId && (
              <label className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-recall-soft p-3 text-xs font-semibold text-recall">
                <input
                  type="checkbox"
                  checked={recallBatch}
                  onChange={(e) => setRecallBatch(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="inline-flex items-center gap-1">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Thu hồi khẩn cấp lô hàng này ngay lập tức (khóa bán &amp; bật cảnh báo đỏ trên trang quét QR)
                </span>
              </label>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-xl border border-hairline px-4 py-2 text-xs font-semibold text-slate-muted"
              >
                Đóng
              </button>
              <button
                type="submit"
                className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
              >
                Lưu kết luận
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </div>
  );
}
