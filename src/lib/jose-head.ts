export function joseHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · Sérgio` },
      { name: 'description', content: description },
      { property: 'og:title', content: `${title} · Sérgio` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  };
}