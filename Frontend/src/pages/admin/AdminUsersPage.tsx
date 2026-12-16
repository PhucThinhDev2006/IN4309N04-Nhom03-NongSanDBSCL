import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Lock, Unlock, UserPlus, X } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { motionTokens } from '../../lib/motionTokens';
import { StatusView } from '../../components/StatusView';

interface UserRow {
  userId: string;
  email: string;
  fullName: string;
  phone: string;
  role: string;
  status: string;
}

const ROLE_LABELS: Record<string, string> = {
  Customer: 'Khách hàng',
  Cooperative: 'Hợp tác xã',
  Staff: 'Nhân viên kiểm duyệt',
  Admin: 'Quản trị viên',
};

const STATUS_LABELS: Record<string, { label: string; tone: string }> = {
  Active: { label: 'Đang hoạt động', tone: 'bg-primary-soft text-primary border-emerald-200' },
  PendingApproval: { label: 'Chờ duyệt', tone: 'bg-amber-soft text-amber-warn border-amber-200' },
  Suspended: { label: 'Đã tạm khóa', tone: 'bg-recall-soft text-recall border-red-200' },
};

/* UI 18 — Quản lý Tài khoản & Độc quyền Cấp tài khoản Nhân viên */
export function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .get<UserRow[]>('/api/admin/users', {
        params: roleFilter ? { role: Number(roleFilter) } : undefined,
      })
      .then((res) => setUsers(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.post('/api/admin/staff', {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      setShowCreate(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setNotice('Đã tạo tài khoản Nhân viên kiểm duyệt mới thành công.');
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (u: UserRow) => {
    const nextStatus = u.status === 'Suspended' ? 2 : 3; // 2 = Active, 3 = Suspended
    const actionLabel = nextStatus === 3 ? 'tạm khóa' : 'mở khóa';
    if (!window.confirm(`Xác nhận ${actionLabel} tài khoản ${u.email}?`)) return;
    setError(null);
    try {
      await api.put(`/api/admin/users/${u.userId}/status`, { status: nextStatus });
      setNotice(`Đã ${actionLabel} tài khoản ${u.email}.`);
      load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Quản trị nhân sự &amp; an ninh</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">Quản lý Tài khoản Hệ thống</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 rounded-xl border border-hairline bg-surface px-3.5 text-sm outline-none focus:border-primary"
          >
            <option value="">Tất cả vai trò</option>
            <option value="1">Khách hàng</option>
            <option value="2">Hợp tác xã</option>
            <option value="3">Nhân viên kiểm duyệt</option>
            <option value="4">Quản trị viên</option>
          </select>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <UserPlus className="h-4 w-4" /> Tạo tài khoản Nhân viên
          </button>
        </div>
      </div>

      {notice && (
        <p className="flex items-center gap-2 rounded-xl bg-primary-soft px-4 py-3 text-sm font-semibold text-primary">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </p>
      )}

      {/* 4 thẻ thống kê nhanh tài khoản */}
      {!loading && !error && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Tổng tài khoản', val: users.length, tone: 'text-ink' },
            { label: 'Hợp tác xã', val: users.filter((u) => u.role === 'Cooperative').length, tone: 'text-primary' },
            { label: 'Nhân viên kiểm duyệt', val: users.filter((u) => u.role === 'Staff').length, tone: 'text-sky-700' },
            { label: 'Đang bị tạm khóa', val: users.filter((u) => u.status === 'Suspended').length, tone: 'text-recall' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-hairline bg-surface px-4 py-3">
              <p className="text-[11px] font-medium text-slate-muted">{s.label}</p>
              <p className={`mt-1 font-mono text-xl font-bold tabular-nums ${s.tone}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <StatusView loading={loading} error={error} empty={!loading && !error && users.length === 0} />

      {!loading && users.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-hairline bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-hairline bg-mist/60 text-xs uppercase text-slate-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Người dùng</th>
                <th className="px-5 py-3 font-semibold">Số điện thoại</th>
                <th className="px-5 py-3 font-semibold">Vai trò</th>
                <th className="px-5 py-3 font-semibold">Trạng thái</th>
                <th className="px-5 py-3 text-right font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {users.map((u) => {
                const st = STATUS_LABELS[u.status] ?? { label: u.status, tone: 'bg-mist text-slate-muted border-hairline' };
                return (
                  <tr key={u.userId} className="hover:bg-canvas/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{u.fullName}</p>
                      <p className="font-mono text-xs text-slate-muted">{u.email}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-muted">{u.phone}</td>
                    <td className="px-5 py-4 text-xs font-semibold text-ink">{ROLE_LABELS[u.role] ?? u.role}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${st.tone}`}>
                        {st.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {u.role !== 'Admin' && (
                        <button
                          type="button"
                          onClick={() => toggleStatus(u)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            u.status === 'Suspended'
                              ? 'border-emerald-200 bg-primary-soft text-primary hover:bg-primary hover:text-white'
                              : 'border-red-200 bg-recall-soft text-recall hover:bg-recall hover:text-white'
                          }`}
                        >
                          {u.status === 'Suspended' ? (
                            <>
                              <Unlock className="h-3.5 w-3.5" /> Mở khóa
                            </>
                          ) : (
                            <>
                              <Lock className="h-3.5 w-3.5" /> Tạm khóa
                            </>
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-xs">
          <motion.form
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={motionTokens.spring.snappy}
            onSubmit={handleCreateStaff}
            className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-surface p-6 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-ink">Cấp tài khoản Nhân viên Kiểm duyệt</h2>
              <button type="button" onClick={() => setShowCreate(false)} className="text-slate-muted hover:text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Họ và tên</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Trần Thị Hồng Nhung"
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Email công việc</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff2@dbscl.vn"
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Số điện thoại</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0909888777"
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">Mật khẩu khởi tạo</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline px-3 text-sm outline-none focus:border-primary"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? 'Đang tạo tài khoản...' : 'Cấp tài khoản Nhân viên'}
            </button>
          </motion.form>
        </div>
      )}
    </div>
  );
}
