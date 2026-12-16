import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  ClipboardList,
  Lock,
  Plus,
  QrCode,
  Rocket,
  Trash2,
  X,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { ACTIVITY_TYPES, BATCH_STATUS_META, formatDate } from '../../lib/format';
import { motionTokens } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface BatchSummary {
  id: string;
  productId: string;
  batchCode: string;
  season: string;
  availableQuantity: number;
  status: string;
  harvestedAt?: string;
  safeHarvestDate?: string;
  qrCode?: string;
}

/* UI 12 — Quản lý Lô thu hoạch, Drawer Nhật ký Canh tác & Phát hành Tem QR */
export function CoopBatchesPage() {
  const [batches, setBatches] = useState<BatchSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create batch modal
  const [showCreate, setShowCreate] = useState(false);
  const [productId, setProductId] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [season, setSeason] = useState('VuHe2026');
  const [initialQuantity, setInitialQuantity] = useState('100');

  // Slide-over Drawer for Cultivation Log & Harvest
  const [drawerBatch, setDrawerBatch] = useState<BatchSummary | null>(null);
  const [activityType, setActivityType] = useState(4); // Pesticide
  const [appliedAt, setAppliedAt] = useState(new Date().toISOString().slice(0, 10));
  const [quarantineDays, setQuarantineDays] = useState('14');
  const [note, setNote] = useState('');
  const [harvestDate, setHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = useState(false);

  const loadBatches = () => {
    setLoading(true);
    setError(null);
    api
      .get<BatchSummary[]>('/api/batches/me')
      .then((res) => setBatches(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBatches();
  }, []);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/batches', {
        productId: productId.trim(),
        batchCode: batchCode.trim(),
        season: season.trim(),
        initialQuantity: Number(initialQuantity),
      });
      setShowCreate(false);
      setBatchCode('');
      setNotice('Đã tạo lô thu hoạch mới ở trạng thái Bản nháp.');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drawerBatch) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<{ safeHarvestDate?: string }>(`/api/batches/${drawerBatch.id}/logs`, {
        activityType,
        appliedAt,
        quarantineDays: Number(quarantineDays),
        note: note.trim(),
      });
      setNotice(
        data.safeHarvestDate
          ? `Đã ghi nhật ký canh tác. Ngày an toàn để thu hoạch sớm nhất: ${formatDate(data.safeHarvestDate)}.`
          : 'Đã ghi nhận nhật ký canh tác.'
      );
      setNote('');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleHarvest = async () => {
    if (!drawerBatch) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<{ qrCode: string }>(`/api/batches/${drawerBatch.id}/harvest`, {
        harvestDate,
      });
      setNotice(`Đã chốt sổ thu hoạch & cấp mã QR: ${data.qrCode}. Nhật ký hiện đã khóa bất biến.`);
      setDrawerBatch(null);
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePublish = async (id: string) => {
    setError(null);
    try {
      await api.post(`/api/batches/${id}/publish`);
      setNotice('Đã mở bán lô hàng công khai lên sàn!');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Xóa lô bản nháp này?')) return;
    setError(null);
    try {
      await api.delete(`/api/batches/${id}`);
      setNotice('Đã xóa lô bản nháp.');
      loadBatches();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Truy xuất nguồn gốc</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">Lô thu hoạch, Nhật ký &amp; Tem QR</h1>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" /> Tạo lô thu hoạch mới
        </button>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      {/* 4 thẻ tóm tắt trạng thái lô hàng */}
      {!loading && !error && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Tổng số lô', val: batches.length, tone: 'text-ink' },
            { label: 'Đang mở bán', val: batches.filter((b) => b.status === 'OnSale').length, tone: 'text-primary' },
            { label: 'Nháp / Canh tác', val: batches.filter((b) => b.status === 'Draft' || b.status === 'Growing').length, tone: 'text-amber-warn' },
            { label: 'Đã thu hồi', val: batches.filter((b) => b.status === 'Recalled').length, tone: 'text-recall' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-hairline bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-slate-muted">{s.label}</p>
              <p className={`mt-1 font-mono text-xl font-bold tabular-nums ${s.tone}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <StatusView loading={loading} error={error} empty={!loading && !error && batches.length === 0} emptyText="Chưa có lô thu hoạch nào. Hãy tạo lô đầu tiên." />

      {!loading && batches.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Mã lô &amp; Mùa vụ</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 font-semibold">Cách ly / Thu hoạch</th>
                <th className="px-5 py-3 text-right font-semibold">Tồn kho</th>
                <th className="px-5 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {batches.map((b) => {
                const meta = BATCH_STATUS_META[b.status] ?? { label: b.status, tone: 'bg-mist text-slate-muted border-hairline' };
                const canLogOrHarvest = b.status === 'Draft' || b.status === 'Growing';
                return (
                  <tr key={b.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-4">
                      <p className="font-mono font-bold text-ink">{b.batchCode}</p>
                      <p className="text-xs text-slate-muted">Vụ {b.season}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${meta.tone}`}>
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-muted">
                      {b.harvestedAt
                        ? `Thu hoạch: ${formatDate(b.harvestedAt)}`
                        : b.safeHarvestDate
                          ? `An toàn từ: ${formatDate(b.safeHarvestDate)}`
                          : 'Chưa ghi cách ly'}
                    </td>
                    <td className="px-5 py-4 text-right font-mono font-bold tabular-nums">{b.availableQuantity}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {canLogOrHarvest && (
                          <button
                            type="button"
                            onClick={() => setDrawerBatch(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-primary bg-primary-soft px-2.5 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                          >
                            <ClipboardList className="h-3.5 w-3.5" /> Nhật ký / Chốt lô
                          </button>
                        )}
                        {b.status === 'Sealed' && (
                          <button
                            type="button"
                            onClick={() => handlePublish(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-hover"
                          >
                            <Rocket className="h-3.5 w-3.5" /> Mở bán
                          </button>
                        )}
                        {b.qrCode && (
                          <Link
                            to={`/truy-xuat/${encodeURIComponent(b.batchCode)}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink hover:bg-mist"
                          >
                            <QrCode className="h-3.5 w-3.5 text-primary" /> Xem QR
                          </Link>
                        )}
                        {b.status === 'Draft' && (
                          <button
                            type="button"
                            onClick={() => handleDelete(b.id)}
                            title="Xóa bản nháp"
                            className="rounded-lg p-1.5 text-slate-muted hover:bg-recall-soft hover:text-recall"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Batch Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.snappy}
            onSubmit={handleCreateBatch}
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-surface p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Tạo lô thu hoạch mới</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Mã sản phẩm (ProductId UUID)</label>
              <input
                type="text"
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                placeholder="Dán ProductId của HTX..."
                className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-xs outline-none focus:border-primary"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Mã lô</label>
                <input
                  type="text"
                  required
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  placeholder="XOAI-DT-2026-02"
                  className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Vụ mùa</label>
                <input
                  type="text"
                  required
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline px-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Sản lượng dự kiến</label>
              <input
                type="number"
                min={1}
                required
                value={initialQuantity}
                onChange={(e) => setInitialQuantity(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? 'Đang tạo...' : 'Tạo lô bản nháp'}
            </button>
          </motion.form>
        </div>
      )}

      {/* Slide-over Drawer: Nhật ký canh tác & Chốt thu hoạch QR */}
      {drawerBatch && (
        <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 backdrop-blur-xs">
          <motion.div
            initial={{ x: 420 }}
            animate={{ x: 0 }}
            transition={motionTokens.spring.snappy}
            className="h-full w-full max-w-md overflow-y-auto bg-surface p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-hairline pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-primary">{drawerBatch.batchCode}</p>
                <h2 className="font-display text-lg font-bold text-ink">Nhật ký Canh tác &amp; Chốt sổ QR</h2>
              </div>
              <button type="button" onClick={() => setDrawerBatch(null)} className="rounded-lg p-1.5 text-slate-muted hover:bg-mist">
                <X className="h-5 w-5" />
              </button>
            </div>

            {drawerBatch.safeHarvestDate && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-soft p-3.5 text-xs font-semibold text-amber-warn">
                Ngày thu hoạch an toàn sớm nhất (hết cách ly thuốc): {formatDate(drawerBatch.safeHarvestDate)}
              </div>
            )}

            {/* Add Cultivation Log */}
            <form onSubmit={handleAddLog} className="mt-5 space-y-3 border-b border-hairline pb-6">
              <p className="text-sm font-bold text-ink">1. Ghi thêm mốc nhật ký canh tác</p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Hoạt động</label>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(Number(e.target.value))}
                  className="h-10 w-full rounded-xl border border-hairline bg-surface px-3 text-sm outline-none focus:border-primary"
                >
                  {ACTIVITY_TYPES.map((a) => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Ngày thực hiện</label>
                  <input
                    type="date"
                    required
                    value={appliedAt}
                    onChange={(e) => setAppliedAt(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">Số ngày cách ly</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={quarantineDays}
                    onChange={(e) => setQuarantineDays(e.target.value)}
                    className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Ghi chú chi tiết</label>
                <textarea
                  rows={2}
                  required
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tên chế phẩm, liều lượng, tình trạng vườn..."
                  className="w-full rounded-xl border border-hairline p-2.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="h-10 w-full rounded-xl border border-primary bg-primary-soft text-xs font-semibold text-primary hover:bg-primary hover:text-white disabled:opacity-50"
              >
                Lưu mốc nhật ký
              </button>
            </form>

            {/* Seal & Issue QR */}
            <div className="mt-5 space-y-3">
              <p className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                <Lock className="h-4 w-4 text-primary" /> 2. Chốt thu hoạch &amp; Cấp mã QR
              </p>
              <p className="text-xs text-slate-muted">
                Hệ thống sẽ kiểm tra đã qua hết ngày cách ly thuốc chưa. Sau khi chốt, toàn bộ nhật ký sẽ bị khóa cứng bất biến.
              </p>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">Ngày thu hoạch</label>
                <input
                  type="date"
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-hairline px-3 font-mono text-sm outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-center justify-center rounded-xl bg-canvas p-3">
                <QRCodeSVG value={`${window.location.origin}/truy-xuat/${drawerBatch.batchCode}`} size={96} />
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleHarvest}
                className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
              >
                {busy ? 'Đang kiểm tra cách ly...' : 'Chốt thu hoạch & Phát hành tem QR'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
