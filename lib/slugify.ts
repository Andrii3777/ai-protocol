const NON_ALPHANUMERIC = /[^a-z0-9\s-]/g;
const WHITESPACE = /\s+/g;
const DUPLICATE_DASHES = /-+/g;

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(NON_ALPHANUMERIC, "")
    .replace(WHITESPACE, "-")
    .replace(DUPLICATE_DASHES, "-")
    .replace(/^-|-$/g, "");
}
