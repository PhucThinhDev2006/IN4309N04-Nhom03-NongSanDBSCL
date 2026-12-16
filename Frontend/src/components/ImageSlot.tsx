import { useState } from 'react';
import { ImagePlus } from 'lucide-react';

interface Props {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Khung ảnh thông minh: tự hiển thị ảnh thật khi có file trong Frontend/public/images/,
 * và hiện khung chờ gọn đẹp ghi rõ tên file cần bỏ vào nếu em chưa thêm ảnh.
 */
export function ImageSlot({ src, alt, className = 'h-48 w-full' }: Props) {
  const [missing, setMissing] = useState(false);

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
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setMissing(true)}
      className={`object-cover ${className}`}
    />
  );
}
