import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Leaf,
  LogOut,
  Menu,
  Package,
  QrCode,
  Search,
  ShoppingBag,
  User,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { roleHomePath } from '../lib/format';
import { motionTokens } from '../lib/motionTokens';

export function StorefrontLayout() {
  const { session, cart, logout } = useAuth();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = keyword.trim();
    navigate(q ? `/san-pham?q=${encodeURIComponent(q)}` : '/san-pham');
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-primary-soft text-primary' : 'text-slate-muted hover:bg-mist hover:text-ink'
    }`;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-hairline bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
              <Leaf className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="font-display text-base font-bold text-ink">Nông Sản ĐBSCL</p>
              <p className="text-[11px] font-medium text-primary">Đạt chuẩn • Truy xuất QR</p>
            </div>
          </Link>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:flex">
            <div className="relative w-full">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-muted" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm xoài Cát Chu, gạo ST25, bưởi da xanh..."
                className="h-10 w-full rounded-xl border border-hairline bg-mist/60 pl-10 pr-4 text-sm text-ink outline-none transition focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/15"
              />
            </div>
          </form>

          {/* Desktop nav */}
          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/san-pham" className={navLinkClass}>
              Sản phẩm
            </NavLink>
            <NavLink to="/truy-xuat" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <QrCode className="h-4 w-4" /> Tra cứu QR
              </span>
            </NavLink>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Link
              to="/gio-hang"
              aria-label="Giỏ hàng"
              className="relative flex h-10 items-center gap-2 rounded-xl border border-hairline bg-surface px-3 text-sm font-medium text-ink transition hover:border-primary/40 hover:bg-primary-soft/40"
            >
              <ShoppingBag className="h-4 w-4 text-primary" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              {cartCount > 0 && (
                <motion.span
                  key={cartCount}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={motionTokens.spring.snappy}
                  className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 font-mono text-[11px] font-semibold text-white tabular-nums"
                >
                  {cartCount}
                </motion.span>
              )}
            </Link>

            {session ? (
              <div className="hidden items-center gap-1.5 sm:flex">
                {session.role !== 'Customer' && (
                  <Link
                    to={roleHomePath(session.role)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary-soft px-3 text-sm font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    {session.role === 'Cooperative'
                      ? 'Cổng Hợp tác xã'
                      : session.role === 'Staff'
                        ? 'Cổng Kiểm duyệt'
                        : 'Quản trị Sàn'}
                  </Link>
                )}
                {session.role === 'Customer' && (
                  <Link
                    to="/tai-khoan/don-hang"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-sm font-medium text-ink transition hover:bg-mist"
                  >
                    <Package className="h-4 w-4 text-primary" />
                    Đơn hàng của tôi
                  </Link>
                )}
                <Link
                  to="/tai-khoan/ho-so"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-hairline bg-surface px-3 text-sm font-medium text-ink transition hover:bg-mist"
                >
                  <User className="h-4 w-4 text-slate-muted" />
                  <span className="max-w-[110px] truncate">{session.fullName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface text-slate-muted transition hover:border-red-200 hover:bg-recall-soft hover:text-recall"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/dang-nhap"
                  className="inline-flex h-10 items-center rounded-xl border border-hairline bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-mist"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/dang-ky"
                  className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary-hover active:-translate-y-px"
                >
                  Đăng ký
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Mở menu"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-surface text-ink lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={motionTokens.spring.snappy}
            className="border-t border-hairline bg-surface px-4 py-4 lg:hidden"
          >
            <form onSubmit={handleSearch} className="mb-3">
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm nông sản ĐBSCL..."
                className="h-10 w-full rounded-xl border border-hairline bg-mist/60 px-3.5 text-sm outline-none focus:border-primary"
              />
            </form>
            <div className="flex flex-col gap-1">
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Trang chủ
              </NavLink>
              <NavLink to="/san-pham" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Sản phẩm
              </NavLink>
              <NavLink to="/truy-xuat" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Tra cứu QR
              </NavLink>
              {session ? (
                <>
                  <NavLink to="/tai-khoan/don-hang" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Đơn hàng của tôi
                  </NavLink>
                  <NavLink to="/tai-khoan/ho-so" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Hồ sơ cá nhân ({session.fullName})
                  </NavLink>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mt-1 rounded-lg px-3 py-2 text-left text-sm font-medium text-recall hover:bg-recall-soft"
                  >
                    Đăng xuất
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link
                    to="/dang-nhap"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-xl border border-hairline py-2.5 text-center text-sm font-semibold"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/dang-ky"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-xl bg-primary py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </header>

      {/* Main page content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-hairline bg-surface">
        <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                <Leaf className="h-4 w-4" />
              </div>
              <span className="font-display text-base font-bold">Nông Sản ĐBSCL</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-muted">
              Sàn kết nối trực tiếp Hợp tác xã đạt chuẩn VietGAP, GlobalGAP, OCOP và Hữu cơ tại 13 tỉnh Đồng bằng sông Cửu Long với người tiêu dùng qua tem truy xuất QR minh bạch.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Khám phá nhanh</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-muted">
              <li><Link to="/san-pham" className="hover:text-primary">Danh mục nông sản sạch</Link></li>
              <li><Link to="/truy-xuat" className="hover:text-primary">Tra cứu nguồn gốc bằng mã QR</Link></li>
              <li><Link to="/tai-khoan/don-hang" className="hover:text-primary">Theo dõi đơn hàng COD</Link></li>
              <li><Link to="/bao-cao-vi-pham" className="hover:text-primary">Gửi phản ánh chất lượng</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Cam kết minh bạch</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-muted">
              100% lô nông sản mở bán đều hoàn tất thời gian cách ly an toàn, khóa bất biến nhật ký canh tác trước khi phát hành tem QR và hỗ trợ thanh toán khi nhận hàng (COD).
            </p>
          </div>
        </div>
        <div className="border-t border-hairline py-4 text-center text-xs text-slate-muted">
          © 2026 Nông Sản ĐBSCL — Đề tài Lập trình Web ASP.NET Core &amp; Truy xuất nguồn gốc QR
        </div>
      </footer>
    </div>
  );
}
