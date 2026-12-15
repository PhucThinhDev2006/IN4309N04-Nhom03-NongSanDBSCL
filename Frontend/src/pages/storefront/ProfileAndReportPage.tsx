import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flag, Shield, User } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { motionTokens } from '../../lib/motionTokens';

interface ProfileDto {
  userId: string;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  status: string;
}

interface CoopLite {
  id: string;
  name: string;
  province: string;
}

/* UI 09 — Hồ sơ Cá nhân & Gửi Phản ánh Chất lượng */
export function ProfileAndReportPage({ defaultTab = 'profile' }: { defaultTab?: 'profile' | 'report' }) {
  const { session, setSession } = useAuth();
  const [tab, setTab] = useState<'profile' | 'report'>(defaultTab);

  // Profile state
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Report violation state
  const [coops, setCoops] = useState<CoopLite[]>([]);
  const [cooperativeId, setCooperativeId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [reason, setReason] = useState('');

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (!session) return;
    api
      .get<ProfileDto>('/api/profile')
      .then((res) => {
        setProfile(res.data);
        setFullName(res.data.fullName);
        setPhone(res.data.phone);
      })
      .catch((err) => setError(getErrorMessage(err)));

    api
      .get<CoopLite[]>('/api/cooperatives')
      .then((res) => setCoops(res.data))
      .catch(() => {});
  }, [session]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      await api.put('/api/profile', { fullName: fullName.trim(), phone: phone.trim() });
      if (session) setSession({ ...session, fullName: fullName.trim() });
      setMsg('Cập nhật hồ sơ cá nhân thành công.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      await api.post('/api/profile/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setMsg('Đổi mật khẩu thành công.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setError(null);
    try {
      await api.post('/api/violations', {
        cooperativeId,
        batchId: batchId.trim() || null,
        reason: reason.trim(),
      });
      setReason('');
      setBatchId('');
      setMsg('Đã gửi phản ánh chất lượng tới bộ phận Kiểm duyệt. Cảm ơn bạn!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Tài khoản &amp; Phản ánh</h1>
        <div className="flex gap-1 rounded-xl bg-mist p-1">
          <button
            type="button"
            onClick={() => {
              setTab('profile');
              setMsg(null);
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === 'profile' ? 'bg-surface text-primary shadow-sm' : 'text-slate-muted'
            }`}
          >
            <User className="h-4 w-4" /> Hồ sơ cá nhân
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('report');
              setMsg(null);
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === 'report' ? 'bg-surface text-recall shadow-sm' : 'text-slate-muted'
            }`}
          >
            <Flag className="h-4 w-4" /> Gửi phản ánh chất lượng
          </button>
        </div>
      </div>

      {msg && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </p>
      )}
      {error && (
        <p className="rounded-xl bg-recall-soft px-4 py-3 text-sm font-medium text-recall">{error}</p>
      )}

      {tab === 'profile' ? (
        <motion.div
          key="profile"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={motionTokens.spring.smooth}
          className="space-y-6"
        >
          <form onSubmit={handleSaveProfile} className="space-y-4 rounded-[22px] border border-hairline bg-surface p-6">
            <h2 className="font-display text-lg font-bold text-ink">Thông tin tài khoản</h2>
            {profile && (
              <p className="text-xs text-slate-muted">
                Email: <span className="font-mono font-semibold text-ink">{profile.email}</span> • Vai trò:{' '}
                <span className="font-semibold text-primary">{profile.role}</span>
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Số điện thoại</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              Lưu thay đổi
            </button>
          </form>

          <form onSubmit={handleChangePw} className="space-y-4 rounded-[22px] border border-hairline bg-surface p-6">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold text-ink">
              <Shield className="h-5 w-5 text-primary" /> Đổi mật khẩu
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Mật khẩu hiện tại</label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink">Mật khẩu mới</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl border border-hairline bg-mist px-5 py-2.5 text-sm font-semibold text-ink hover:bg-primary hover:text-white disabled:opacity-50"
            >
              Cập nhật mật khẩu
            </button>
          </form>
        </motion.div>
      ) : (
        <motion.form
          key="report"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={motionTokens.spring.smooth}
          onSubmit={handleReport}
          className="space-y-4 rounded-[22px] border border-hairline bg-surface p-6"
        >
          <h2 className="font-display text-lg font-bold text-ink">Gửi phản ánh chất lượng / vi phạm</h2>
          <p className="text-sm text-slate-muted">
            Phản ánh của bạn sẽ được chuyển trực tiếp tới Nhân viên kiểm duyệt để xác minh và thu hồi lô hàng nếu cần.
          </p>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Hợp tác xã liên quan</label>
            <select
              required
              value={cooperativeId}
              onChange={(e) => setCooperativeId(e.target.value)}
              className="h-11 w-full rounded-xl border border-hairline bg-surface px-3.5 text-sm outline-none focus:border-primary"
            >
              <option value="">-- Chọn Hợp tác xã --</option>
              {coops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Mã lô hàng (tùy chọn — UUID nếu có)</label>
            <input
              type="text"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              placeholder="Để trống nếu phản ánh chung về Hợp tác xã"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 font-mono text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Nội dung phản ánh chi tiết</label>
            <textarea
              rows={4}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mô tả rõ dấu hiệu hư hỏng, sai lệch nguồn gốc hoặc nghi ngờ vi phạm chứng nhận..."
              className="w-full rounded-xl border border-hairline p-3.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-recall px-5 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-50"
          >
            <Flag className="h-4 w-4" /> {busy ? 'Đang gửi...' : 'Gửi phản ánh ngay'}
          </button>
        </motion.form>
      )}
    </div>
  );
}
