import { z } from "zod";
import type { AdminCategory } from "@/features/categories/types/category";

const databaseIdSchema = z
  .union([z.string().min(1), z.number().int().positive()])
  .transform(String);

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Ingresa el nombre de la categoría").max(80),
  slug: z
    .string()
    .trim()
    .min(2, "Ingresa el slug de la categoría")
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Usa minúsculas, números y guiones simples"),
  codePrefix: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}$/, "El prefijo debe contener entre 2 y 5 letras"),
  description: z
    .string()
    .trim()
    .max(500, "La descripción es demasiado extensa")
    .transform((value) => value || null),
  isActive: z.preprocess((value) => value === true || value === "on", z.boolean()),
  displayOrder: z.coerce.number().int().min(0).max(9999),
});

export const adminCategoryRowSchema = z.object({
  id: databaseIdSchema,
  name: z.string().trim().min(1),
  slug: z.string().trim().min(1),
  code_prefix: z.string().trim().regex(/^[A-Z]{2,5}$/),
  description: z.string().nullable(),
  is_active: z.boolean(),
  display_order: z.coerce.number().int().nonnegative(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
  products: z.array(z.object({ count: z.coerce.number().int().nonnegative() })),
  product_code_counters: z.object({ last_value: z.coerce.number().int().nonnegative() }).nullable(),
});

export function transformAdminCategoryRows(rows: unknown): AdminCategory[] {
  return z.array(adminCategoryRowSchema).parse(rows).map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    codePrefix: row.code_prefix,
    description: row.description,
    isActive: row.is_active,
    displayOrder: row.display_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    productCount: row.products[0]?.count ?? 0,
    hasCodeHistory: (row.product_code_counters?.last_value ?? 0) > 0,
  }));
}
