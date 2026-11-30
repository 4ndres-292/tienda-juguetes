import { describe, expect, it } from "vitest";
import {
  categoryFormSchema,
  transformAdminCategoryRows,
} from "@/features/categories/schemas/categorySchema";

describe("categoryFormSchema", () => {
  const validCategory = {
    name: "Figuras de acción",
    slug: "figuras-de-accion",
    codePrefix: "fig",
    description: "Figuras coleccionables",
    isActive: "on",
    displayOrder: "4",
  };

  it("normalizes a valid category", () => {
    expect(categoryFormSchema.parse(validCategory)).toEqual({
      name: "Figuras de acción",
      slug: "figuras-de-accion",
      codePrefix: "FIG",
      description: "Figuras coleccionables",
      isActive: true,
      displayOrder: 4,
    });
  });

  it.each(["figuras_acción", "Figuras", "figuras--accion", "-figuras"])(
    "rejects invalid slug %s",
    (slug) => {
      expect(categoryFormSchema.safeParse({ ...validCategory, slug }).success).toBe(false);
    },
  );

  it.each(["F", "FIGURA", "F1G", "FIG-"])("rejects invalid prefix %s", (codePrefix) => {
    expect(categoryFormSchema.safeParse({ ...validCategory, codePrefix }).success).toBe(false);
  });
});

describe("transformAdminCategoryRows", () => {
  it("includes product count and immutable code history", () => {
    const [category] = transformAdminCategoryRows([{
      id: 7,
      name: "Figuras",
      slug: "figuras",
      code_prefix: "FIG",
      description: null,
      is_active: true,
      display_order: 2,
      created_at: "2026-11-30T10:00:00Z",
      updated_at: "2026-11-30T10:00:00Z",
      products: [{ count: 3 }],
      product_code_counters: { last_value: 4 },
    }]);

    expect(category).toMatchObject({
      id: "7",
      productCount: 3,
      hasCodeHistory: true,
    });
  });
});
