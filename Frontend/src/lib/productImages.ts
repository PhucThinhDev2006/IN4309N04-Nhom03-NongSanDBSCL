/**
 * Bản đồ ảnh chuẩn theo từng thư mục sản phẩm:
 * - Ảnh Hero Trang chủ: Frontend/public/images/trang-chu.jpg
 * - Ảnh từng sản phẩm (4 ảnh/thư mục): Frontend/public/images/products/<slug>/1.jpg .. 4.jpg
 */
export const HERO_IMAGE = '/images/trang-chu.jpg';

/** Tạo tên thư mục không dấu khớp 100% với scripts/download_pexels_products.py */
export function slugifyProduct(name: string): string {
  return name
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function hasDedicatedPhoto(_productName: string): boolean {
  return true;
}

export function getProductImage(productName: string): string {
  return `/images/products/${slugifyProduct(productName)}/1.jpg`;
}

export function getProductFallbackImage(_productName: string): string | undefined {
  return undefined;
}

export interface GallerySlide {
  src: string;
  fallbackSrc?: string;
  caption: string;
}

export function getProductGallery(productName: string): GallerySlide[] {
  const slug = slugifyProduct(productName);
  return [
    { src: `/images/products/${slug}/1.jpg`, caption: `${productName} — Ảnh 1` },
    { src: `/images/products/${slug}/2.jpg`, caption: `${productName} — Ảnh 2` },
    { src: `/images/products/${slug}/3.jpg`, caption: `${productName} — Ảnh 3` },
    { src: `/images/products/${slug}/4.jpg`, caption: `${productName} — Ảnh 4` },
  ];
}
