import type { ProductCatalogFilters } from "@/features/products/types/product";

export function buildCatalogUrl(filters: ProductCatalogFilters): string {
  const params = new URLSearchParams();

  if (filters.search) params.set("search", filters.search);
  if (filters.categorySlug) params.set("category", filters.categorySlug);

  const query = params.toString();
  return query ? `/?${query}` : "/";
}
