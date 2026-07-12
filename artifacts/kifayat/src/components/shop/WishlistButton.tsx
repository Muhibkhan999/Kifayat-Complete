import { Heart } from "lucide-react";
import { useAuth } from "@/lib/auth-store";
import { toast } from "sonner";
import { Link } from "wouter";

export function WishlistButton({ productId, className = "" }: { productId: string; className?: string }) {
  const { user } = useAuth();

  function click() {
    if (!user) { toast.error("Sign in to use wishlist."); return; }
    toast.info("Wishlist feature coming soon.");
  }

  if (!user) {
    return (
      <Link href="/auth" className={`inline-flex items-center justify-center gap-2 ${className}`}>
        <Heart className="size-3.5" strokeWidth={1.5} /> Sign in to save
      </Link>
    );
  }

  return (
    <button onClick={click} className={`inline-flex items-center justify-center gap-2 ${className}`}>
      <Heart className="size-3.5" strokeWidth={1.5} /> Save to wishlist
    </button>
  );
}
