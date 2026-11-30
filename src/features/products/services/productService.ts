import { createClient } from "@supabase/supabase-js";
import { ZodError } from "zod";
import {
  transformProductDetailRow,
  transformProductRows,
  transformPublicCategoryRows,
} from "@/features/products/schemas/productSchema";
import type {
  ProductCatalogFilters,
  ProductDetail,
  ProductListResult,
  PublicCategory,
} from "@/features/products/types/product";

const productColumns =
  "id, code, category_id, name, description, price, stock, image_url, is_active";

type ProductQueryResponse = {
  data: unknown;
  error: { message: string } | null;
};

export type ProductDataSource = {
  getActiveProductRows: (filters: ProductCatalogFilters) => Promise<ProductQueryResponse>;
};

function createProductDataSource(): ProductDataSource | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    return null;
  }

  const supabase = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false },
  });

  return {
    async getActiveProductRows(filters) {
      let query = supabase
        .from("products")
        .select(`${productColumns}, categories!inner(slug, is_active)`)
        .eq("is_active", true)
        .eq("categories.is_active", true)
        .order("name", { ascending: true });

      if (filters.categorySlug) query = query.eq("categories.slug", filters.categorySlug);
      if (filters.search) {
        query = query.or(`name.ilike.%${filters.search}%,code.ilike.%${filters.search}%`);
      }

      return query;
    },
  };
}

export async function getActiveCategories(): Promise<PublicCategory[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) return [];

  const supabase = createClient(supabaseUrl, publishableKey, { auth: { persistSession: false } });
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Catálogo: falló la consulta de categorías", { code: error.code });
    return [];
  }

  try {
    return transformPublicCategoryRows(data);
  } catch {
    console.error("Catálogo: respuesta de categorías inválida");
    return [];
  }
}

export async function getActiveProductById(productId: string): Promise<ProductDetail | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey || !/^\d+$/.test(productId)) {
    return null;
  }

  const supabase = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase
    .from("products")
    .select(`
      ${productColumns},
      categories!inner(name, slug),
      product_images(id, product_id, storage_path, public_url, sort_order, is_primary)
    `)
    .eq("id", productId)
    .eq("is_active", true)
    .order("sort_order", { referencedTable: "product_images", ascending: true })
    .maybeSingle();

  if (error || !data) {
    if (error) {
      console.error("Product detail: query failed", { code: error.code });
    }
    return null;
  }

  try {
    return transformProductDetailRow(data);
  } catch {
    console.error("Product detail: invalid response");
    return null;
  }
}

export async function getActiveProducts(
  dataSource: ProductDataSource | null = createProductDataSource(),
  filters: ProductCatalogFilters = { search: "", categorySlug: "" },
): Promise<ProductListResult> {
  if (!dataSource) {
    console.error("Catálogo: faltan variables públicas de conexión a Supabase");
    return {
      status: "error",
      message: "No pudimos cargar los productos en este momento.",
    };
  }

  try {
    const { data, error } = await dataSource.getActiveProductRows(filters);

    if (error) {
      console.error("Catálogo: falló la consulta de productos", {
        message: error.message,
      });
      return {
        status: "error",
        message: "No pudimos cargar los productos en este momento.",
      };
    }

    return { status: "success", products: transformProductRows(data) };
  } catch (error: unknown) {
    const errorType = error instanceof ZodError ? "invalid_product_data" : "unknown";
    console.error("Catálogo: no se pudo procesar la respuesta", { errorType });
    return {
      status: "error",
      message: "No pudimos cargar los productos en este momento.",
    };
  }
}
