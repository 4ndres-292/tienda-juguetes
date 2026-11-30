import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductDetailActions } from "@/features/products/components/ProductDetailActions";
import { ProductGallery } from "@/features/products/components/ProductGallery";
import { getActiveProductById } from "@/features/products/services/productService";
import { formatProductPrice, getProductAvailability } from "@/features/products/utils/productPresentation";
import { ReservationSummary } from "@/features/reservations/components/ReservationSummary";

type ProductDetailPageProps = {
  params: Promise<{ id: string }>;
};

async function ProductDetailContent({ params }: ProductDetailPageProps) {
  await connection();
  const { id } = await params;
  const product = await getActiveProductById(id);

  if (!product) {
    notFound();
  }

  const availability = getProductAvailability(product.stock);

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:items-start">
      <ProductGallery images={product.images} productName={product.name} />
      <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-secondary">{product.categoryName}</p>
        <h1 className="mt-2 text-3xl font-extrabold text-brand-primary sm:text-4xl">{product.name}</h1>
        <p className="mt-2 text-sm font-semibold text-brand-secondary">Código: {product.code}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-3xl font-extrabold text-brand-primary">{formatProductPrice(product.price)}</p>
          <span className={`rounded-full px-3 py-1 text-sm font-bold ${availability.isAvailable ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
            {availability.label}
          </span>
        </div>
        <p className="mt-6 whitespace-pre-line leading-7 text-brand-secondary">
          {product.description || "Este producto aún no tiene una descripción detallada."}
        </p>
        <p className="mt-5 text-sm text-brand-secondary">Stock disponible: <strong>{product.stock}</strong></p>
        <ProductDetailActions product={product} />
      </section>
    </div>
  );
}

function ProductDetailFallback() {
  return (
    <div className="mt-6 grid animate-pulse gap-8 lg:grid-cols-2">
      <div className="aspect-square rounded-3xl bg-white" />
      <div className="h-96 rounded-3xl bg-white" />
    </div>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <main className="min-h-screen bg-brand-cream px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="font-semibold text-brand-secondary hover:text-brand-primary">← Volver al catálogo</Link>
        <Suspense fallback={<ProductDetailFallback />}>
          <ProductDetailContent params={params} />
        </Suspense>
      </div>
      <ReservationSummary />
    </main>
  );
}
