import { useEffect, useRef } from "react";

export function BlendCursor() {
  const dotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const dot = dotRef.current;
    if (!dot) return;
    let x = 0, y = 0;
    const move = (e: MouseEvent) => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px, ${y}px)`; };
    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  return (
    <div
      ref={dotRef}
      className="fixed z-[999] size-4 rounded-full bg-brass mix-blend-multiply pointer-events-none -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 hidden md:block"
    />
  );
}
