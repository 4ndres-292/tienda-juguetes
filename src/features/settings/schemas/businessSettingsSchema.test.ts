import { describe, expect, it } from "vitest";
import {
  businessSettingsFormSchema,
  transformBusinessSettingsRow,
} from "@/features/settings/schemas/businessSettingsSchema";

const validForm = {
  businessName: "Beetho",
  whatsappNumber: "+591 76454746",
  giftWrapPrice: "7.00",
  depositPercentage: "50",
  reservationExpirationHours: "24",
  homeDeliveryEnabled: "on",
  paymentInstructions: "Paga mediante QR.",
  deliveryInstructions: "La entrega se coordina por WhatsApp.",
};

describe("businessSettingsFormSchema", () => {
  it("normalizes the initial commercial settings", () => {
    expect(businessSettingsFormSchema.parse(validForm)).toEqual({
      businessName: "Beetho",
      whatsappNumber: "59176454746",
      giftWrapPrice: 7,
      depositPercentage: 50,
      reservationExpirationHours: 24,
      homeDeliveryEnabled: true,
      paymentInstructions: "Paga mediante QR.",
      deliveryInstructions: "La entrega se coordina por WhatsApp.",
    });
  });

  it.each([
    ["giftWrapPrice", "-1"],
    ["depositPercentage", "0"],
    ["depositPercentage", "101"],
    ["reservationExpirationHours", "0"],
    ["whatsappNumber", "número inválido"],
  ])("rejects invalid %s", (field, value) => {
    expect(businessSettingsFormSchema.safeParse({ ...validForm, [field]: value }).success).toBe(false);
  });
});

describe("transformBusinessSettingsRow", () => {
  it("parses PostgreSQL numeric values without losing decimals", () => {
    const settings = transformBusinessSettingsRow({
      business_name: "Beetho",
      whatsapp_number: "59176454746",
      gift_wrap_price: "7.00",
      deposit_percentage: "50.00",
      reservation_expiration_hours: 24,
      bank_qr_storage_path: null,
      bank_qr_public_url: null,
      home_delivery_enabled: true,
      payment_instructions: null,
      delivery_instructions: null,
      created_at: "2026-11-30T10:00:00Z",
      updated_at: "2026-11-30T10:00:00Z",
    });

    expect(settings).toMatchObject({ giftWrapPrice: 7, depositPercentage: 50 });
  });
});
