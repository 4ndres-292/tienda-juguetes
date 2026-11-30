import { describe, expect, it } from "vitest";
import {
  moveGalleryEntry,
  removeGalleryEntry,
} from "@/features/products/utils/productGalleryState";

const images = [{ id: "primary" }, { id: "second" }, { id: "third" }];

describe("moveGalleryEntry", () => {
  it("reorders an image without changing the others", () => {
    expect(moveGalleryEntry(images, 1, -1).map((image) => image.id)).toEqual([
      "second",
      "primary",
      "third",
    ]);
  });

  it("preserves the gallery when the destination is outside its bounds", () => {
    expect(moveGalleryEntry(images, 0, -1)).toBe(images);
  });
});

describe("removeGalleryEntry", () => {
  it("selects the first remaining image when the primary image is removed", () => {
    expect(removeGalleryEntry(images, "primary", "primary")).toEqual({
      entries: [{ id: "second" }, { id: "third" }],
      primaryId: "second",
    });
  });

  it("preserves the primary image when another image is removed", () => {
    expect(removeGalleryEntry(images, "primary", "second")).toEqual({
      entries: [{ id: "primary" }, { id: "third" }],
      primaryId: "primary",
    });
  });
});
