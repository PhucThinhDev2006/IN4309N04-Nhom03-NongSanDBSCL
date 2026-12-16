import { useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { GallerySlide } from '../lib/productImages';
import { motionTokens } from '../lib/motionTokens';
import { ImageSlot } from './ImageSlot';

interface Props {
  slides: GallerySlide[];
  productName: string;
}

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 120 : -120, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -120 : 120, opacity: 0 }),
};

/**
 * Bộ trượt ảnh sản phẩm (UI 03): hỗ trợ bấm mũi tên, kéo/vuốt ngang (swipe) và chọn thumbnail.
 */
export function ProductGallery({ slides, productName }: Props) {
  const [[index, direction], setState] = useState<[number, number]>([0, 0]);

  const goTo = (nextIdx: number) => {
    const safeIdx = (nextIdx + slides.length) % slides.length;
    const dir = nextIdx >= index ? 1 : -1;
    setState([safeIdx, dir]);
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -50) goTo(index + 1);
    else if (info.offset.x > 50) goTo(index - 1);
  };

  const current = slides[index];

  return (
    <div className="space-y-3">
      {/* Khung ảnh chính có hiệu ứng trượt mượt + kéo vuốt */}
      <div className="group relative overflow-hidden rounded-2xl border border-hairline bg-canvas">
        <div className="relative h-[300px] w-full overflow-hidden sm:h-[400px]">
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={current.src + index}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={motionTokens.spring.smooth}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={handleDragEnd}
              className="absolute inset-0 cursor-grab active:cursor-grabbing"
            >
              <ImageSlot src={current.src} fallbackSrc={current.fallbackSrc} alt={current.caption} className="h-full w-full" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Nút Trái / Phải */}
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          aria-label="Ảnh trước"
          className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/85 text-ink shadow-md backdrop-blur-sm transition hover:bg-white hover:text-primary"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          aria-label="Ảnh tiếp theo"
          className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/85 text-ink shadow-md backdrop-blur-sm transition hover:bg-white hover:text-primary"
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Bộ đếm & Chú thích góc dưới */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <span className="truncate rounded-lg bg-ink/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
            {current.caption}
          </span>
          <span className="shrink-0 rounded-lg bg-ink/65 px-2.5 py-1 font-mono text-[11px] font-semibold text-white tabular-nums backdrop-blur-xs">
            {index + 1} / {slides.length}
          </span>
        </div>
      </div>

      {/* Hàng ảnh thu nhỏ (Thumbnails) */}
      <div className="grid grid-cols-4 gap-2.5">
        {slides.map((s, i) => {
          const active = i === index;
          return (
            <button
              key={s.src + i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Xem ảnh ${i + 1} của ${productName}`}
              className={`overflow-hidden rounded-xl border-2 transition ${
                active
                  ? 'border-primary ring-2 ring-primary/20'
                  : 'border-hairline opacity-75 hover:border-primary/40 hover:opacity-100'
              }`}
            >
              <ImageSlot src={s.src} fallbackSrc={s.fallbackSrc} alt={`Ảnh ${i + 1}`} className="h-16 w-full sm:h-20" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
