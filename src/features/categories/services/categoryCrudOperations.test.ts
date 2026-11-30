import { describe, expect, it, vi } from "vitest";
import {
  createCategoryRecord,
  deleteCategoryRecord,
  setCategoryActiveRecord,
  updateCategoryRecord,
  type CategoryCrudDataSource,
} from "@/features/categories/services/categoryCrudOperations";

const input = {
  name: "Figuras",
  slug: "figuras",
  codePrefix: "FIG",
  description: null,
  isActive: true,
  displayOrder: 3,
};

function dataSource(result: { data: unknown; error: { code?: string; message?: string } | null }) {
  return {
    create: vi.fn().mockResolvedValue(result),
    update: vi.fn().mockResolvedValue(result),
    setActive: vi.fn().mockResolvedValue(result),
    delete: vi.fn().mockResolvedValue(result),
  } satisfies CategoryCrudDataSource;
}

describe("category CRUD operations", () => {
  it("creates a valid category with database field names", async () => {
    const source = dataSource({ data: { id: "7" }, error: null });
    expect((await createCategoryRecord(source, input)).status).toBe("success");
    expect(source.create).toHaveBeenCalledWith(expect.objectContaining({ code_prefix: "FIG" }));
  });

  it.each([
    ["categories_slug_key", "duplicate_slug"],
    ["categories_code_prefix_key", "duplicate_prefix"],
  ])("classifies unique conflict %s", async (message, expected) => {
    const source = dataSource({ data: null, error: { code: "23505", message } });
    expect((await createCategoryRecord(source, input)).status).toBe(expected);
  });

  it("updates a category", async () => {
    const source = dataSource({ data: { id: "7" }, error: null });
    expect((await updateCategoryRecord(source, "7", input)).status).toBe("success");
  });

  it.each([false, true])("changes active status to %s", async (isActive) => {
    const source = dataSource({ data: { id: "7" }, error: null });
    expect((await setCategoryActiveRecord(source, "7", isActive)).status).toBe("success");
    expect(source.setActive).toHaveBeenCalledWith("7", isActive);
  });

  it.each([
    ["CATEGORY_HAS_PRODUCTS", "has_products"],
    ["CATEGORY_HAS_CODE_HISTORY", "has_code_history"],
    ["CATEGORY_NOT_FOUND", "not_found"],
  ])("protects category deletion: %s", async (message, expected) => {
    const source = dataSource({ data: null, error: { message } });
    expect((await deleteCategoryRecord(source, "7")).status).toBe(expected);
  });

  it("accepts a successful void deletion response", async () => {
    const source = dataSource({ data: null, error: null });
    expect((await deleteCategoryRecord(source, "7")).status).toBe("success");
  });
});
