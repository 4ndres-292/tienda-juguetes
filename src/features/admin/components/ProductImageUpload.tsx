"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { maxProductImages } from "@/features/products/schemas/productGallerySchema";
import { productImageConfig } from "@/features/products/schemas/productImageSchema";
import type { ProductImageRecord } from "@/features/products/types/product";

type ProductImageUploadProps = {
  currentImageUrl?: string | null;
  existingImages?: ProductImageRecord[];
  legacyImagePath?: string | null;
  errorMessages?: string[];
};

type ClientGalleryEntry = {
  id: string;
  kind: "existing" | "new";
  publicUrl: string;
  storagePath?: string;
  fileIndex?: number;
};

function createInitialEntries(
  existingImages: ProductImageRecord[],
  currentImageUrl: string | null,
  legacyImagePath: string | null,
): ClientGalleryEntry[] {
  if (existingImages.length > 0) {
    return existingImages.map((image) => ({
      id: image.id,
      kind: "existing",
      publicUrl: image.publicUrl,
      storagePath: image.storagePath,
    }));
  }

  return currentImageUrl && legacyImagePath
    ? [{ id: "legacy", kind: "existing", publicUrl: currentImageUrl, storagePath: legacyImagePath }]
    : [];
}

function fileFingerprint(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`;
}

export function ProductImageUpload({
  currentImageUrl = null,
  existingImages = [],
  legacyImagePath = null,
  errorMessages = [],
}: ProductImageUploadProps) {
  const initialEntries = createInitialEntries(existingImages, currentImageUrl, legacyImagePath);
  const initialPrimaryId = existingImages.find((image) => image.isPrimary)?.id
    ?? initialEntries[0]?.id
    ?? null;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedFilesRef = useRef<File[]>([]);
  const blobUrlsRef = useRef<string[]>([]);
  const [entries, setEntries] = useState<ClientGalleryEntry[]>(initialEntries);
  const [primaryId, setPrimaryId] = useState<string | null>(initialPrimaryId);
  const [changed, setChanged] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  useEffect(() => () => {
    blobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function handleFiles(event: React.ChangeEvent<HTMLInputElement>): void {
    const candidates = Array.from(event.target.files ?? []);
    const currentFingerprints = new Set(selectedFilesRef.current.map(fileFingerprint));
    const acceptedFiles: File[] = [];

    for (const file of candidates) {
      if (!productImageConfig.allowedMimeTypes.includes(
        file.type as (typeof productImageConfig.allowedMimeTypes)[number],
      )) {
        setClientError("Usa únicamente imágenes JPEG, PNG o WebP.");
        return;
      }
      if (file.size > productImageConfig.maxBytes) {
        setClientError("Cada imagen debe pesar como máximo 2 MB.");
        return;
      }
      if (currentFingerprints.has(fileFingerprint(file))) {
        setClientError("No agregues el mismo archivo más de una vez.");
        return;
      }
      acceptedFiles.push(file);
      currentFingerprints.add(fileFingerprint(file));
    }

    if (entries.length + acceptedFiles.length > maxProductImages) {
      setClientError(`Puedes guardar hasta ${maxProductImages} fotografías.`);
      return;
    }

    const startIndex = selectedFilesRef.current.length;
    const newEntries = acceptedFiles.map((file, index): ClientGalleryEntry => {
      const publicUrl = URL.createObjectURL(file);
      blobUrlsRef.current.push(publicUrl);
      return {
        id: crypto.randomUUID(),
        kind: "new",
        fileIndex: startIndex + index,
        publicUrl,
      };
    });
    const nextFiles = [...selectedFilesRef.current, ...acceptedFiles];

    selectedFilesRef.current = nextFiles;
    setEntries((current) => [...current, ...newEntries]);
    setPrimaryId((current) => current ?? newEntries[0]?.id ?? null);
    setChanged(true);
    setClientError(null);

    if (fileInputRef.current && typeof DataTransfer !== "undefined") {
      const transfer = new DataTransfer();
      nextFiles.forEach((file) => transfer.items.add(file));
      fileInputRef.current.files = transfer.files;
    }
  }

  function moveEntry(index: number, offset: number): void {
    const targetIndex = index + offset;

    if (targetIndex < 0 || targetIndex >= entries.length) return;

    setEntries((current) => {
      const next = [...current];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    });
    setChanged(true);
  }

  function removeEntry(entryId: string): void {
    const nextEntries = entries.filter((entry) => entry.id !== entryId);
    const removedEntry = entries.find((entry) => entry.id === entryId);

    if (removedEntry?.kind === "new") URL.revokeObjectURL(removedEntry.publicUrl);
    setEntries(nextEntries);
    setPrimaryId((current) => current === entryId ? nextEntries[0]?.id ?? null : current);
    setChanged(true);
  }

  const serializedState = JSON.stringify({
    changed,
    primaryId,
    entries: entries.map((entry) => entry.kind === "existing"
      ? { id: entry.id, kind: entry.kind, storagePath: entry.storagePath, publicUrl: entry.publicUrl }
      : { id: entry.id, kind: entry.kind, fileIndex: entry.fileIndex }),
  });

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-brand-primary">Fotografías</h2>
          <p className="mt-1 text-xs text-brand-secondary">Hasta cinco imágenes. Marca una como principal.</p>
        </div>
        <label className="cursor-pointer rounded-full bg-brand-primary px-4 py-2 text-sm font-semibold text-white hover:bg-brand-secondary">
          Agregar fotografías
          <input ref={fileInputRef} name="images" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={handleFiles} className="sr-only" />
        </label>
      </div>
      <input type="hidden" name="galleryState" value={serializedState} />

      {entries.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-brand-secondary/30 bg-brand-cream p-7 text-center text-sm text-brand-secondary">
          Este producto todavía no tiene fotografías.
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry, index) => (
            <article key={entry.id} className={`rounded-2xl border bg-brand-cream p-3 ${entry.id === primaryId ? "border-brand-primary ring-2 ring-brand-secondary/20" : "border-brand-secondary/20"}`}>
              <div className="relative aspect-square overflow-hidden rounded-xl bg-white">
                <Image src={entry.publicUrl} alt={`Vista previa ${index + 1}`} fill unoptimized={entry.kind === "new"} className="object-contain p-2" />
                {entry.id === primaryId ? <span className="absolute left-2 top-2 rounded-full bg-brand-primary px-2 py-1 text-xs font-bold text-white">Principal</span> : null}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <button type="button" onClick={() => { setPrimaryId(entry.id); setChanged(true); }} className="col-span-2 rounded-lg border border-brand-secondary/30 px-2 py-2 font-semibold text-brand-primary">Usar como principal</button>
                <button type="button" onClick={() => moveEntry(index, -1)} disabled={index === 0} className="rounded-lg border border-brand-secondary/30 px-2 py-2 disabled:opacity-40">← Anterior</button>
                <button type="button" onClick={() => moveEntry(index, 1)} disabled={index === entries.length - 1} className="rounded-lg border border-brand-secondary/30 px-2 py-2 disabled:opacity-40">Siguiente →</button>
                <button type="button" onClick={() => removeEntry(entry.id)} className="col-span-2 rounded-lg bg-red-50 px-2 py-2 font-semibold text-red-700">Quitar de la galería</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {[clientError, ...errorMessages].filter(Boolean).map((message) => (
        <p key={message} className="mt-2 text-sm text-red-700">{message}</p>
      ))}
    </section>
  );
}
