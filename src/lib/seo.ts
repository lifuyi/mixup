import { SITE } from '../site.config';

export function abs(path: string): string {
  return new URL(path, SITE.url).href;
}

export function breadcrumbLd(items: { name: string; href: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: abs(it.href),
    })),
  };
}

export const organizationLd = {
  '@type': 'Organization',
  name: SITE.name,
  url: SITE.url,
};
