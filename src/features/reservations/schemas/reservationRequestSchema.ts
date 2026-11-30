import { z } from "zod";

const normalizedBolivianPhoneSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .transform((value) => {
    const localNumber = value.startsWith("+591")
      ? value.slice(4)
      : value.startsWith("591")
        ? value.slice(3)
        : value;

    return `+591${localNumber}`;
  })
  .pipe(z.string().regex(/^\+591[67][0-9]{7}$/, "Ingresa un número de WhatsApp boliviano válido"));

const deliveryAddressSchema = z
  .string()
  .trim()
  .max(250, "La dirección es demasiado larga")
  .transform((value) => value || null);

export const deliveryMethodSchema = z.enum(["pickup", "delivery"], {
  error: "Selecciona una modalidad de entrega",
});

export const reservationRequestSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre")
    .max(100, "El nombre es demasiado largo")
    .regex(/[\p{L}]/u, "El nombre debe contener letras"),
  customerPhone: normalizedBolivianPhoneSchema,
  deliveryMethod: deliveryMethodSchema,
  deliveryAddress: deliveryAddressSchema,
  idempotencyKey: z.uuid("La sesión de reserva no es válida"),
  items: z.array(z.object({
    productId: z.string().regex(/^\d+$/, "Producto inválido"),
    quantity: z.number().int().min(1).max(99),
  })).min(1, "Agrega al menos un juguete").max(50).superRefine((items, context) => {
    const productIds = items.map((item) => item.productId);

    if (new Set(productIds).size !== productIds.length) {
      context.addIssue({ code: "custom", message: "No se permiten productos duplicados" });
    }
  }),
}).superRefine((request, context) => {
  if (
    request.deliveryMethod === "delivery"
    && (!request.deliveryAddress || request.deliveryAddress.length < 5)
  ) {
    context.addIssue({
      code: "custom",
      path: ["deliveryAddress"],
      message: "Ingresa una dirección de entrega válida",
    });
  }
});

export type ReservationRequest = z.infer<typeof reservationRequestSchema>;
export type DeliveryMethod = z.infer<typeof deliveryMethodSchema>;
