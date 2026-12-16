import type { Story } from "@/types/story";

const invalidCategorySlugs = new Set(["", "undefined", "null", "none"]);

export function normalizeCategorySlug(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const slug = value.trim().toLowerCase();
  if (invalidCategorySlugs.has(slug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return undefined;
  }
  return slug;
}

export function normalizeStoryCategories(story: Pick<Story, "categories" | "category">): string[] {
  const categories = (Array.isArray(story.categories) ? story.categories : [])
    .map(normalizeCategorySlug)
    .filter((slug): slug is string => slug !== undefined);
  if (categories.length > 0) return [...new Set(categories)];

  const legacyCategory = normalizeCategorySlug(story.category);
  return legacyCategory ? [legacyCategory] : [];
}

export function getPrimaryCategorySlug(
  story: Pick<Story, "categories" | "category">,
): string | undefined {
  return normalizeStoryCategories(story)[0];
}
