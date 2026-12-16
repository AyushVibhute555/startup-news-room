import type { TFunction } from "i18next";
import { normalizeCategorySlug } from "@/lib/story-category";

const ACRONYMS: Record<string, string> = {
  ai: "AI",
  api: "API",
  b2b: "B2B",
  b2c: "B2C",
  esg: "ESG",
  ev: "EV",
  hr: "HR",
  ipo: "IPO",
  saas: "SaaS",
  uk: "UK",
  usa: "USA",
  vc: "VC",
};

export function formatCategorySlug(slug: string): string {
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => {
      const lower = part.toLowerCase();
      return ACRONYMS[lower] ?? `${lower[0]?.toUpperCase() ?? ""}${lower.slice(1)}`;
    })
    .join(" ");
}

export function getCategoryLabel(
  slug: string | null | undefined,
  t: TFunction,
  name?: string,
): string {
  const safeSlug = normalizeCategorySlug(slug);
  const normalizedName = name?.trim();
  const safeName =
    normalizedName && !["undefined", "null", "none"].includes(normalizedName.toLowerCase())
      ? normalizedName
      : undefined;
  const fallbackName = safeSlug
    ? safeName && safeName.toLowerCase().replace(/\s+/g, "-") !== safeSlug
      ? safeName
      : formatCategorySlug(safeSlug)
    : safeName || "News";

  return safeSlug
    ? t(`categories.${safeSlug}`, {
        defaultValue: fallbackName,
      })
    : fallbackName;
}
