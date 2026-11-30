import type {
  AdminCategory,
  CategoryInput,
  CategoryMutationResult,
  CategoryMutationStatus,
} from "@/features/categories/types/category";

type DatabaseError = {
  code?: string;
  message?: string;
  details?: string;
};

type DataSourceResult = {
  data: unknown;
  error: DatabaseError | null;
};

export type CategoryCrudDataSource = {
  create(input: Record<string, unknown>): PromiseLike<DataSourceResult>;
  update(categoryId: string, input: Record<string, unknown>): PromiseLike<DataSourceResult>;
  setActive(categoryId: string, isActive: boolean): PromiseLike<DataSourceResult>;
  delete(categoryId: string): PromiseLike<DataSourceResult>;
};

export function toDatabaseCategory(input: CategoryInput): Record<string, unknown> {
  return {
    name: input.name,
    slug: input.slug,
    code_prefix: input.codePrefix,
    description: input.description,
    is_active: input.isActive,
    display_order: input.displayOrder,
  };
}

export function classifyCategoryError(error: DatabaseError | null): CategoryMutationStatus {
  const context = `${error?.message ?? ""} ${error?.details ?? ""}`.toLowerCase();

  if (context.includes("category_prefix_in_use")) return "prefix_in_use";
  if (context.includes("category_has_products")) return "has_products";
  if (context.includes("category_has_code_history")) return "has_code_history";
  if (context.includes("category_not_found") || error?.code === "P0002") return "not_found";
  if (error?.code === "23505" && context.includes("slug")) return "duplicate_slug";
  if (error?.code === "23505" && context.includes("code_prefix")) return "duplicate_prefix";
  return "error";
}

function mutationResult(result: DataSourceResult): CategoryMutationResult {
  if (result.error) return { status: classifyCategoryError(result.error) };
  if (!result.data) return { status: "not_found" };
  return { status: "success", category: result.data as AdminCategory };
}

export async function createCategoryRecord(
  dataSource: CategoryCrudDataSource,
  input: CategoryInput,
): Promise<CategoryMutationResult> {
  return mutationResult(await dataSource.create(toDatabaseCategory(input)));
}

export async function updateCategoryRecord(
  dataSource: CategoryCrudDataSource,
  categoryId: string,
  input: CategoryInput,
): Promise<CategoryMutationResult> {
  return mutationResult(await dataSource.update(categoryId, toDatabaseCategory(input)));
}

export async function setCategoryActiveRecord(
  dataSource: CategoryCrudDataSource,
  categoryId: string,
  isActive: boolean,
): Promise<CategoryMutationResult> {
  return mutationResult(await dataSource.setActive(categoryId, isActive));
}

export async function deleteCategoryRecord(
  dataSource: CategoryCrudDataSource,
  categoryId: string,
): Promise<CategoryMutationResult> {
  const result = await dataSource.delete(categoryId);
  return result.error ? { status: classifyCategoryError(result.error) } : { status: "success" };
}
