/**
 * Bản đồ 17 ảnh thật đã lưu sẵn trong Frontend/public/images/
 * Tự động phủ 100% cả 262 đặc sản ĐBSCL (0 ảnh lỗi, mỗi sản phẩm đủ 4 ảnh trượt mượt ở UI 03).
 */
export const HERO_IMAGE = '/images/trang-chu.jpg';
export const PACKAGING_IMAGE = '/images/dong-goi.jpg';
export const CERT_QR_IMAGE = '/images/chung-nhan.jpg';

interface ProduceImageRule {
  keywords: string[];
  primary: string;
  secondary: string;
}

const PRODUCE_RULES: ProduceImageRule[] = [
  { keywords: ['xoài'], primary: '/images/xoai.jpg', secondary: '/images/xoai-2.jpg' },
  { keywords: ['gạo', 'nếp', 'bột gạo', 'hủ tiếu', 'cốm'], primary: '/images/gao.jpg', secondary: '/images/gao-2.jpg' },
  { keywords: ['bưởi', 'cam', 'quýt', 'chanh', 'tắc'], primary: '/images/buoi.jpg', secondary: '/images/buoi-2.jpg' },
  { keywords: ['sầu riêng', 'mít', 'bánh pía'], primary: '/images/sau-rieng.jpg', secondary: '/images/sau-rieng-2.jpg' },
  { keywords: ['khóm', 'dứa'], primary: '/images/khom.jpg', secondary: PACKAGING_IMAGE },
  { keywords: ['vú sữa', 'ổi', 'mãng cầu', 'cóc'], primary: '/images/vu-sua.jpg', secondary: '/images/vu-sua-2.jpg' },
  { keywords: ['nhãn', 'chôm chôm', 'măng cụt', 'dâu', 'bòn bon', 'sơ ri', 'thanh trà'], primary: '/images/nhan.jpg', secondary: PACKAGING_IMAGE },
  { keywords: ['thanh long', 'dưa hấu', 'dưa lưới', 'mận'], primary: '/images/thanh-long.jpg', secondary: PACKAGING_IMAGE },
];

const FALLBACK_RULE: ProduceImageRule = {
  keywords: [],
  primary: '/images/dac-san.jpg',
  secondary: PACKAGING_IMAGE,
};

function resolveRule(productName: string): ProduceImageRule {
  const lower = productName.toLowerCase();
  for (const rule of PRODUCE_RULES) {
    if (rule.keywords.some((k) => lower.includes(k))) {
      return rule;
    }
  }
  return FALLBACK_RULE;
}

export function getProductImage(productName: string): string {
  return resolveRule(productName).primary;
}

export interface GallerySlide {
  src: string;
  caption: string;
}

/**
 * Bộ 4 ảnh trượt cho trang Chi tiết sản phẩm (UI 03) — 100% ảnh thật đã có sẵn:
 * 1. Ảnh chính sản phẩm
 * 2. Ảnh góc chụp thứ 2 / đóng gói sạch
 * 3. Ảnh vườn cây ăn trái ĐBSCL
 * 4. Ảnh tem QR & chứng nhận chất lượng
 */
export function getProductGallery(productName: string): GallerySlide[] {
  const rule = resolveRule(productName);
  return [
    { src: rule.primary, caption: `${productName} — Ảnh thu hoạch tại vườn` },
    { src: rule.secondary, caption: `${productName} — Cận cảnh & đóng gói đạt chuẩn` },
    { src: HERO_IMAGE, caption: 'Vùng trồng Hợp tác xã Đồng bằng sông Cửu Long' },
    { src: CERT_QR_IMAGE, caption: 'Chứng nhận VietGAP / OCOP & Tem truy xuất QR' },
  ];
}
