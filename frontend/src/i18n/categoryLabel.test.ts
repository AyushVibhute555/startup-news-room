import { describe, expect, it } from "vitest";
import i18n from "./index";
import { formatCategorySlug, getCategoryLabel } from "./categoryLabel";

describe("formatCategorySlug", () => {
  it("loads the English interface strings used across the site", () => {
    const english = i18n.getFixedT("en");
    expect(english("header.live")).toBe("Live");
    expect(english("nav.all")).toBe("All");
    expect(english("home.topStories")).toBe("Top stories");
    expect(english("time.hoursAgo", { count: 2 })).toBe("2h ago");
  });

  it("formats hyphenated slugs and preserves common acronyms", () => {
    expect(formatCategorySlug("ipo-markets")).toBe("IPO Markets");
  });

  it("uses localized labels when present and readable fallbacks for new categories", () => {
    expect(getCategoryLabel("funding", i18n.t)).toBe("Funding");
    expect(getCategoryLabel("ipo-markets", i18n.t)).toBe("IPOs & Markets");
    expect(getCategoryLabel("ipo-markets", i18n.t, "ipo-markets")).toBe("IPOs & Markets");
  });

  it("shows a safe label instead of exposing missing category values", () => {
    expect(getCategoryLabel("undefined", i18n.t)).toBe("News");
    expect(getCategoryLabel(undefined, i18n.t)).toBe("News");
  });

  it("uses stable English labels for every built-in category", () => {
    const categorySlugs = [
      "funding",
      "launches",
      "ai",
      "fintech",
      "founders",
      "ipo-markets",
      "policy",
    ];
    const english = i18n.getFixedT("en");
    for (const slug of categorySlugs) {
      expect(getCategoryLabel(slug, english)).toBeTruthy();
    }
    expect(getCategoryLabel("saas", english)).toBe("SaaS");
  });
});
