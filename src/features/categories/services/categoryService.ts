import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin } from "@/features/admin/services/adminAuthService";
import { transformAdminCategoryRows } from "@/features/categories/schemas/categorySchema";
import {
  createCategoryRecord,
  deleteCategoryRecord,
  setCategoryActiveRecord,
  toDatabaseCategory,
  updateCategoryRecord,
  type CategoryCrudDataSource,
} from "@/features/categories/services/categoryCrudOperations";
import type {
  AdminCategory,
  CategoryInput,
  CategoryMutationResult,
} from "@/features/categories/types/category";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/server";

const categoryColumns = `
  id, name, slug, code_prefix, description, is_active, display_order, created_at, updated_at,
  products(count), product_code_counters(last_value)
`;

function createCategoryDataSource(supabase: SupabaseClient): CategoryCrudDataSource {
  return {
    create(input) {
      return supabase.from("categories").insert(input).select(categoryColumns).single();
    },
    update(categoryId, input) {
      return supabase.from("categories").update(input).eq("id", categoryId).select(categoryColumns).maybeSingle();
    },
    setActive(categoryId, isActive) {
      return supabase.from("categories").update({ is_active: isActive }).eq("id", categoryId).select(categoryColumns).maybeSingle();
    },
    delete(categoryId) {
      return supabase.rpc("delete_unused_category", { p_category_id: Number(categoryId) });
    },
  };
}

export async function getAdminCategories(): Promise<AdminCategory[]> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  const { data, error } = await supabase
    .from("categories")
    .select(categoryColumns)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    console.error("Admin categories: query failed", { code: error.code });
    throw new Error("No se pudieron cargar las categorías");
  }

  return transformAdminCategoryRows(data);
}

export async function getAdminCategoryById(categoryId: string): Promise<AdminCategory | null> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  const { data, error } = await supabase
    .from("categories")
    .select(categoryColumns)
    .eq("id", categoryId)
    .maybeSingle();

  if (error) {
    console.error("Admin category: query failed", { code: error.code });
    throw new Error("No se pudo cargar la categoría");
  }

  return data ? transformAdminCategoryRows([data])[0] ?? null : null;
}

export async function createCategory(input: CategoryInput): Promise<CategoryMutationResult> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  return createCategoryRecord(createCategoryDataSource(supabase), input);
}

export async function updateCategory(
  categoryId: string,
  input: CategoryInput,
): Promise<CategoryMutationResult> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  return updateCategoryRecord(createCategoryDataSource(supabase), categoryId, input);
}

export async function setCategoryActive(
  categoryId: string,
  isActive: boolean,
): Promise<CategoryMutationResult> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  return setCategoryActiveRecord(createCategoryDataSource(supabase), categoryId, isActive);
}

export async function deleteCategory(categoryId: string): Promise<CategoryMutationResult> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  return deleteCategoryRecord(createCategoryDataSource(supabase), categoryId);
}

export { toDatabaseCategory };
