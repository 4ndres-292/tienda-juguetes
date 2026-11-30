import { Suspense } from "react";
import Link from "next/link";
import { ProductList } from "@/features/products/components/ProductList";
import { ProductListSkeleton } from "@/features/products/components/ProductListSkeleton";
import { ReservationSummary } from "@/features/reservations/components/ReservationSummary";

type HomeProps = {
  searchParams: Promise<{ search?: string | string[]; category?: string | string[] }>;
};

export default function Home({ searchParams }: HomeProps) {
  return (
    <main className="min-h-screen bg-brand-cream pb-20">
      <header className="bg-brand-primary text-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex items-start justify-between gap-4">
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand-cream/80">
              Catálogo de juguetes
            </p>
            <Link
              href="/admin"
              className="rounded-full border border-brand-cream/40 px-4 py-2 text-sm font-semibold text-brand-cream transition hover:border-white hover:bg-white hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Administración
            </Link>
          </div>
          <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">
            Beetho
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-brand-cream sm:text-lg">
            Encuentra juguetes para compartir, imaginar y disfrutar.
          </p>
        </div>
      </header>

      <section
        aria-labelledby="catalog-title"
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <div className="mb-6">
          <h2 id="catalog-title" className="text-2xl font-bold sm:text-3xl">
            Nuestros juguetes
          </h2>
          <p className="mt-2 text-brand-secondary">
            Explora los productos disponibles en nuestro catálogo.
          </p>
        </div>

        <Suspense fallback={<ProductListSkeleton />}>
          <ProductList searchParams={searchParams} />
        </Suspense>
      </section>
      <ReservationSummary />
    </main>
  );
}
