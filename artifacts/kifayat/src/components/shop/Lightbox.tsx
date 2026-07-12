import { useEffect } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export function Lightbox({ images, index, onClose, onIndex }: { images: string[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") onIndex(Math.max(0, index - 1));
      if (e.key === "ArrowRight") onIndex(Math.min(images.length - 1, index + 1));
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [index, images.length, onClose, onIndex]);

  return (
    <div className="fixed inset-0 z-[200] bg-coal/95 flex items-center justify-center" onClick={onClose}>
      <button className="absolute top-4 right-4 size-10 grid place-items-center text-bone hover:text-brass transition" onClick={onClose}>
        <X className="size-6" strokeWidth={1.4} />
      </button>
      {index > 0 && (
        <button className="absolute left-4 size-12 grid place-items-center text-bone hover:text-brass transition" onClick={(e) => { e.stopPropagation(); onIndex(index - 1); }}>
          <ChevronLeft className="size-8" strokeWidth={1.2} />
        </button>
      )}
      {index < images.length - 1 && (
        <button className="absolute right-4 size-12 grid place-items-center text-bone hover:text-brass transition" onClick={(e) => { e.stopPropagation(); onIndex(index + 1); }}>
          <ChevronRight className="size-8" strokeWidth={1.2} />
        </button>
      )}
      <AnimatePresence mode="wait">
        <motion.img
          key={index}
          src={images[index]}
          alt=""
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.97 }}
          transition={{ duration: 0.25 }}
          className="max-h-[90vh] max-w-[90vw] object-contain"
          onClick={(e) => e.stopPropagation()}
        />
      </AnimatePresence>
      <div className="absolute bottom-4 flex gap-2">
        {images.map((_, i) => (
          <button key={i} onClick={(e) => { e.stopPropagation(); onIndex(i); }}
            className={`size-1.5 rounded-full transition ${i === index ? "bg-brass" : "bg-bone/40"}`} />
        ))}
      </div>
    </div>
  );
}
