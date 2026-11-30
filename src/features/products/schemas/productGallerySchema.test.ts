import { describe, expect, it } from "vitest";
import { maxProductImages, productGalleryStateSchema } from "./productGallerySchema";

describe("productGalleryStateSchema", () => {
  it("preserves image order and the selected primary image", () => {
    const result = productGalleryStateSchema.parse({
      changed: true,
      primaryId: "new-1",
      entries: [
        { id: "existing-1", kind: "existing", storagePath: "peluches/PEL-0001/a.webp", publicUrl: "https://example.com/a.webp" },
        { id: "new-1", kind: "new", fileIndex: 0 },
      ],
    });

    expect(result.entries.map((entry) => entry.id)).toEqual(["existing-1", "new-1"]);
    expect(result.primaryId).toBe("new-1");
  });

  it("rejects more than the configured image limit", () => {
    const entries = Array.from({ length: maxProductImages + 1 }, (_, index) => ({
      id: `image-${index}`,
      kind: "new" as const,
      fileIndex: index,
    }));

    expect(productGalleryStateSchema.safeParse({ changed: true, primaryId: "image-0", entries }).success).toBe(false);
  });

  it("rejects duplicated files and a missing primary image", () => {
    const duplicatedFiles = productGalleryStateSchema.safeParse({
      changed: true,
      primaryId: "missing",
      entries: [
        { id: "image-1", kind: "new", fileIndex: 0 },
        { id: "image-2", kind: "new", fileIndex: 0 },
      ],
    });

    expect(duplicatedFiles.success).toBe(false);
  });

  it("allows removing every image when no primary is selected", () => {
    expect(productGalleryStateSchema.safeParse({
      changed: true,
      primaryId: null,
      entries: [],
    }).success).toBe(true);
  });
});
