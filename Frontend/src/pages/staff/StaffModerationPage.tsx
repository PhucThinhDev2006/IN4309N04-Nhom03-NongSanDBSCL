import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { formatVnd } from '../../lib/format';
import { motionTokens } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface PendingProduct {
  id: string;
  cooperativeId: string;
  name: string;
  unitPrice: number;
  unit: string;
}

/* UI 15 — Kiểm duyệt Sản phẩm & Chứng nhận HTX */
export function StaffModerationPage() {
  const [items, setItems] = useState<PendingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [rejectTarget, setRejectTarget] = useState<PendingProduct | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .get<PendingProduct[]>('/api/moderation/products/pending')
      .then((res) => setItems(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (p: PendingProduct) => {
    setError(null);
    try {
      await api.post(`/api/moderation/products/${p.id}/approve`);
      setNotice(`Đã phê duyệt hiển thị sản phẩm "${p.name}".`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setError(null);
    try {
      await api.post(`/api/moderation/products/${rejectTarget.id}/reject`, {
        reason: rejectReason.trim(),
      });
      setNotice(`Đã từ chối sản phẩm "${rejectTarget.name}".`);
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">Thẩm định chất lượng</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink">Kiểm duyệt Sản phẩm &amp; Chứng nhận</h1>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      <StatusView
        loading={loading}
        error={error}
        empty={!loading && !error && items.length === 0}
        emptyText="Hiện không có sản phẩm nào đang chờ kiểm duyệt."
      />

      {!loading && items.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Tên nông sản</th>
                <th className="px-5 py-3 font-semibold">Mã HTX</th>
                <th className="px-5 py-3 text-right font-semibold">Giá bán</th>
                <th className="px-5 py-3 text-right font-semibold">Quyết định</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-canvas/60">
                  <td className="px-5 py-4 font-semibold text-ink">{p.name}</td>
                  <td className="px-5 py-4 font-mono text-xs text-slate-muted">{p.cooperativeId.slice(0, 8)}</td>
                  <td className="px-5 py-4 text-right font-mono font-bold text-primary tabular-nums">
                    {formatVnd(p.unitPrice)} / {p.unit}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleApprove(p)}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Phê duyệt
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectTarget(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-recall-soft px-3 py-1.5 text-xs font-semibold text-recall hover:bg-recall hover:text-white"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Từ chối
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.snappy}
            onSubmit={handleReject}
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-surface p-6 shadow-xl"
          >
            <h2 className="font-display text-lg font-bold text-ink">Từ chối sản phẩm &ldquo;{rejectTarget.name}&rdquo;</h2>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Lý do từ chối (bắt buộc)</label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="VD: Chứng nhận VietGAP đã hết hạn hoặc thiếu bản scan rõ nét..."
                className="w-full rounded-xl border border-hairline p-3 text-sm outline-none focus:border-recall"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-hairline px-4 py-2 text-xs font-semibold text-slate-muted"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-xl bg-recall px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
              >
                Xác nhận từ chối
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </div>
  );
}
