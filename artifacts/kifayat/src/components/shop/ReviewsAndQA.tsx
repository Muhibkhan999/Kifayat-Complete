import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type ApiReview } from "@/lib/api";
import { useAuth } from "@/lib/auth-store";
import { useState } from "react";
import { toast } from "sonner";
import { Star } from "lucide-react";

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <button key={s} type="button" onClick={() => onChange?.(s)} className={`${onChange ? "cursor-pointer" : "cursor-default"}`}>
          <Star className={`size-4 ${s <= value ? "fill-brass text-brass" : "text-coal/20"}`} strokeWidth={1.2} />
        </button>
      ))}
    </div>
  );
}

export function ReviewsSection({ productId, fallbackRating = 0, fallbackCount = 0 }: { productId: string; fallbackRating?: number; fallbackCount?: number }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["reviews", productId],
    queryFn: () => api.get<{ reviews: ApiReview[]; avgRating: number; totalReviews: number }>(`/reviews/${productId}`),
    staleTime: 60_000,
  });

  const submit = useMutation({
    mutationFn: () => api.post("/reviews", { productId, rating, comment }),
    onSuccess: () => {
      toast.success("Review submitted!");
      setComment("");
      setRating(5);
      qc.invalidateQueries({ queryKey: ["reviews", productId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reviews = data?.reviews || [];
  const avg = data?.avgRating || fallbackRating;
  const total = data?.totalReviews || fallbackCount;

  return (
    <section className="bg-bone border-t border-coal/10 py-20 lg:py-28">
      <div className="max-w-[1600px] mx-auto px-5 lg:px-10">
        <div className="flex items-end justify-between mb-12">
          <div>
            <p className="eyebrow text-coal/50 mb-3">§ The Ledger</p>
            <h2 className="font-display italic text-4xl lg:text-6xl">Reviews<span className="text-brass">.</span></h2>
          </div>
          <div className="text-right">
            <p className="font-display italic text-4xl">{avg.toFixed(1)} ★</p>
            <p className="eyebrow text-coal/50 mt-1">{total} reviews</p>
          </div>
        </div>

        {user && (
          <form onSubmit={(e) => { e.preventDefault(); submit.mutate(); }} className="mb-12 bg-paper border border-coal/10 p-6 lg:p-8 space-y-4 max-w-xl">
            <p className="eyebrow text-coal/50">Write a review</p>
            <StarRating value={rating} onChange={setRating} />
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="Your thoughts…"
              className="w-full bg-transparent border border-coal/15 p-3 text-sm outline-none focus:border-coal resize-none"
            />
            <button type="submit" disabled={submit.isPending} className="eyebrow bg-coal text-bone px-6 py-3 hover:bg-brass hover:text-coal transition disabled:opacity-60">
              {submit.isPending ? "Submitting…" : "Submit review"}
            </button>
          </form>
        )}

        {isLoading ? (
          <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => (<div key={i} className="h-20 bg-paper animate-pulse" />))}</div>
        ) : reviews.length === 0 ? (
          <p className="text-coal/50 text-sm">No reviews yet. Be the first!</p>
        ) : (
          <div className="space-y-6">
            {reviews.map((r) => (
              <div key={r._id} className="border-b border-coal/10 pb-6">
                <div className="flex items-center gap-3 mb-2">
                  <StarRating value={r.rating} />
                  <span className="font-display italic text-lg">{r.user.name}</span>
                  <span className="eyebrow text-coal/40 ml-auto">{new Date(r.createdAt).toLocaleDateString("en-PK")}</span>
                </div>
                {r.comment && <p className="text-coal/70 text-sm">{r.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function QASection({ productId }: { productId: string }) {
  return null; // Placeholder — backend Q&A model not yet implemented
}
