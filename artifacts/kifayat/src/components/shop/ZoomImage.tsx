import { useRef, useState } from "react";

export function ZoomImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [zoomed, setZoomed] = useState(false);

  function move(e: React.MouseEvent<HTMLDivElement>) {
    const rect = ref.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPos({ x, y });
  }

  return (
    <div
      ref={ref}
      className={`overflow-hidden cursor-zoom-in ${className}`}
      onMouseMove={move}
      onMouseEnter={() => setZoomed(true)}
      onMouseLeave={() => setZoomed(false)}
    >
      <img
        src={src}
        alt={alt}
        className="size-full object-cover transition-transform duration-300"
        style={zoomed ? { transformOrigin: `${pos.x}% ${pos.y}%`, transform: "scale(1.8)" } : {}}
      />
    </div>
  );
}
