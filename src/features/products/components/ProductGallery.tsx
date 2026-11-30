"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductImage } from "@/features/products/components/ProductImage";
import type { ProductImageRecord } from "@/features/products/types/product";

type ProductGalleryProps = {
  images: ProductImageRecord[];
  productName: string;
};

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedImage = images[selectedIndex] ?? null;

  function selectRelativeImage(offset: number): void {
    setSelectedIndex((currentIndex) => {
      const nextIndex = currentIndex + offset;
      return (nextIndex + images.length) % images.length;
    });
  }

  return (
    <section aria-label={`Galería de ${productName}`}>
      <div className="group relative aspect-square overflow-hidden rounded-3xl border border-brand-secondary/20 bg-white shadow-sm">
        <ProductImage imageUrl={selectedImage?.publicUrl ?? null} productName={productName} priority />
        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => selectRelativeImage(-1)}
              aria-label="Imagen anterior"
              className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-2xl font-bold text-brand-primary shadow-md hover:bg-white"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => selectRelativeImage(1)}
              aria-label="Imagen siguiente"
              className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-2xl font-bold text-brand-primary shadow-md hover:bg-white"
            >
              ›
            </button>
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="mt-4 grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`Ver imagen ${index + 1} de ${productName}`}
              aria-current={index === selectedIndex}
              className="relative aspect-square overflow-hidden rounded-xl border-2 border-transparent bg-white aria-current:border-brand-primary"
            >
              <Image src={image.publicUrl} alt="" fill sizes="96px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
