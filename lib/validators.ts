export function isValidExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function requireDocumentParent(itemId?: string | null, categoryId?: string | null) {
  const hasItem = Boolean(itemId);
  const hasCategory = Boolean(categoryId);

  return (hasItem && !hasCategory) || (!hasItem && hasCategory);
}
