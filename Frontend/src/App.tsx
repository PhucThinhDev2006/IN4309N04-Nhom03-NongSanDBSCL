import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import type { UserRoleName } from './types/api';
import { StorefrontLayout } from './components/StorefrontLayout';
import { HomePage } from './pages/storefront/HomePage';
import { CatalogPage } from './pages/storefront/CatalogPage';
import { ProductDetailPage } from './pages/storefront/ProductDetailPage';
import { TraceQrPage } from './pages/storefront/TraceQrPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/storefront/AuthPages';
import { CartCheckoutPage } from './pages/storefront/CartCheckoutPage';
import { MyOrdersPage } from './pages/storefront/MyOrdersPage';
import { ProfileAndReportPage } from './pages/storefront/ProfileAndReportPage';

function RequireAuth({ roles, children }: { roles?: UserRoleName[]; children: ReactNode }) {
  const { session } = useAuth();
  if (!session) return <Navigate to="/dang-nhap" replace />;
  if (roles && !roles.includes(session.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function ComingNext({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="rounded-[24px] border border-hairline bg-surface p-8">
        <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
        <p className="mt-2 text-sm text-slate-muted">
          Phân hệ này sẽ được lắp hoàn chỉnh ở Mục 9.3 và 9.4 tiếp theo.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<StorefrontLayout />}>
            {/* UI 01 - UI 04: Công khai */}
            <Route path="/" element={<HomePage />} />
            <Route path="/san-pham" element={<CatalogPage />} />
            <Route path="/san-pham/:id" element={<ProductDetailPage />} />
            <Route path="/truy-xuat" element={<TraceQrPage />} />
            <Route path="/truy-xuat/:batchCode" element={<TraceQrPage />} />

            {/* UI 05 - UI 06: Xác thực */}
            <Route path="/dang-nhap" element={<LoginPage />} />
            <Route path="/dang-ky" element={<RegisterPage />} />
            <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />

            {/* UI 07 - UI 09: Khách hàng */}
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

            {/* Placeholder cho Đợt 2 (9.3) & Đợt 3 (9.4) */}
            <Route path="/htx/*" element={<RequireAuth roles={['Cooperative']}><ComingNext title="Kênh Hợp tác xã (Mục 9.3)" /></RequireAuth>} />
            <Route path="/nhan-vien/*" element={<RequireAuth roles={['Staff']}><ComingNext title="Kênh Nhân viên kiểm duyệt (Mục 9.4)" /></RequireAuth>} />
            <Route path="/admin/*" element={<RequireAuth roles={['Admin']}><ComingNext title="Kênh Quản trị viên (Mục 9.4)" /></RequireAuth>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
