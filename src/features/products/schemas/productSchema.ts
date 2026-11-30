import { z } from "zod";
import type { Product, ProductDetail, PublicCategory } from "@/features/products/types/product";
import { productImageRowsSchema } from "@/features/products/schemas/productGallerySchema";

const databaseIdSchema = z
  .union([z.string().min(1), z.number().int().nonnegative()])
  .transform(String);

const databaseNumberSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() !== "" ? Number(value) : value),
  z.number().nonnegative().finite(),
);

const imageUrlSchema = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().url().nullable(),
);

export const productRowSchema = z.object({
  id: databaseIdSchema,
  code: z.string().trim().min(1),
  category_id: databaseIdSchema,
  name: z.string().trim().min(1),
  description: z.string().trim().nullable(),
  price: databaseNumberSchema,
  stock: databaseNumberSchema.pipe(z.number().int()),
  image_url: imageUrlSchema,
  is_active: z.boolean(),
});

export const productRowsSchema = z.array(productRowSchema);

const productDetailRowSchema = productRowSchema.extend({
  categories: z.object({
    name: z.string().trim().min(1),
    slug: z.string().trim().min(1),
  }),
  product_images: productImageRowsSchema,
});

export function transformProductRows(rows: unknown): Product[] {
  const parsedRows = productRowsSchema.parse(rows);

  return parsedRows.map((row) => ({
    id: row.id,
    code: row.code,
    categoryId: row.category_id,
    name: row.name,
    description: row.description || null,
    price: row.price,
    stock: row.stock,
    imageUrl: row.image_url,
    isActive: row.is_active,
  }));
}

export function transformProductDetailRow(row: unknown): ProductDetail {
  const parsedRow = productDetailRowSchema.parse(row);
  const [product] = transformProductRows([parsedRow]);
  const galleryImages = parsedRow.product_images.map((image) => ({
    id: image.id,
    productId: image.product_id,
    storagePath: image.storage_path,
    publicUrl: image.public_url,
    sortOrder: image.sort_order,
    isPrimary: image.is_primary,
  }));
  const fallbackImages = product.imageUrl && galleryImages.length === 0
    ? [{
        id: `legacy-${product.id}`,
        productId: product.id,
        storagePath: "",
        publicUrl: product.imageUrl,
        sortOrder: 0,
        isPrimary: true,
      }]
    : [];

  return {
    ...product,
    categoryName: parsedRow.categories.name,
    categorySlug: parsedRow.categories.slug,
    images: galleryImages.length > 0 ? galleryImages : fallbackImages,
  };
}

export const categoryRowSchema = z.object({
  id: databaseIdSchema,
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  code_prefix: z.string().trim().regex(/^[A-Z]{2,5}$/),
});

export const publicCategoryRowSchema = categoryRowSchema.pick({ id: true, name: true, slug: true });

export const productCatalogFiltersSchema = z.object({
  search: z
    .string()
    .trim()
    .max(80)
    .transform((value) => value.replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim())
    .catch(""),
  category: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .catch(""),
});

export const productFormSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre del producto").max(120),
  description: z
    .string()
    .trim()
    .max(500, "La descripción es demasiado extensa")
    .transform((value) => value || null),
  price: z.coerce.number().positive("El precio debe ser mayor que cero"),
  stock: z.coerce.number().int("El stock debe ser entero").nonnegative("El stock no puede ser negativo"),
  categoryId: databaseIdSchema,
  isActive: z.preprocess((value) => value === "on" || value === true, z.boolean()),
});

export function transformCategoryRows(rows: unknown) {
  return z.array(categoryRowSchema).parse(rows).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    codePrefix: row.code_prefix,
  }));
}

export function transformPublicCategoryRows(rows: unknown): PublicCategory[] {
  return z.array(publicCategoryRowSchema).parse(rows).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
  }));
}
