import "server-only";

import { requireAdmin } from "@/features/admin/services/adminAuthService";
import { productImageRowsSchema } from "@/features/products/schemas/productGallerySchema";
import type { ProductImageRecord } from "@/features/products/types/product";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/server";

const productImageColumns = "id, product_id, storage_path, public_url, sort_order, is_primary";

function transformProductImages(rows: unknown): ProductImageRecord[] {
  return productImageRowsSchema.parse(rows).map((row) => ({
    id: row.id,
    productId: row.product_id,
    storagePath: row.storage_path,
    publicUrl: row.public_url,
    sortOrder: row.sort_order,
    isPrimary: row.is_primary,
  }));
}

export async function getAdminProductImages(productId: string): Promise<ProductImageRecord[]> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  const { data, error } = await supabase
    .from("product_images")
    .select(productImageColumns)
    .eq("product_id", productId)
    .order("sort_order", { ascending: true });

  if (error) {
    console.error("Product gallery: query failed", { code: error.code });
    throw new Error("No se pudo cargar la galería del producto");
  }

  return transformProductImages(data ?? []);
}

export async function replaceProductImages(
  productId: string,
  images: Array<Pick<ProductImageRecord, "storagePath" | "publicUrl" | "sortOrder" | "isPrimary">>,
): Promise<boolean> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  const { error } = await supabase.rpc("replace_product_images", {
    p_product_id: productId,
    p_images: images.map((image) => ({
      storage_path: image.storagePath,
      public_url: image.publicUrl,
      sort_order: image.sortOrder,
      is_primary: image.isPrimary,
    })),
  });

  if (error) {
    console.error("Product gallery: replace failed", { code: error.code });
    return false;
  }

  return true;
}
