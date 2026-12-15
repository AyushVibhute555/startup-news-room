export interface StorySeoData {
  slug: string;
  title: string;
  summary: string;
  imageUrl: string;
  publishedAt?: string;
  author?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceHeadTag(html: string, pattern: RegExp, tag: string): string {
  const withoutExisting = html.replace(pattern, "");
  return withoutExisting.replace(/<\/head>/i, `${tag}\n</head>`);
}

function metaPattern(attribute: "name" | "property", value: string): RegExp {
  return new RegExp(`<meta\\b(?=[^>]*\\b${attribute}=["']${escapeRegExp(value)}["'])[^>]*>`, "gi");
}

export function injectStorySeoHtml(html: string, story: StorySeoData, siteUrl: string): string {
  const title = `${story.title} | Startup News Room`;
  const pageUrl = `${siteUrl.replace(/\/+$/, "")}/news/${encodeURIComponent(story.slug)}`;
  const safeTitle = escapeHtml(title);
  const safeSummary = escapeHtml(story.summary);
  const safeImageUrl = escapeHtml(story.imageUrl);
  const safePageUrl = escapeHtml(pageUrl);
  const safeSiteUrl = escapeHtml(siteUrl.replace(/\/+$/, ""));

  const titleTag = /<title\b[^>]*>[\s\S]*?<\/title>/i;
  const result = titleTag.test(html)
    ? html.replace(titleTag, `<title>${safeTitle}</title>`)
    : html.replace(/<\/head>/i, `<title>${safeTitle}</title>\n</head>`);

  const metadata = [
    {
      pattern: metaPattern("name", "description"),
      tag: `<meta name="description" content="${safeSummary}" />`,
    },
    {
      pattern: /<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi,
      tag: `<link rel="canonical" href="${safePageUrl}" />`,
    },
    {
      pattern: metaPattern("property", "og:type"),
      tag: '<meta property="og:type" content="article" />',
    },
    {
      pattern: metaPattern("property", "og:title"),
      tag: `<meta property="og:title" content="${safeTitle}" />`,
    },
    {
      pattern: metaPattern("property", "og:description"),
      tag: `<meta property="og:description" content="${safeSummary}" />`,
    },
    {
      pattern: metaPattern("property", "og:image"),
      tag: `<meta property="og:image" content="${safeImageUrl}" />`,
    },
    {
      pattern: metaPattern("property", "og:image:alt"),
      tag: `<meta property="og:image:alt" content="${safeTitle}" />`,
    },
    {
      pattern: metaPattern("property", "og:url"),
      tag: `<meta property="og:url" content="${safePageUrl}" />`,
    },
    {
      pattern: metaPattern("property", "og:site_name"),
      tag: '<meta property="og:site_name" content="Startup News Room" />',
    },
    {
      pattern: metaPattern("name", "twitter:card"),
      tag: '<meta name="twitter:card" content="summary_large_image" />',
    },
    {
      pattern: metaPattern("name", "twitter:title"),
      tag: `<meta name="twitter:title" content="${safeTitle}" />`,
    },
    {
      pattern: metaPattern("name", "twitter:description"),
      tag: `<meta name="twitter:description" content="${safeSummary}" />`,
    },
    {
      pattern: metaPattern("name", "twitter:image"),
      tag: `<meta name="twitter:image" content="${safeImageUrl}" />`,
    },
  ];

  let updatedHtml = result;
  for (const { pattern, tag } of metadata) {
    updatedHtml = replaceHeadTag(updatedHtml, pattern, tag);
  }

  const organizationId = `${safeSiteUrl}/#organization`;
  const publishedAt =
    story.publishedAt && !Number.isNaN(Date.parse(story.publishedAt))
      ? story.publishedAt
      : undefined;
  const articleSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": organizationId,
        name: "Startup News Room",
        url: `${safeSiteUrl}/`,
        logo: {
          "@type": "ImageObject",
          url: `${safeSiteUrl}/startup_news_room_logo.jpg`,
        },
        sameAs: ["https://www.linkedin.com/company/startup-news-room/"],
      },
      {
        "@type": "NewsArticle",
        "@id": `${safePageUrl}#article`,
        mainEntityOfPage: { "@type": "WebPage", "@id": safePageUrl },
        headline: story.title,
        description: story.summary,
        image: [story.imageUrl],
        ...(publishedAt ? { datePublished: publishedAt } : {}),
        author: {
          "@type": "Organization",
          name: story.author || "SNR Desk",
        },
        publisher: { "@id": organizationId },
      },
    ],
  };
  const safeStructuredData = JSON.stringify(articleSchema).replace(/</g, "\\u003c");
  const schemaTag = `<script type="application/ld+json">${safeStructuredData}</script>`;
  const schemaPattern =
    /<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi;
  updatedHtml = replaceHeadTag(updatedHtml, schemaPattern, schemaTag);

  return updatedHtml;
}
