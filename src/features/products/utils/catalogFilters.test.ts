import { describe, expect, it } from "vitest";
import { productCatalogFiltersSchema, transformPublicCategoryRows } from "@/features/products/schemas/productSchema";
import { buildCatalogUrl } from "@/features/products/utils/catalogFilters";

describe("catalog filters", () => {
  it("builds a shareable category URL", () => {
    expect(buildCatalogUrl({ search: "", categorySlug: "peluches" })).toBe("/?category=peluches");
  });

  it("combines search and category", () => {
    expect(buildCatalogUrl({ search: "osito BET-001", categorySlug: "peluches" }))
      .toBe("/?search=osito+BET-001&category=peluches");
  });

  it("resets to the catalog root", () => {
    expect(buildCatalogUrl({ search: "", categorySlug: "" })).toBe("/");
  });

  it("normalizes untrusted URL filters", () => {
    expect(productCatalogFiltersSchema.parse({ search: "  oso, (suave) ", category: "PELuches" }))
      .toEqual({ search: "oso suave", category: "" });
  });

  it("transforms active category query rows", () => {
    expect(transformPublicCategoryRows([
      { id: 1, name: "Peluches", slug: "peluches" },
      { id: 2, name: "Educativos", slug: "educativos" },
    ])).toEqual([
      { id: "1", name: "Peluches", slug: "peluches" },
      { id: "2", name: "Educativos", slug: "educativos" },
    ]);
  });
});
