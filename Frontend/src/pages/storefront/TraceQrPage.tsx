import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Award,
  Calendar,
  Flag,
  Lock,
  MapPin,
  QrCode,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import type { PublicTrace } from '../../types/api';
import { ACTIVITY_LABELS, formatCert, formatDate, formatProvince } from '../../lib/format';
import { fadeUp, motionTokens, staggerList } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

export function TraceQrPage() {
  const { batchCode } = useParams<{ batchCode?: string }>();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(batchCode ?? '');
  const [trace, setTrace] = useState<PublicTrace | null>(null);
  const [loading, setLoading] = useState(Boolean(batchCode));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInputCode(batchCode ?? '');
    if (!batchCode) {
      setTrace(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .get<PublicTrace>(`/api/trace/${encodeURIComponent(batchCode)}`)
      .then((res) => setTrace(res.data))
      .catch((err) => {
        setTrace(null);
        setError(getErrorMessage(err));
      })
      .finally(() => setLoading(false));
  }, [batchCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputCode.trim();
    if (trimmed) navigate(`/truy-xuat/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="mx-auto max-w-[1120px] space-y-8 px-4 py-8 sm:px-6">
      {/* Search bar */}
      <div className="rounded-[24px] border border-hairline bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <QrCode className="h-4 w-4" /> Tra cứu nguồn gốc công khai
        </div>
        <h1 className="mt-1.5 font-display text-2xl font-bold text-ink sm:text-3xl">
          Kiểm chứng nhật ký canh tác bằng mã lô QR
        </h1>
        <p className="mt-1 text-sm text-slate-muted">
          Nhập mã lô in trên bao bì hoặc quét trực tiếp tem QR — không cần đăng nhập.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Nhập mã lô hàng (VD: LO-XOAI-2026-01)"
              className="h-12 w-full rounded-xl border border-hairline bg-canvas pl-10 pr-4 font-mono text-sm outline-none focus:border-primary focus:bg-surface"
            />
          </div>
          <button
            type="submit"
            className="h-12 rounded-xl bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover"
          >
            Tra cứu lô hàng
          </button>
        </form>
      </div>

      <StatusView loading={loading} error={error} />

      {trace && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={motionTokens.spring.smooth}
          className="space-y-6"
        >
          {/* Emergency Recall Banner */}
          {trace.isRecalled && (
            <div className="flex items-start gap-3.5 rounded-2xl border-2 border-recall bg-recall-soft p-5 text-recall">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 animate-pulse" />
              <div>
                <p className="font-display text-lg font-bold">
                  CẢNH BÁO: Lô hàng này đã bị thu hồi khẩn cấp — Vui lòng không sử dụng!
                </p>
                {trace.recallReason && (
                  <p className="mt-1 text-sm font-medium">Lý do thu hồi: {trace.recallReason}</p>
                )}
              </div>
            </div>
          )}

          {/* Batch Identity + Real QR */}
          <div className="grid grid-cols-1 gap-6 rounded-[24px] border border-hairline bg-surface p-6 sm:p-8 md:grid-cols-12">
            <div className="space-y-4 md:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {trace.isCertificateValid ? 'Chứng nhận còn hiệu lực' : 'Chứng nhận đã hết hạn'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1 text-xs font-medium text-ink">
                  <Lock className="h-3.5 w-3.5 text-primary" /> Nhật ký đã khóa bất biến
                </span>
              </div>

              <div>
                <p className="font-mono text-sm font-semibold text-primary">{trace.batchCode}</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-ink">{trace.productName}</h2>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-1 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-canvas p-3.5">
                  <p className="text-xs text-slate-muted">Đơn vị sản xuất</p>
                  <p className="mt-0.5 font-semibold text-ink">{trace.cooperativeName}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-muted">
                    <MapPin className="h-3.5 w-3.5" /> {trace.cooperativeAddress}, {formatProvince(trace.province)}
                  </p>
                </div>
                <div className="rounded-xl bg-canvas p-3.5">
                  <p className="text-xs text-slate-muted">Chứng nhận &amp; Thu hoạch</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-ink">
                    <Award className="h-4 w-4 text-primary" /> {formatCert(trace.certificateType)}{' '}
                    {trace.certificateNumber ? `(${trace.certificateNumber})` : ''}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-muted">
                    <Calendar className="h-3.5 w-3.5" /> Thu hoạch: {formatDate(trace.harvestedAt)} • Vụ {trace.season}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-hairline bg-canvas p-5 md:col-span-4">
              <div className="rounded-xl bg-white p-3 shadow-sm">
                <QRCodeSVG value={window.location.href} size={148} fgColor="#18181B" />
              </div>
              <p className="mt-3 font-mono text-xs font-semibold text-ink">{trace.qrCode ?? trace.batchCode}</p>
              <p className="mt-0.5 text-[11px] text-slate-muted">Tem truy xuất nguồn gốc điện tử</p>
            </div>
          </div>

          {/* Ảnh thực tế lô thu hoạch (nếu HTX đã tải lên khi chốt sổ) */}
          {trace.harvestImages && trace.harvestImages.length > 0 && (
            <div className="rounded-[24px] border border-hairline bg-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-4">
                <h3 className="font-display text-xl font-bold text-ink">
                  Hình ảnh thực tế lô thu hoạch ({trace.harvestImages.length} ảnh)
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
                  <Lock className="h-3.5 w-3.5" /> Khóa bất biến cùng mã QR
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {trace.harvestImages.map((img, idx) => (
                  <a
                    key={idx}
                    href={img}
                    target="_blank"
                    rel="noreferrer"
                    className="group overflow-hidden rounded-2xl border border-hairline bg-canvas"
                  >
                    <img
                      src={img}
                      alt={`${trace.productName} - ảnh lô ${idx + 1}`}
                      className="h-40 w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Cultivation Logs Timeline */}
          <div className="rounded-[24px] border border-hairline bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
              <h3 className="font-display text-xl font-bold text-ink">
                Nhật ký canh tác chi tiết ({trace.cultivationLogs.length} mốc)
              </h3>
              <Link
                to="/bao-cao-vi-pham"
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-recall-soft px-3.5 py-2 text-xs font-semibold text-recall hover:bg-recall hover:text-white"
              >
                <Flag className="h-3.5 w-3.5" /> Gửi phản ánh chất lượng
              </Link>
            </div>

            {trace.cultivationLogs.length === 0 ? (
              <p className="mt-4 text-sm text-slate-muted">Lô hàng chưa có bản ghi nhật ký canh tác.</p>
            ) : (
              <motion.ol
                initial="hidden"
                animate="visible"
                variants={staggerList}
                className="mt-5 space-y-3 border-l-2 border-primary/30 pl-5"
              >
                {trace.cultivationLogs.map((log, i) => (
                  <motion.li
                    key={`${log.recordedAt}-${i}`}
                    variants={fadeUp}
                    className="relative rounded-2xl border border-hairline bg-canvas p-4"
                  >
                    <span className="absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-surface bg-primary" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-ink">
                        {ACTIVITY_LABELS[log.activityType] ?? log.activityType}
                      </p>
                      <span className="font-mono text-xs text-slate-muted">
                        Thực hiện: {formatDate(log.appliedAt)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-muted">{log.note}</p>
                    {log.quarantineDays > 0 && (
                      <p className="mt-2 inline-flex rounded-full bg-amber-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-amber-warn">
                        Thời gian cách ly an toàn: {log.quarantineDays} ngày
                      </p>
                    )}
                  </motion.li>
                ))}
              </motion.ol>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}
