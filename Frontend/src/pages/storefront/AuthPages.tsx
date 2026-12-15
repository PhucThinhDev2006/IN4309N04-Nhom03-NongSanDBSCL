import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Leaf, LogIn, UserPlus } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import type { AuthSession } from '../../types/api';
import { roleHomePath } from '../../lib/format';
import { motionTokens } from '../../lib/motionTokens';

/* UI 05 — Đăng nhập */
export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data } = await api.post<AuthSession>('/api/auth/login', { email, password });
      setSession(data);
      navigate(roleHomePath(data.role));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={motionTokens.spring.smooth}
        className="rounded-[24px] border border-hairline bg-surface p-7 shadow-sm"
      >
        <div className="flex items-center gap-2 text-primary">
          <Leaf className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">Nông Sản ĐBSCL</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink">Đăng nhập tài khoản</h1>
        <p className="mt-1 text-sm text-slate-muted">
          Mua nông sản sạch COD hoặc vào kênh Hợp tác xã / Quản trị.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="khach@dbscl.vn"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-ink">Mật khẩu</label>
              <Link to="/quen-mat-khau" className="text-xs font-semibold text-primary hover:underline">
                Quên mật khẩu?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="h-11 w-full rounded-xl border border-hairline pl-3.5 pr-10 text-sm outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-muted hover:text-ink"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && <p className="rounded-xl bg-recall-soft px-3.5 py-2.5 text-xs font-medium text-recall">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            <LogIn className="h-4 w-4" />
            {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-muted">
          Chưa có tài khoản?{' '}
          <Link to="/dang-ky" className="font-semibold text-primary hover:underline">
            Đăng ký ngay
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

/* UI 05 — Đăng ký (chỉ cho phép Khách hàng hoặc Hợp tác xã) */
export function RegisterPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<1 | 2>(1); // 1 = Customer, 2 = Cooperative
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/auth/register', { email, password, fullName, phone, role });
      navigate('/dang-nhap');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={motionTokens.spring.smooth}
        className="rounded-[24px] border border-hairline bg-surface p-7 shadow-sm"
      >
        <h1 className="font-display text-2xl font-bold text-ink">Tạo tài khoản mới</h1>
        <p className="mt-1 text-sm text-slate-muted">Chọn vai trò mua sắm hoặc đăng bán nông sản sạch.</p>

        {/* Role toggle */}
        <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-mist p-1">
          {[
            { val: 1 as const, label: 'Khách mua hàng' },
            { val: 2 as const, label: 'Hợp tác xã / Nhà vườn' },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => setRole(opt.val)}
              className={`h-10 rounded-lg text-xs font-semibold transition ${
                role === opt.val ? 'bg-surface text-primary shadow-sm' : 'text-slate-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Họ và tên</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Minh Khang"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="minhkhang@example.vn"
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
              placeholder="0909123456"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink">Mật khẩu</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
            />
          </div>

          {error && <p className="rounded-xl bg-recall-soft px-3.5 py-2.5 text-xs font-medium text-recall">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white transition hover:bg-primary-hover disabled:opacity-50"
          >
            <UserPlus className="h-4 w-4" />
            {busy ? 'Đang tạo tài khoản...' : 'Hoàn tất đăng ký'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-muted">
          Đã có tài khoản?{' '}
          <Link to="/dang-nhap" className="font-semibold text-primary hover:underline">
            Đăng nhập
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

/* UI 06 — Quên mật khẩu & Đặt lại mật khẩu */
export function ForgotPasswordPage() {
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMsg(null);
    try {
      const { data } = await api.post<{ message: string; devResetToken?: string }>(
        '/api/auth/forgot-password',
        { email }
      );
      setMsg(
        data.devResetToken
          ? `${data.message} Mã xác nhận của bạn: ${data.devResetToken}`
          : data.message
      );
      if (data.devResetToken) setResetToken(data.devResetToken);
      setStep(2);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/auth/reset-password', { email, resetToken, newPassword });
      setMsg('Đặt lại mật khẩu thành công! Bạn có thể đăng nhập bằng mật khẩu mới.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={motionTokens.spring.smooth}
        className="rounded-[24px] border border-hairline bg-surface p-7 shadow-sm"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink">Khôi phục mật khẩu</h1>
        <p className="mt-1 text-sm text-slate-muted">
          {step === 1
            ? 'Nhập email đăng ký để nhận mã xác nhận đặt lại mật khẩu.'
            : 'Nhập mã xác nhận và mật khẩu mới cho tài khoản của bạn.'}
        </p>

        {msg && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-primary-soft px-3.5 py-2.5 text-xs font-semibold text-primary">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> <span>{msg}</span>
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-xl bg-recall-soft px-3.5 py-2.5 text-xs font-medium text-recall">{error}</p>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequest} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Email đã đăng ký</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 w-full rounded-xl border border-hairline px-3.5 text-sm outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? 'Đang gửi mã...' : 'Nhận mã xác nhận'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink">Mã xác nhận</label>
              <input
                type="text"
                required
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                className="h-11 w-full rounded-xl border border-hairline px-3.5 font-mono text-sm outline-none focus:border-primary"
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
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-sm text-slate-muted">
          <Link to="/dang-nhap" className="font-semibold text-primary hover:underline">
            ← Quay về trang đăng nhập
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
