import { Helmet } from "react-helmet-async";
import type { Story } from "@/types/story";
import { SITE_URL } from "@/lib/site";

const pageTitle = "Startup News Room | Indian Startup & Tech News";
const pageDescription =
  "Read breaking Indian startup news, venture capital funding deals, founder stories, and tech trends daily on Startup Newsroom.";
const logoUrl = `${SITE_URL}/startup_news_room_logo.jpg`;
const organizationId = `${SITE_URL}/#organization`;
const websiteId = `${SITE_URL}/#website`;
const webpageId = `${SITE_URL}/#webpage`;

type HomeSEOProps = {
  latestArticles?: Pick<Story, "slug" | "title" | "publishedAt">[];
};

export function HomeSEO({ latestArticles = [] }: HomeSEOProps) {
  const articles = [...latestArticles]
    .sort((a, b) => (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0))
    .slice(0, 10);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "NewsMediaOrganization",
        "@id": organizationId,
        name: "Startup News Room",
        alternateName: ["Startup Newsroom", "StartupNewsroom.in"],
        url: `${SITE_URL}/`,
        logo: {
          "@type": "ImageObject",
          url: logoUrl,
          width: 750,
          height: 400,
        },
        description:
          "Daily startup news, funding coverage and technology updates from Bengaluru, India.",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Bengaluru",
          addressRegion: "Karnataka",
          addressCountry: "IN",
        },
        sameAs: ["https://www.linkedin.com/company/startup-news-room/"],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${SITE_URL}/`,
        name: "Startup News Room",
        publisher: { "@id": organizationId },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "CollectionPage",
        "@id": webpageId,
        url: `${SITE_URL}/`,
        name: pageTitle,
        isPartOf: { "@id": websiteId },
        about: { "@id": organizationId },
        description: pageDescription,
        inLanguage: "en-IN",
      },
      ...(articles.length > 0
        ? [
            {
              "@type": "ItemList",
              "@id": `${SITE_URL}/#latest-stories`,
              name: "Latest Startup News",
              isPartOf: { "@id": webpageId },
              itemListElement: articles.map((article, index) => ({
                "@type": "ListItem",
                position: index + 1,
                url: `${SITE_URL}/news/${encodeURIComponent(article.slug)}`,
                name: article.title,
              })),
            },
          ]
        : []),
    ],
  };
  const safeStructuredData = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return (
    <Helmet>
      <title>{pageTitle}</title>
      <meta name="description" content={pageDescription} />
      <meta
        name="keywords"
        content="startup news, Indian startup news, startup funding news, Bengaluru startups, tech news India"
      />
      <meta name="robots" content="index, follow, max-image-preview:large" />
      <link rel="canonical" href={`${SITE_URL}/`} />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content="Startup News Room" />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDescription} />
      <meta property="og:url" content={`${SITE_URL}/`} />
      <meta property="og:image" content={logoUrl} />
      <meta property="og:image:alt" content="Startup News Room" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDescription} />
      <meta name="twitter:image" content={logoUrl} />

      <script type="application/ld+json">{safeStructuredData}</script>
    </Helmet>
  );
}
