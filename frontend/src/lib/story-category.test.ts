import { describe, expect, it } from "vitest";
import {
  getPrimaryCategorySlug,
  normalizeCategorySlug,
  normalizeStoryCategories,
} from "./story-category";

describe("story category normalization", () => {
  it("drops empty and stringified missing category values", () => {
    expect(
      normalizeStoryCategories({ categories: ["undefined", "", "Fintech"], category: "null" }),
    ).toEqual(["fintech"]);
    expect(normalizeCategorySlug(undefined)).toBeUndefined();
    expect(getPrimaryCategorySlug({ categories: ["undefined"], category: "null" })).toBeUndefined();
  });

  it("falls back to a valid legacy category when modern categories are absent", () => {
    expect(normalizeStoryCategories({ categories: [], category: " IPO-Markets " })).toEqual([
      "ipo-markets",
    ]);
  });
});
