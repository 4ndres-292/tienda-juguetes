import "server-only";

import { requireAdmin } from "@/features/admin/services/adminAuthService";
import { transformBusinessSettingsRow } from "@/features/settings/schemas/businessSettingsSchema";
import { toDatabaseBusinessSettings } from "@/features/settings/services/businessSettingsOperations";
import type {
  BusinessSettings,
  BusinessSettingsInput,
  BusinessSettingsMutationResult,
} from "@/features/settings/types/businessSettings";
import { createPrivilegedSupabaseClient } from "@/lib/supabase/server";

const settingsColumns = `
  business_name, whatsapp_number, gift_wrap_price, deposit_percentage,
  reservation_expiration_hours, bank_qr_storage_path, bank_qr_public_url,
  home_delivery_enabled, payment_instructions, delivery_instructions, created_at, updated_at
`;

export async function getBusinessSettings(): Promise<BusinessSettings> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  const { data, error } = await supabase
    .from("business_settings")
    .select(settingsColumns)
    .eq("id", 1)
    .single();

  if (error) {
    console.error("Business settings: query failed", { code: error.code });
    throw new Error("No se pudo cargar la configuración");
  }

  return transformBusinessSettingsRow(data);
}

export async function updateBusinessSettings(
  input: BusinessSettingsInput,
): Promise<BusinessSettingsMutationResult> {
  await requireAdmin();
  const supabase = createPrivilegedSupabaseClient();
  const { data, error } = await supabase
    .from("business_settings")
    .update(toDatabaseBusinessSettings(input))
    .eq("id", 1)
    .select(settingsColumns)
    .maybeSingle();

  if (error) {
    console.error("Business settings: update failed", { code: error.code });
    return { status: "error" };
  }
  if (!data) return { status: "not_found" };

  return { status: "success", settings: transformBusinessSettingsRow(data) };
}
