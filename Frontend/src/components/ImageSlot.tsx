import { useEffect, useState } from 'react';
import { ImagePlus } from 'lucide-react';

interface Props {
  src: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
}

/**
 * Khung ảnh thông minh 2 tầng:
 * 1. Ưu tiên hiển thị ảnh riêng của từng sản phẩm (/images/products/<slug>/1..4.jpg tải từ Pexels ở local).
 * 2. Nếu chưa tải (hoặc chạy trên Vercel vì thư mục products nằm trong .gitignore), tự chuyển mượt sang fallbackSrc.
 */
export function ImageSlot({ src, fallbackSrc, alt, className = 'h-48 w-full' }: Props) {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    setCurrentSrc(src);
    setMissing(false);
  }, [src]);

  const handleError = () => {
    if (fallbackSrc && currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc);
    } else {
      setMissing(true);
    }
  };

  if (missing) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-primary-soft via-emerald-50 to-mist px-4 text-center ${className}`}
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-primary shadow-xs">
          <ImagePlus className="h-5 w-5" />
        </div>
        <p className="mt-2 line-clamp-1 text-xs font-semibold text-primary">{alt}</p>
        <p className="mt-0.5 font-mono text-[11px] text-slate-muted">{src}</p>
      </div>
    );
  }

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading="lazy"
      onError={handleError}
      className={`object-cover ${className}`}
    />
  );
}
