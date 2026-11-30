import { describe, expect, it } from "vitest";
import { transformProductDetailRow, transformProductRows } from "@/features/products/schemas/productSchema";

describe("transformProductRows", () => {
  it("validates and transforms database product rows", () => {
    const products = transformProductRows([{ id: 1, code: "BET-001", category_id: 2, name: "Osito de peluche", description: "Peluche suave", price: "80.50", stock: 4, image_url: null, is_active: true }]);

    expect(products[0]).toMatchObject({ id: "1", categoryId: "2", price: 80.5, imageUrl: null });
  });

  it("rejects invalid product data", () => {
    expect(() => transformProductRows([{ id: 1 }])).toThrow();
    expect(() =>
      transformProductRows([
        {
          id: 1,
          code: "BET-001",
          category_id: 2,
          name: "Osito",
          description: null,
          price: null,
          stock: 1,
          image_url: null,
          is_active: true,
        },
      ]),
    ).toThrow();
  });
});

describe("transformProductDetailRow", () => {
  const productRow = {
    id: 1,
    code: "PEL-0001",
    category_id: 2,
    name: "Osito",
    description: "Suave",
    price: "80.50",
    stock: 4,
    image_url: "https://example.com/legacy.webp",
    is_active: true,
    categories: { name: "Peluches", slug: "peluches" },
  };

  it("uses ordered gallery images when they exist", () => {
    const product = transformProductDetailRow({
      ...productRow,
      product_images: [{
        id: 3,
        product_id: 1,
        storage_path: "peluches/PEL-0001/a.webp",
        public_url: "https://example.com/a.webp",
        sort_order: 0,
        is_primary: true,
      }],
    });

    expect(product.categoryName).toBe("Peluches");
    expect(product.images[0]).toMatchObject({ publicUrl: "https://example.com/a.webp", isPrimary: true });
  });

  it("keeps the legacy image as fallback", () => {
    const product = transformProductDetailRow({ ...productRow, product_images: [] });

    expect(product.images).toHaveLength(1);
    expect(product.images[0]?.publicUrl).toBe(productRow.image_url);
  });
});
