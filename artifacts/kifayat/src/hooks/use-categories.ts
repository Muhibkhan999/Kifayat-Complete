import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface ApiCategory {
  _id: string;
  name: string;
  slug: string;
  productCount: number;
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      api.get<{ categories: ApiCategory[] }>("/products/categories"),
    staleTime: 120_000,
    select: (data) => {
      // Sort by productCount descending, skip "simple" and "variable" (WooCommerce artifacts)
      const skip = new Set(["simple", "variable"]);
      const cats = data.categories.filter((c) => !skip.has(c.slug));

      // Fetch product counts per category from the products endpoint
      return cats.sort((a, b) => a.name.localeCompare(b.name));
    },
  });
}
