export function teamHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Sunrich Team` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · Sunrich Team` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
