import { describe, expect, it } from "vitest";
import { reservationRequestSchema } from "./reservationRequestSchema";

const validRequest = {
  customerName: "Andrea",
  customerPhone: "+591 764-54746",
  deliveryMethod: "pickup",
  deliveryAddress: "",
  idempotencyKey: "09f29b42-1510-4ddd-b4fe-b178585ec563",
  items: [
    { productId: "1", quantity: 2 },
    { productId: "2", quantity: 1 },
  ],
};

describe("reservationRequestSchema", () => {
  it("rejects an empty customer name", () => {
    expect(reservationRequestSchema.safeParse({ ...validRequest, customerName: "" }).success).toBe(false);
  });

  it("normalizes the customer phone and accepts multiple unique products", () => {
    const result = reservationRequestSchema.parse(validRequest);

    expect(result.customerPhone).toBe("+59176454746");
    expect(result.items).toHaveLength(2);
    expect(result.deliveryAddress).toBeNull();
  });

  it.each(["76454746", "59176454746", "+591 764-54746"])(
    "normalizes Bolivian phone %s",
    (customerPhone) => {
      const result = reservationRequestSchema.parse({ ...validRequest, customerPhone });

      expect(result.customerPhone).toBe("+59176454746");
    },
  );

  it.each(["", "12345678", "+59123456789", "7654321"])(
    "rejects invalid Bolivian phone %s",
    (customerPhone) => {
      expect(reservationRequestSchema.safeParse({ ...validRequest, customerPhone }).success).toBe(false);
    },
  );

  it("allows pickup without an address", () => {
    expect(reservationRequestSchema.safeParse(validRequest).success).toBe(true);
  });

  it("rejects an unknown delivery method", () => {
    expect(reservationRequestSchema.safeParse({
      ...validRequest,
      deliveryMethod: "courier",
    }).success).toBe(false);
  });

  it("rejects delivery without an address", () => {
    const result = reservationRequestSchema.safeParse({
      ...validRequest,
      deliveryMethod: "delivery",
    });

    expect(result.success).toBe(false);
  });

  it("accepts delivery with a valid address", () => {
    const result = reservationRequestSchema.parse({
      ...validRequest,
      deliveryMethod: "delivery",
      deliveryAddress: "Av. Siempre Viva 123, La Paz",
    });

    expect(result.deliveryAddress).toBe("Av. Siempre Viva 123, La Paz");
  });

  it.each([0, -1, 1.5, 100])("rejects invalid quantity %s", (quantity) => {
    const result = reservationRequestSchema.safeParse({
      ...validRequest,
      items: [{ productId: "1", quantity }],
    });

    expect(result.success).toBe(false);
  });

  it("rejects duplicated products", () => {
    const result = reservationRequestSchema.safeParse({
      ...validRequest,
      items: [
        { productId: "1", quantity: 1 },
        { productId: "1", quantity: 2 },
      ],
    });

    expect(result.success).toBe(false);
  });
});
