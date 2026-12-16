import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Bell, Leaf, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { motionTokens } from '../lib/motionTokens';

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

interface Props {
  portalTitle: string;
  portalSubtitle: string;
  items: NavItem[];
}

export function DashboardLayout({ portalTitle, portalSubtitle, items }: Props) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/dang-nhap');
  };

  const activeNav =
    items.find((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to))) ??
    items[0];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-primary text-white shadow-sm'
        : 'text-slate-muted hover:bg-mist hover:text-ink'
    }`;

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white shadow-xs">
            <Leaf className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="font-display text-sm font-bold text-ink">{portalTitle}</p>
            <p className="text-[11px] font-medium text-primary">{portalSubtitle}</p>
          </div>
        </div>

        <div className="px-4 pb-1 pt-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-muted">Điều hướng chính</p>
        </div>

        <nav className="space-y-1 p-3 pt-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={linkClass}
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-2 border-t border-hairline p-3">
        <Link
          to="/"
          className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-muted transition hover:bg-mist hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" /> Về sàn mua sắm
        </Link>
        <div className="rounded-xl border border-hairline bg-canvas p-3">
          <p className="truncate text-xs font-bold text-ink">{session?.fullName}</p>
          <p className="truncate font-mono text-[11px] text-slate-muted">{session?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-hairline bg-surface py-2 text-xs font-semibold text-recall transition hover:border-red-200 hover:bg-recall-soft"
        >
          <LogOut className="h-3.5 w-3.5" /> Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-[100dvh] bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[264px] shrink-0 border-r border-hairline bg-surface lg:block">
        <div className="sticky top-0 h-[100dvh]">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-ink/40 backdrop-blur-xs" onClick={() => setOpen(false)} />
          <motion.aside
            initial={{ x: -264 }}
            animate={{ x: 0 }}
            transition={motionTokens.spring.snappy}
            className="relative z-10 w-[264px] bg-surface shadow-xl"
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3.5 rounded-lg p-1.5 text-slate-muted hover:bg-mist"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </motion.aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar chuyên nghiệp cho cả Desktop & Mobile */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-hairline bg-surface/90 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="font-display text-sm font-bold text-ink sm:text-base">
                {activeNav?.label ?? portalTitle}
              </p>
              <p className="hidden text-[11px] text-slate-muted sm:block">
                Nông Sản ĐBSCL • {portalTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-primary-soft px-3 py-1 text-xs font-semibold text-primary sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" /> Hệ thống hoạt động ổn định
            </span>
            <Link
              to="/tai-khoan/ho-so"
              className="flex h-9 items-center gap-2 rounded-xl border border-hairline bg-canvas px-3 text-xs font-semibold text-ink hover:border-primary/40"
            >
              <Bell className="h-3.5 w-3.5 text-primary" />
              <span className="hidden max-w-[140px] truncate sm:inline">{session?.fullName}</span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
