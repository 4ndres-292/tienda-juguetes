export type GalleryStateEntry = {
  id: string;
};

export type GalleryRemovalResult<TEntry extends GalleryStateEntry> = {
  entries: TEntry[];
  primaryId: string | null;
};

export function moveGalleryEntry<TEntry extends GalleryStateEntry>(
  entries: TEntry[],
  index: number,
  offset: number,
): TEntry[] {
  const targetIndex = index + offset;

  if (index < 0 || index >= entries.length || targetIndex < 0 || targetIndex >= entries.length) {
    return entries;
  }

  const reorderedEntries = [...entries];
  [reorderedEntries[index], reorderedEntries[targetIndex]] = [
    reorderedEntries[targetIndex],
    reorderedEntries[index],
  ];
  return reorderedEntries;
}

export function removeGalleryEntry<TEntry extends GalleryStateEntry>(
  entries: TEntry[],
  primaryId: string | null,
  entryId: string,
): GalleryRemovalResult<TEntry> {
  const remainingEntries = entries.filter((entry) => entry.id !== entryId);
  const nextPrimaryId = primaryId === entryId
    ? remainingEntries[0]?.id ?? null
    : primaryId;

  return { entries: remainingEntries, primaryId: nextPrimaryId };
}
