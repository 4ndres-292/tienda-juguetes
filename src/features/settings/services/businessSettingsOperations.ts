import type { BusinessSettingsInput } from "@/features/settings/types/businessSettings";

export function toDatabaseBusinessSettings(input: BusinessSettingsInput): Record<string, unknown> {
  return {
    business_name: input.businessName,
    whatsapp_number: input.whatsappNumber,
    gift_wrap_price: input.giftWrapPrice,
    deposit_percentage: input.depositPercentage,
    reservation_expiration_hours: input.reservationExpirationHours,
    home_delivery_enabled: input.homeDeliveryEnabled,
    payment_instructions: input.paymentInstructions,
    delivery_instructions: input.deliveryInstructions,
  };
}
