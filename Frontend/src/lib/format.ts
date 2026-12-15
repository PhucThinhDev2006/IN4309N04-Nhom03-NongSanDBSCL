export const MEKONG_PROVINCES = [
  { id: 1, key: 'CanTho', label: 'Cần Thơ' },
  { id: 2, key: 'AnGiang', label: 'An Giang' },
  { id: 3, key: 'BacLieu', label: 'Bạc Liêu' },
  { id: 4, key: 'BenTre', label: 'Bến Tre' },
  { id: 5, key: 'CaMau', label: 'Cà Mau' },
  { id: 6, key: 'DongThap', label: 'Đồng Tháp' },
  { id: 7, key: 'HauGiang', label: 'Hậu Giang' },
  { id: 8, key: 'KienGiang', label: 'Kiên Giang' },
  { id: 9, key: 'LongAn', label: 'Long An' },
  { id: 10, key: 'SocTrang', label: 'Sóc Trăng' },
  { id: 11, key: 'TienGiang', label: 'Tiền Giang' },
  { id: 12, key: 'TraVinh', label: 'Trà Vinh' },
  { id: 13, key: 'VinhLong', label: 'Vĩnh Long' },
] as const;

export const CERT_TYPES = [
  { id: 1, key: 'VietGAP', label: 'VietGAP' },
  { id: 2, key: 'GlobalGAP', label: 'GlobalGAP' },
  { id: 3, key: 'OCOP', label: 'OCOP' },
  { id: 4, key: 'Organic', label: 'Hữu cơ' },
] as const;

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' đ';
}

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatProvince(raw: string): string {
  return MEKONG_PROVINCES.find((p) => p.key === raw || String(p.id) === raw)?.label ?? raw;
}

export function formatCert(raw?: string | null): string {
  if (!raw) return 'Chưa cập nhật';
  return CERT_TYPES.find((c) => c.key === raw || String(c.id) === raw)?.label ?? raw;
}

export const ORDER_STATUS_META: Record<string, { label: string; tone: string }> = {
  Pending: { label: 'Chờ xác nhận', tone: 'bg-amber-soft text-amber-warn border-amber-200' },
  Confirmed: { label: 'Đã xác nhận', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  Shipping: { label: 'Đang giao hàng', tone: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  Completed: { label: 'Hoàn thành', tone: 'bg-primary-soft text-primary border-emerald-200' },
  Cancelled: { label: 'Đã hủy', tone: 'bg-mist text-slate-muted border-hairline' },
};

export const ACTIVITY_TYPES = [
  { id: 1, key: 'Planting', label: 'Gieo trồng / Xuống giống' },
  { id: 2, key: 'Watering', label: 'Tưới tiêu & chăm sóc vườn' },
  { id: 3, key: 'Fertilizing', label: 'Bón phân hữu cơ / vi sinh' },
  { id: 4, key: 'Pesticide', label: 'Phun thuốc bảo vệ thực vật' },
  { id: 5, key: 'Inspection', label: 'Kiểm tra chất lượng định kỳ' },
  { id: 6, key: 'Other', label: 'Hoạt động canh tác khác' },
] as const;

export const ACTIVITY_LABELS: Record<string, string> = Object.fromEntries(
  ACTIVITY_TYPES.map((a) => [a.key, a.label])
);

export const BATCH_STATUS_META: Record<string, { label: string; tone: string }> = {
  Draft: { label: 'Bản nháp', tone: 'bg-mist text-slate-muted border-hairline' },
  Growing: { label: 'Đang canh tác', tone: 'bg-amber-soft text-amber-warn border-amber-200' },
  Sealed: { label: 'Đã chốt sổ & có QR', tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  OnSale: { label: 'Đang mở bán', tone: 'bg-primary-soft text-primary border-emerald-200' },
  SoldOut: { label: 'Đã bán hết', tone: 'bg-mist text-ink border-hairline' },
  Recalled: { label: 'Đã thu hồi khẩn cấp', tone: 'bg-recall-soft text-recall border-red-200' },
};

export function roleHomePath(role?: string): string {
  switch (role) {
    case 'Cooperative':
      return '/htx';
    case 'Staff':
      return '/nhan-vien';
    case 'Admin':
      return '/admin';
    default:
      return '/';
  }
}
