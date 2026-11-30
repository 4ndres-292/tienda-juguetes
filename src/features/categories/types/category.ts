export type AdminCategory = {
  id: string;
  name: string;
  slug: string;
  codePrefix: string;
  description: string | null;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  productCount: number;
  hasCodeHistory: boolean;
};

export type CategoryInput = {
  name: string;
  slug: string;
  codePrefix: string;
  description: string | null;
  isActive: boolean;
  displayOrder: number;
};

export type CategoryMutationStatus =
  | "success"
  | "duplicate_slug"
  | "duplicate_prefix"
  | "prefix_in_use"
  | "not_found"
  | "has_products"
  | "has_code_history"
  | "error";

export type CategoryMutationResult =
  | { status: "success"; category?: AdminCategory }
  | { status: Exclude<CategoryMutationStatus, "success"> };
