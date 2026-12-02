const KYXGO_ORIGIN = "https://kyxgo.dpdns.org";

export function createCanonicalLink(path: string) {
  const pagePath = path.startsWith("/") ? path : `/${path}`;
  return { rel: "canonical", href: `${KYXGO_ORIGIN}${pagePath}` };
}

export function createPageMeta(title: string, description: string, path: string) {
  const pagePath = path.startsWith("/") ? path : `/${path}`;
  return [
    { title },
    { name: "description", content: description },
    { name: "application-name", content: "Kyxgo Technology" },
    { name: "author", content: "Aditya Rai — Kyxgo Technology" },
    { property: "og:site_name", content: "Kyxgo Technology" },
    { property: "og:url", content: `${KYXGO_ORIGIN}${pagePath}` },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
  ];
}
