import type { IncomingMessage, ServerResponse } from "node:http";

const STORY_API_URL = "https://startup-news-room-api.onrender.com/api/v1";
const SITE_URL = "https://startupnewsroom.in";

interface StorySeoData {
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
  let result = titleTag.test(html)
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

  for (const { pattern, tag } of metadata) {
    result = replaceHeadTag(result, pattern, tag);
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
        author: { "@type": "Organization", name: story.author || "SNR Desk" },
        publisher: { "@id": organizationId },
      },
    ],
  };
  const safeStructuredData = JSON.stringify(articleSchema).replace(/</g, "\\u003c");
  const schemaTag = `<script type="application/ld+json">${safeStructuredData}</script>`;
  const schemaPattern =
    /<script\b(?=[^>]*\btype=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi;

  return replaceHeadTag(result, schemaPattern, schemaTag);
}

function htmlResponse(
  body: string,
  status = 200,
  cacheControl = "public, s-maxage=60, stale-while-revalidate=300",
): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(request: Request): Promise<Response> {
  const requestUrl = new URL(request.url);
  const slug = requestUrl.searchParams.get("slug");
  const containsControlCharacter = slug
    ? [...slug].some((character) => character.charCodeAt(0) <= 0x1f)
    : false;
  if (
    !slug ||
    slug.length > 200 ||
    slug.includes("/") ||
    slug.includes("\\") ||
    containsControlCharacter
  ) {
    return new Response("A valid story slug is required.", {
      status: 400,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  let indexHtml: string | undefined;
  try {
    const indexResponse = await fetch(`${SITE_URL}/index.html`, {
      signal: AbortSignal.timeout(7000),
    });
    if (!indexResponse.ok) {
      throw new Error(`Could not load built app HTML (${indexResponse.status})`);
    }
    indexHtml = await indexResponse.text();

    const storyResponse = await fetch(`${STORY_API_URL}/stories/${encodeURIComponent(slug)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(7000),
    });
    if (!storyResponse.ok) {
      console.error("Story metadata request failed", { slug, status: storyResponse.status });
      return htmlResponse(indexHtml, 200, "no-store");
    }

    const payload = (await storyResponse.json()) as { data?: StorySeoData };
    const story = payload.data;
    if (
      !story ||
      typeof story.slug !== "string" ||
      typeof story.title !== "string" ||
      typeof story.summary !== "string" ||
      typeof story.imageUrl !== "string"
    ) {
      throw new Error("Story API returned incomplete metadata");
    }

    return htmlResponse(injectStorySeoHtml(indexHtml, story, SITE_URL));
  } catch (error) {
    console.error("Story page rendering failed", { slug, error });
    if (indexHtml) return htmlResponse(indexHtml, 200, "no-store");
    return new Response("Unable to load this story right now.", {
      status: 503,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }
}

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void> {
  if (request.method !== "GET") {
    response.statusCode = 405;
    response.setHeader("Allow", "GET");
    response.end("Method not allowed");
    return;
  }

  const host = request.headers.host ?? "startupnewsroom.in";
  const requestUrl = new URL(request.url ?? "/", `https://${host}`);
  const result = await GET(new Request(requestUrl));
  response.statusCode = result.status;
  result.headers.forEach((value, name) => response.setHeader(name, value));
  response.end(await result.text());
}
