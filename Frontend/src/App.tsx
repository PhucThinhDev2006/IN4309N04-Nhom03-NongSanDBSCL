import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  Eye,
  Flag,
  LayoutDashboard,
  Package,
  QrCode,
  Users,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import type { UserRoleName } from './types/api';
import { StorefrontLayout } from './components/StorefrontLayout';
import { DashboardLayout, type NavItem } from './components/DashboardLayout';

// UI 01 - UI 09: Sàn mua sắm, Truy xuất QR & Khách hàng
import { HomePage } from './pages/storefront/HomePage';
import { CatalogPage } from './pages/storefront/CatalogPage';
import { ProductDetailPage } from './pages/storefront/ProductDetailPage';
import { TraceQrPage } from './pages/storefront/TraceQrPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/storefront/AuthPages';
import { CartCheckoutPage } from './pages/storefront/CartCheckoutPage';
import { MyOrdersPage } from './pages/storefront/MyOrdersPage';
import { ProfileAndReportPage } from './pages/storefront/ProfileAndReportPage';

// UI 10 - UI 13: Kênh Hợp tác xã
import { CoopDashboardPage } from './pages/coop/CoopDashboardPage';
import { CoopProductsPage } from './pages/coop/CoopProductsPage';
import { CoopBatchesPage } from './pages/coop/CoopBatchesPage';
import { CoopOrdersPage } from './pages/coop/CoopOrdersPage';

// UI 14 - UI 16: Kênh Nhân viên kiểm duyệt
import { StaffKpiPage } from './pages/staff/StaffKpiPage';
import { StaffModerationPage } from './pages/staff/StaffModerationPage';
import { StaffViolationsPage } from './pages/staff/StaffViolationsPage';

// UI 17 - UI 19: Kênh Quản trị viên
import { AdminFinancePage } from './pages/admin/AdminFinancePage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';

function RequireAuth({ roles, children }: { roles?: UserRoleName[]; children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/dang-nhap" replace />;
  if (roles && !roles.includes(session.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const COOP_NAV: NavItem[] = [
  { to: '/htx', label: 'Tổng quan doanh thu', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/htx/san-pham', label: 'Hồ sơ & Nông sản', icon: <Award className="h-4 w-4" /> },
  { to: '/htx/lo-hang', label: 'Lô hàng, Nhật ký & QR', icon: <QrCode className="h-4 w-4" /> },
  { to: '/htx/don-hang', label: 'Đơn hàng COD', icon: <Package className="h-4 w-4" /> },
];

const STAFF_NAV: NavItem[] = [
  { to: '/nhan-vien', label: 'KPI Kiểm duyệt', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
  { to: '/nhan-vien/kiem-duyet', label: 'Duyệt sản phẩm', icon: <ClipboardCheck className="h-4 w-4" /> },
  { to: '/nhan-vien/vi-pham', label: 'Vi phạm & Thu hồi', icon: <Flag className="h-4 w-4" /> },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Tài chính toàn sàn', icon: <BarChart3 className="h-4 w-4" />, end: true },
  { to: '/admin/tai-khoan', label: 'Quản lý tài khoản', icon: <Users className="h-4 w-4" /> },
  { to: '/admin/don-hang', label: 'Giám sát đơn (Chỉ xem)', icon: <Eye className="h-4 w-4" /> },
];

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Phân hệ 1: Sàn mua sắm, Truy xuất QR & Khách hàng (UI 01 - UI 09) */}
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/san-pham" element={<CatalogPage />} />
            <Route path="/san-pham/:id" element={<ProductDetailPage />} />
            <Route path="/truy-xuat" element={<TraceQrPage />} />
            <Route path="/truy-xuat/:batchCode" element={<TraceQrPage />} />

            <Route path="/dang-nhap" element={<LoginPage />} />
            <Route path="/dang-ky" element={<RegisterPage />} />
            <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />

            <Route path="/gio-hang" element={<CartCheckoutPage />} />
            <Route path="/thanh-toan" element={<CartCheckoutPage />} />
            <Route
              path="/tai-khoan/don-hang"
              element={
                <RequireAuth roles={['Customer']}>
                  <MyOrdersPage />
                </RequireAuth>
              }
            />
            <Route
              path="/tai-khoan/ho-so"
              element={
                <RequireAuth>
                  <ProfileAndReportPage defaultTab="profile" />
                </RequireAuth>
              }
            />
            <Route
              path="/bao-cao-vi-pham"
              element={
                <RequireAuth roles={['Customer']}>
                  <ProfileAndReportPage defaultTab="report" />
                </RequireAuth>
              }
            />
          </Route>

          {/* Phân hệ 2: Kênh Hợp tác xã (UI 10 - UI 13) */}
          <Route
            path="/htx"
            element={
              <RequireAuth roles={['Cooperative']}>
                <DashboardLayout portalTitle="Kênh Hợp tác xã" portalSubtitle="Quản lý vườn & tem QR" items={COOP_NAV} />
              </RequireAuth>
            }
          >
            <Route index element={<CoopDashboardPage />} />
            <Route path="san-pham" element={<CoopProductsPage />} />
            <Route path="lo-hang" element={<CoopBatchesPage />} />
            <Route path="don-hang" element={<CoopOrdersPage />} />
          </Route>

          {/* Phân hệ 3a: Kênh Nhân viên kiểm duyệt (UI 14 - UI 16) */}
          <Route
            path="/nhan-vien"
            element={
              <RequireAuth roles={['Staff']}>
                <DashboardLayout portalTitle="Kiểm duyệt viên" portalSubtitle="Thẩm định & An toàn" items={STAFF_NAV} />
              </RequireAuth>
            }
          >
            <Route index element={<StaffKpiPage />} />
            <Route path="kiem-duyet" element={<StaffModerationPage />} />
            <Route path="vi-pham" element={<StaffViolationsPage />} />
          </Route>

          {/* Phân hệ 3b: Kênh Quản trị viên (UI 17 - UI 19) */}
          <Route
            path="/admin"
            element={
              <RequireAuth roles={['Admin']}>
                <DashboardLayout portalTitle="Quản trị hệ thống" portalSubtitle="Tài chính & Phân quyền" items={ADMIN_NAV} />
              </RequireAuth>
            }
          >
            <Route index element={<AdminFinancePage />} />
            <Route path="tai-khoan" element={<AdminUsersPage />} />
            <Route path="don-hang" element={<AdminOrdersPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
