export function flyToCart(from: { x: number; y: number }) {
  window.dispatchEvent(new CustomEvent("fly-to-cart", { detail: from }));
}
