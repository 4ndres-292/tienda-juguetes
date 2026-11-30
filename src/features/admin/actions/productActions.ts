"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { productFormSchema } from "@/features/products/schemas/productSchema";
import {
  createProduct,
  deactivateProduct,
  getCategories,
  getProductById,
  reactivateProduct,
  rollbackCreatedProduct,
  updateProduct,
} from "@/features/products/services/adminProductService";
import {
  getProductImagePath,
  removeProductImageByPath,
  uploadProductImage,
} from "@/features/products/services/productImageService";
import {
  getAdminProductImages,
  replaceProductImages,
} from "@/features/products/services/productGalleryService";
import {
  productGalleryStateSchema,
  type ProductGalleryState,
} from "@/features/products/schemas/productGallerySchema";
import type { ProductInput } from "@/features/products/types/product";
import type { AdminActionState } from "@/features/admin/types/admin";

function parseProductForm(formData: FormData) {
  return productFormSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    price: formData.get("price"),
    stock: formData.get("stock"),
    categoryId: formData.get("categoryId"),
    isActive: formData.get("isActive"),
  });
}

function parseGalleryState(formData: FormData) {
  const value = formData.get("galleryState");

  if (typeof value !== "string") {
    return productGalleryStateSchema.safeParse(null);
  }

  try {
    return productGalleryStateSchema.safeParse(JSON.parse(value) as unknown);
  } catch {
    return productGalleryStateSchema.safeParse(null);
  }
}

function getGalleryFiles(formData: FormData): File[] {
  return formData.getAll("images").filter(
    (value): value is File => value instanceof File && value.size > 0,
  );
}

type PreparedGalleryImage = {
  storagePath: string;
  publicUrl: string;
  sortOrder: number;
  isPrimary: boolean;
};

type PrepareGalleryResult =
  | { status: "success"; images: PreparedGalleryImage[]; uploadedPaths: string[] }
  | { status: "error"; message: string; uploadedPaths: string[] };

async function cleanupUploadedImages(paths: string[]): Promise<void> {
  await Promise.all(paths.map((path) => removeProductImageByPath(path)));
}

async function prepareGallery(
  state: ProductGalleryState,
  files: File[],
  categorySlug: string,
  productCode: string,
  existingImages: Map<string, { storagePath: string; publicUrl: string }>,
): Promise<PrepareGalleryResult> {
  const images: PreparedGalleryImage[] = [];
  const uploadedPaths: string[] = [];
  const fileFingerprints = new Set<string>();

  for (const [sortOrder, entry] of state.entries.entries()) {
    if (entry.kind === "existing") {
      const trustedImage = existingImages.get(entry.id);

      if (
        !trustedImage
        || trustedImage.storagePath !== entry.storagePath
        || trustedImage.publicUrl !== entry.publicUrl
      ) {
        return { status: "error", message: "La galería contiene una imagen no válida.", uploadedPaths };
      }

      images.push({
        ...trustedImage,
        sortOrder,
        isPrimary: entry.id === state.primaryId,
      });
      continue;
    }

    const file = files[entry.fileIndex];

    if (!file) {
      return { status: "error", message: "No se encontró una de las imágenes seleccionadas.", uploadedPaths };
    }

    const fingerprint = `${file.name}:${file.size}:${file.lastModified}`;
    if (fileFingerprints.has(fingerprint)) {
      return { status: "error", message: "No se permiten fotografías duplicadas.", uploadedPaths };
    }
    fileFingerprints.add(fingerprint);

    const upload = await uploadProductImage(categorySlug, productCode, file);
    if (upload.status !== "success") {
      return { status: "error", message: upload.message, uploadedPaths };
    }

    uploadedPaths.push(upload.path);
    images.push({
      storagePath: upload.path,
      publicUrl: upload.publicUrl,
      sortOrder,
      isPrimary: entry.id === state.primaryId,
    });
  }

  return { status: "success", images, uploadedPaths };
}

function mutationErrorState(status: string): AdminActionState {
  if (status === "duplicate_code") {
    return {
      status: "error",
      message: "No se pudo generar un código único para el producto.",
    };
  }

  return { status: "error", message: "No se pudo guardar el producto." };
}

function revalidateProductViews(productId?: string) {
  revalidatePath("/");
  revalidatePath("/admin");
  if (productId) revalidatePath(`/products/${productId}`);
}

async function getValidCategory(categoryId: string, includeCategoryId?: string) {
  const categories = await getCategories(includeCategoryId);
  return categories.find((category) => category.id === categoryId) ?? null;
}

