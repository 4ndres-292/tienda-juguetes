import { CatalogFilters } from "@/features/products/components/CatalogFilters";
import { ProductCard } from "@/features/products/components/ProductCard";
import { ProductGrid } from "@/features/products/components/ProductGrid";
import { productCatalogFiltersSchema } from "@/features/products/schemas/productSchema";
import { getActiveCategories, getActiveProducts } from "@/features/products/services/productService";
import { connection } from "next/server";
import type { ProductListResult } from "@/features/products/types/product";

export function ProductListContent({ result, hasFilters = false }: { result: ProductListResult; hasFilters?: boolean }) {
  if (result.status === "error") {
    return (
      <div role="alert" className="rounded-2xl border border-red-200 bg-white p-8 text-center">
        <h3 className="text-lg font-bold text-brand-primary">No pudimos cargar el catálogo</h3>
        <p className="mt-2 text-brand-secondary">{result.message}</p>
      </div>
    );
  }

  if (result.products.length === 0) {
    return (
      <div className="rounded-2xl border border-brand-secondary/20 bg-white p-8 text-center">
        <h3 className="text-lg font-bold text-brand-primary">
          {hasFilters ? "No encontramos productos con estos filtros" : "Aún no hay productos disponibles"}
        </h3>
        <p className="mt-2 text-brand-secondary">
          {hasFilters ? "Prueba otra búsqueda, categoría o restablece los filtros." : "Vuelve pronto para descubrir nuevos juguetes."}
        </p>
      </div>
    );
  }

  return (
    <ProductGrid>
      {result.products.map((product) => <ProductCard key={product.id} product={product} />)}
    </ProductGrid>
  );
}

type ProductListProps = {
  searchParams: Promise<{ search?: string | string[]; category?: string | string[] }>;
};

export async function ProductList({ searchParams }: ProductListProps) {
  await connection();
  const query = await searchParams;
  const parsedFilters = productCatalogFiltersSchema.parse({
    search: typeof query.search === "string" ? query.search : "",
    category: typeof query.category === "string" ? query.category : "",
  });
  const categories = await getActiveCategories();
  const selectedCategory = categories.some((category) => category.slug === parsedFilters.category)
    ? parsedFilters.category
    : "";
  const filters = { search: parsedFilters.search, categorySlug: selectedCategory };
  const result = await getActiveProducts(undefined, filters);

  return (
    <>
      <CatalogFilters key={`${filters.search}:${selectedCategory}`} categories={categories} initialSearch={filters.search} selectedCategory={selectedCategory} />
      <ProductListContent result={result} hasFilters={Boolean(filters.search || filters.categorySlug)} />
    </>
  );
}
