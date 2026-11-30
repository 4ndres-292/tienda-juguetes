"use server";

import { revalidatePath } from "next/cache";
import type { AdminActionState } from "@/features/admin/types/admin";
import { businessSettingsFormSchema } from "@/features/settings/schemas/businessSettingsSchema";
import { updateBusinessSettings } from "@/features/settings/services/businessSettingsService";

export async function updateBusinessSettingsAction(
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsed = businessSettingsFormSchema.safeParse({
    businessName: formData.get("businessName"),
    whatsappNumber: formData.get("whatsappNumber"),
    giftWrapPrice: formData.get("giftWrapPrice"),
    depositPercentage: formData.get("depositPercentage"),
    reservationExpirationHours: formData.get("reservationExpirationHours"),
    homeDeliveryEnabled: formData.get("homeDeliveryEnabled"),
    paymentInstructions: formData.get("paymentInstructions") ?? "",
    deliveryInstructions: formData.get("deliveryInstructions") ?? "",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Revisa los datos ingresados.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const result = await updateBusinessSettings(parsed.data);
  if (result.status !== "success") {
    return { status: "error", message: "No se pudo guardar la configuración." };
  }

  revalidatePath("/admin/settings");
  revalidatePath("/reservation");
  revalidatePath("/");
  return { status: "success", message: "Configuración guardada correctamente." };
}
