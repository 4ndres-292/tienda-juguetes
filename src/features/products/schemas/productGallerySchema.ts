import { z } from "zod";

export const maxProductImages = 5;

const existingGalleryEntrySchema = z.object({
  id: z.string().min(1),
  kind: z.literal("existing"),
  storagePath: z.string().min(1),
  publicUrl: z.url(),
});

const newGalleryEntrySchema = z.object({
  id: z.string().min(1),
  kind: z.literal("new"),
  fileIndex: z.number().int().nonnegative(),
});

export const productGalleryStateSchema = z.object({
  changed: z.boolean(),
  entries: z.array(z.discriminatedUnion("kind", [
    existingGalleryEntrySchema,
    newGalleryEntrySchema,
  ])).max(maxProductImages, `Puedes guardar hasta ${maxProductImages} fotografías`),
  primaryId: z.string().nullable(),
}).superRefine((state, context) => {
  const entryIds = state.entries.map((entry) => entry.id);
  const newFileIndexes = state.entries
    .filter((entry) => entry.kind === "new")
    .map((entry) => entry.fileIndex);

  if (new Set(entryIds).size !== entryIds.length) {
    context.addIssue({ code: "custom", message: "La galería contiene imágenes duplicadas" });
  }

  if (new Set(newFileIndexes).size !== newFileIndexes.length) {
    context.addIssue({ code: "custom", message: "La selección de archivos no es válida" });
  }

  if (state.entries.length > 0 && !entryIds.includes(state.primaryId ?? "")) {
    context.addIssue({ code: "custom", path: ["primaryId"], message: "Selecciona una imagen principal" });
  }

  if (state.entries.length === 0 && state.primaryId !== null) {
    context.addIssue({ code: "custom", path: ["primaryId"], message: "La imagen principal no es válida" });
  }
});

export type ProductGalleryState = z.infer<typeof productGalleryStateSchema>;

export const productImageRowSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  product_id: z.union([z.string(), z.number()]).transform(String),
  storage_path: z.string().min(1),
  public_url: z.url(),
  sort_order: z.coerce.number().int().min(0).max(maxProductImages - 1),
  is_primary: z.boolean(),
});

export const productImageRowsSchema = z.array(productImageRowSchema);
