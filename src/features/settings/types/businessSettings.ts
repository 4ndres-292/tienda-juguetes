export type BusinessSettings = {
  businessName: string;
  whatsappNumber: string;
  giftWrapPrice: number;
  depositPercentage: number;
  reservationExpirationHours: number;
  bankQrStoragePath: string | null;
  bankQrPublicUrl: string | null;
  homeDeliveryEnabled: boolean;
  paymentInstructions: string | null;
  deliveryInstructions: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BusinessSettingsInput = Omit<
  BusinessSettings,
  "bankQrStoragePath" | "bankQrPublicUrl" | "createdAt" | "updatedAt"
>;

export type BusinessSettingsMutationResult =
  | { status: "success"; settings: BusinessSettings }
  | { status: "not_found" }
  | { status: "error" };
