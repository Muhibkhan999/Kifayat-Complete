import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function FlyToCart() {
  const [dots, setDots] = useState<Array<{ id: number; x: number; y: number }>>([]);
  let nextId = 0;

  useEffect(() => {
    const handler = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      const id = ++nextId;
      setDots((d) => [...d, { id, x, y }]);
      setTimeout(() => setDots((d) => d.filter((dot) => dot.id !== id)), 800);
    };
    window.addEventListener("fly-to-cart", handler);
    return () => window.removeEventListener("fly-to-cart", handler);
  }, []);

  return (
    <AnimatePresence>
      {dots.map((dot) => (
        <motion.div
          key={dot.id}
          className="fixed z-[200] size-3 rounded-full bg-brass pointer-events-none"
          style={{ left: dot.x, top: dot.y }}
          initial={{ scale: 1, opacity: 1 }}
          animate={{ scale: 0, opacity: 0, x: 200, y: -300 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </AnimatePresence>
  );
}
