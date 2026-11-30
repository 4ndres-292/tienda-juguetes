import { describe, expect, it } from "vitest";
import { toDatabaseBusinessSettings } from "@/features/settings/services/businessSettingsOperations";

describe("toDatabaseBusinessSettings", () => {
  it("maps validated settings without exposing QR fields", () => {
    expect(toDatabaseBusinessSettings({
      businessName: "Beetho",
      whatsappNumber: "59176454746",
      giftWrapPrice: 7,
      depositPercentage: 50,
      reservationExpirationHours: 24,
      homeDeliveryEnabled: true,
      paymentInstructions: null,
      deliveryInstructions: null,
    })).toEqual({
      business_name: "Beetho",
      whatsapp_number: "59176454746",
      gift_wrap_price: 7,
      deposit_percentage: 50,
      reservation_expiration_hours: 24,
      home_delivery_enabled: true,
      payment_instructions: null,
      delivery_instructions: null,
    });
  });
});
