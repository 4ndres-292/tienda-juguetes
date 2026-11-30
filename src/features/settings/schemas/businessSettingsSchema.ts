import { z } from "zod";
import type { BusinessSettings } from "@/features/settings/types/businessSettings";

const nullableText = (maximum: number) => z
  .string()
  .trim()
  .max(maximum)
  .transform((value) => value || null);

export const businessSettingsFormSchema = z.object({
  businessName: z.string().trim().min(2, "Ingresa el nombre comercial").max(100),
  whatsappNumber: z
    .string()
    .trim()
    .regex(/^\+?[0-9\s-]+$/, "Ingresa un número de WhatsApp válido")
    .transform((value) => value.replace(/[^0-9]/g, ""))
    .pipe(z.string().regex(/^[1-9][0-9]{7,14}$/, "Ingresa entre 8 y 15 dígitos")),
  giftWrapPrice: z.coerce.number().min(0, "El precio no puede ser negativo").max(10000),
  depositPercentage: z.coerce.number().positive("El anticipo debe ser mayor que cero").max(100),
  reservationExpirationHours: z.coerce.number().int().min(1).max(720),
  homeDeliveryEnabled: z.preprocess((value) => value === true || value === "on", z.boolean()),
  paymentInstructions: nullableText(2000),
  deliveryInstructions: nullableText(2000),
});

const databaseNumber = z.preprocess(
  (value) => typeof value === "string" ? Number(value) : value,
  z.number().finite(),
);

const businessSettingsRowSchema = z.object({
  business_name: z.string().trim().min(2).max(100),
  whatsapp_number: z.string().regex(/^[1-9][0-9]{7,14}$/),
  gift_wrap_price: databaseNumber.pipe(z.number().nonnegative()),
  deposit_percentage: databaseNumber.pipe(z.number().positive().max(100)),
  reservation_expiration_hours: z.number().int().min(1).max(720),
  bank_qr_storage_path: z.string().trim().min(1).nullable(),
  bank_qr_public_url: z.string().url().nullable(),
  home_delivery_enabled: z.boolean(),
  payment_instructions: z.string().nullable(),
  delivery_instructions: z.string().nullable(),
  created_at: z.iso.datetime({ offset: true }),
  updated_at: z.iso.datetime({ offset: true }),
});

export function transformBusinessSettingsRow(row: unknown): BusinessSettings {
  const parsed = businessSettingsRowSchema.parse(row);

  return {
    businessName: parsed.business_name,
    whatsappNumber: parsed.whatsapp_number,
    giftWrapPrice: parsed.gift_wrap_price,
    depositPercentage: parsed.deposit_percentage,
    reservationExpirationHours: parsed.reservation_expiration_hours,
    bankQrStoragePath: parsed.bank_qr_storage_path,
    bankQrPublicUrl: parsed.bank_qr_public_url,
    homeDeliveryEnabled: parsed.home_delivery_enabled,
    paymentInstructions: parsed.payment_instructions,
    deliveryInstructions: parsed.delivery_instructions,
    createdAt: parsed.created_at,
    updatedAt: parsed.updated_at,
  };
}
