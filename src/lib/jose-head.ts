export function joseHead(title: string, description: string) {
  return { meta: [{ title: `${title} · José` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} · José` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }] };
}