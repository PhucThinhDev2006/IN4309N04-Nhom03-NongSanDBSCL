import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Lock, Search, Unlock, UserPlus, X } from 'lucide-react';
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

const ROLE_TABS = [
  { key: '', label: 'Tất cả' },
  { key: 'Customer', label: 'Khách hàng' },
  { key: 'Cooperative', label: 'Hợp tác xã' },
  { key: 'Staff', label: 'Nhân viên' },
  { key: 'Admin', label: 'Quản trị viên' },
] as const;

const ROLE_META: Record<string, { label: string; tone: string }> = {
  Customer: { label: 'Khách hàng', tone: 'bg-mist text-ink' },
  Cooperative: { label: 'Hợp tác xã', tone: 'bg-primary-soft text-primary' },
  Staff: { label: 'Nhân viên kiểm duyệt', tone: 'bg-sky-50 text-sky-700' },
  Admin: { label: 'Quản trị viên', tone: 'bg-amber-soft text-amber-warn' },
};

const STATUS_LABELS: Record<string, { label: string; tone: string }> = {
  Active: { label: 'Đang hoạt động', tone: 'bg-primary-soft text-primary border-emerald-200' },
  PendingApproval: { label: 'Chờ duyệt', tone: 'bg-amber-soft text-amber-warn border-amber-200' },
  Suspended: { label: 'Đã tạm khóa', tone: 'bg-recall-soft text-recall border-red-200' },
};

const PAGE_SIZE = 8;

/* UI 18 — Quản lý Người dùng & Hợp tác xã (chuẩn bố cục Stitch: tab vai trò, tìm kiếm, phân trang) */
export function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roleTab, setRoleTab] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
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
      .get<UserRow[]>('/api/admin/users')
      .then((res) => setUsers(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [roleTab, search]);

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
      setNotice('Đã cấp tài khoản Nhân viên kiểm duyệt mới thành công.');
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleTab && u.role !== roleTab) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, roleTab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageUsers = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="space-y-6">
      {/* Header + Search + Nút cấp tài khoản Nhân viên */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Người dùng &amp; Hợp tác xã</h1>
          <p className="mt-0.5 text-xs text-slate-muted">
            Quản lý tài khoản toàn sàn, cấp quyền Nhân viên kiểm duyệt và kiểm soát trạng thái truy cập.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, email, số điện thoại..."
              className="h-10 w-full rounded-xl border border-hairline bg-surface pl-10 pr-3 text-xs text-ink outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-white shadow-xs hover:bg-primary-hover"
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

      {/* 4 KPI cards */}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Tổng tài khoản', val: users.length, tone: 'text-ink' },
            { label: 'Hợp tác xã đối tác', val: users.filter((u) => u.role === 'Cooperative').length, tone: 'text-primary' },
            { label: 'Nhân viên kiểm duyệt', val: users.filter((u) => u.role === 'Staff').length, tone: 'text-sky-700' },
            { label: 'Đang bị tạm khóa', val: users.filter((u) => u.status === 'Suspended').length, tone: 'text-recall' },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-hairline bg-surface px-5 py-4 shadow-2xs">
              <p className="text-xs font-medium text-slate-muted">{s.label}</p>
              <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${s.tone}`}>{s.val}</p>
            </div>
          ))}
        </div>
      )}

      <StatusView loading={loading} error={error} empty={false} />

      {/* Khối Tab vai trò + Bảng tài khoản + Phân trang */}
      {!loading && !error && (
        <div className="overflow-hidden rounded-2xl border border-hairline bg-surface">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-hairline px-4 pt-2">
            {ROLE_TABS.map((tab) => {
              const active = roleTab === tab.key;
              const count = tab.key ? users.filter((u) => u.role === tab.key).length : users.length;
              return (
                <button
                  key={tab.key || 'all'}
                  type="button"
                  onClick={() => setRoleTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3.5 py-3 text-xs font-semibold transition-colors ${
                    active ? 'border-primary text-primary' : 'border-transparent text-slate-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                  <span className="rounded-full bg-mist px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-muted">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {pageUsers.length === 0 ? (
            <p className="px-6 py-12 text-center text-sm text-slate-muted">
              Không tìm thấy tài khoản nào khớp bộ lọc.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-hairline bg-mist/40 text-xs text-slate-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Người dùng</th>
                    <th className="px-5 py-3 font-semibold">Số điện thoại</th>
                    <th className="px-5 py-3 font-semibold">Vai trò</th>
                    <th className="px-5 py-3 font-semibold">Trạng thái</th>
                    <th className="px-5 py-3 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {pageUsers.map((u) => {
                    const st = STATUS_LABELS[u.status] ?? {
                      label: u.status,
                      tone: 'bg-mist text-slate-muted border-hairline',
                    };
                    const rm = ROLE_META[u.role] ?? { label: u.role, tone: 'bg-mist text-ink' };
                    const initials = u.fullName
                      .split(' ')
                      .filter(Boolean)
                      .slice(-2)
                      .map((w) => w[0]?.toUpperCase())
                      .join('');
                    return (
                      <tr key={u.userId} className="hover:bg-canvas/60">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-soft font-mono text-xs font-bold text-primary">
                              {initials || 'U'}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-ink">{u.fullName}</p>
                              <p className="truncate font-mono text-[11px] text-slate-muted">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-muted">{u.phone}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${rm.tone}`}>
                            {rm.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.tone}`}>
                            ● {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {u.role !== 'Admin' ? (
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
                          ) : (
                            <span className="text-xs text-slate-muted">Bảo vệ hệ thống</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {filtered.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline px-5 py-3.5 text-xs text-slate-muted">
              <span>
                Hiển thị <strong className="text-ink">{pageUsers.length}</strong> trên{' '}
                <strong className="text-ink">{filtered.length}</strong> tài khoản
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-mist disabled:opacity-40"
                >
                  Trước
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`h-7 w-7 rounded-lg font-mono text-xs font-bold ${
                      p === safePage
                        ? 'bg-primary text-white'
                        : 'border border-hairline bg-surface text-ink hover:bg-mist'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-hairline bg-surface px-2.5 py-1 font-semibold text-ink hover:bg-mist disabled:opacity-40"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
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