export async function createProductAction(
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsedProduct = parseProductForm(formData);
  const parsedGallery = parseGalleryState(formData);
  const galleryFiles = getGalleryFiles(formData);
  const category = parsedProduct.success
    ? await getValidCategory(parsedProduct.data.categoryId)
    : null;

  if (!parsedProduct.success) {
    return {
      status: "error",
      message: "Revisa los datos ingresados.",
      fieldErrors: parsedProduct.error.flatten().fieldErrors,
    };
  }

  if (!parsedGallery.success) {
    return {
      status: "error",
      message: "Revisa las fotografías seleccionadas.",
      fieldErrors: { images: [parsedGallery.error.issues[0]?.message ?? "Galería inválida"] },
    };
  }

  if (!category) {
    return {
      status: "error",
      message: "La categoría seleccionada no existe.",
      fieldErrors: { categoryId: ["Selecciona una categoría válida"] },
    };
  }

  const result = await createProduct(parsedProduct.data as ProductInput);

  if (result.status !== "success") {
    return mutationErrorState(result.status);
  }

  if (parsedGallery.data.changed) {
    const preparedGallery = await prepareGallery(
      parsedGallery.data,
      galleryFiles,
      category.slug,
      result.product.code,
      new Map(),
    );

    if (preparedGallery.status !== "success") {
      await cleanupUploadedImages(preparedGallery.uploadedPaths);
      await rollbackCreatedProduct(result.product.id);
      return { status: "error", message: preparedGallery.message };
    }

    if (!await replaceProductImages(result.product.id, preparedGallery.images)) {
      await cleanupUploadedImages(preparedGallery.uploadedPaths);
      await rollbackCreatedProduct(result.product.id);
      return { status: "error", message: "No se pudo guardar la galería del producto." };
    }
  }

  revalidateProductViews();
  redirect(`/admin?createdCode=${encodeURIComponent(result.product.code)}`);
}

export async function updateProductAction(
  productId: string,
  _state: AdminActionState,
  formData: FormData,
): Promise<AdminActionState> {
  const parsedProduct = parseProductForm(formData);
  const parsedGallery = parseGalleryState(formData);
  const galleryFiles = getGalleryFiles(formData);

  if (!parsedProduct.success) {
    return {
      status: "error",
      message: "Revisa los datos ingresados.",
      fieldErrors: parsedProduct.error.flatten().fieldErrors,
    };
  }

  if (!parsedGallery.success) {
    return {
      status: "error",
      message: "Revisa las fotografías seleccionadas.",
      fieldErrors: { images: [parsedGallery.error.issues[0]?.message ?? "Galería inválida"] },
    };
  }

  const currentProduct = await getProductById(productId);

  if (!currentProduct) {
    return { status: "error", message: "El producto ya no existe." };
  }

  const category = await getValidCategory(parsedProduct.data.categoryId, currentProduct.categoryId);
  if (!category) {
    return {
      status: "error",
      message: "La categoría seleccionada no está disponible.",
      fieldErrors: { categoryId: ["Selecciona una categoría activa"] },
    };
  }

  const currentImages = parsedGallery.data.changed
    ? await getAdminProductImages(productId)
    : [];
  const trustedImages = new Map(currentImages.map((image) => [image.id, {
    storagePath: image.storagePath,
    publicUrl: image.publicUrl,
  }]));

  if (currentImages.length === 0 && currentProduct.imageUrl) {
    const legacyEntry = parsedGallery.data.entries.find((entry) => entry.id === "legacy");
    const legacyPath = getProductImagePath(currentProduct.imageUrl);
    if (
      legacyEntry?.kind === "existing"
      && legacyEntry.publicUrl === currentProduct.imageUrl
      && legacyEntry.storagePath === legacyPath
    ) {
      trustedImages.set("legacy", {
        storagePath: legacyPath,
        publicUrl: legacyEntry.publicUrl,
      });
    }
  }

  const preparedGallery = parsedGallery.data.changed
    ? await prepareGallery(
        parsedGallery.data,
        galleryFiles,
        category.slug,
        currentProduct.code,
        trustedImages,
      )
    : null;

  if (preparedGallery?.status === "error") {
    await cleanupUploadedImages(preparedGallery.uploadedPaths);
    return { status: "error", message: preparedGallery.message };
  }

  const result = await updateProduct(
    productId,
    parsedProduct.data as ProductInput,
  );

  if (result.status !== "success") {
    if (preparedGallery?.status === "success") {
      await cleanupUploadedImages(preparedGallery.uploadedPaths);
    }
    return mutationErrorState(result.status);
  }

  if (preparedGallery?.status === "success") {
    if (!await replaceProductImages(productId, preparedGallery.images)) {
      await cleanupUploadedImages(preparedGallery.uploadedPaths);
      return { status: "error", message: "Los datos se guardaron, pero no se pudo actualizar la galería." };
    }
  }

  revalidateProductViews(productId);
  redirect("/admin");
}

export async function deactivateProductAction(productId: string) {
  const result = await deactivateProduct(productId);

  if (result.status !== "success") {
    throw new Error("No se pudo desactivar el producto");
  }

  revalidateProductViews();
}

export async function reactivateProductAction(productId: string) {
  const result = await reactivateProduct(productId);

  if (result.status !== "success") {
    throw new Error("No se pudo restaurar el producto");
  }

  revalidateProductViews();
}
