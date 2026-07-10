// Convert product name to URL-friendly slug
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")   // remove special chars
    .replace(/\s+/g, "-")       // spaces → hyphens
    .replace(/-+/g, "-");       // collapse multiple hyphens
}
