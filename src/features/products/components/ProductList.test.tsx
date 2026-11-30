import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProductListContent } from "@/features/products/components/ProductList";
import { ReservationProvider } from "@/features/reservations/components/ReservationProvider";

describe("ProductListContent", () => {
  it("shows newly registered products in the catalog", () => {
    const markup = renderToStaticMarkup(
      <ReservationProvider>
        <ProductListContent
          result={{
            status: "success",
            products: [{
              id: "2",
              code: "BET-0002",
              categoryId: "1",
              name: "Tren nuevo",
              description: null,
              price: 100,
              stock: 2,
              imageUrl: null,
              isActive: true,
            }],
          }}
        />
      </ReservationProvider>,
    );

    expect(markup).toContain("Tren nuevo");
    expect(markup).toContain("BET-0002");
  });

  it("renders the empty state", () => {
    const markup = renderToStaticMarkup(<ProductListContent result={{ status: "success", products: [] }} />);
    expect(markup).toContain("Aún no hay productos disponibles");
  });

  it("explains when combined filters have no results", () => {
    const markup = renderToStaticMarkup(<ProductListContent result={{ status: "success", products: [] }} hasFilters />);
    expect(markup).toContain("No encontramos productos con estos filtros");
    expect(markup).toContain("restablece los filtros");
  });

  it("renders the safe error state", () => {
    const markup = renderToStaticMarkup(<ProductListContent result={{ status: "error", message: "No pudimos cargar los productos." }} />);
    expect(markup).toContain("No pudimos cargar el catálogo");
    expect(markup).toContain("No pudimos cargar los productos.");
  });
});
