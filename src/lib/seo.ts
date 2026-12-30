import type { Metadata } from 'next';
import { site } from './site';

type SeoInput = {
  title: string;
  description: string;
  /** Path only, e.g. "/work" — used for the canonical URL. */
  path?: string;
  keywords?: string[];
  type?: 'website' | 'article';
  publishedTime?: string;
  noIndex?: boolean;
};

/**
 * Builds a complete, consistent metadata object: canonical URL, Open Graph
 * and Twitter cards. `metadataBase` in the root layout resolves relative URLs.
 */
export function createMetadata({
  title,
  description,
  path = '/',
  keywords,
  type = 'website',
  publishedTime,
  noIndex = false,
}: SeoInput): Metadata {
  const url = path === '/' ? site.url : `${site.url}${path}`;
  const fullTitle = path === '/' ? title : `${title} — ${site.name}`;

  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large' } },
    openGraph: {
      type,
      url,
      siteName: site.name,
      title: fullTitle,
      description,
      locale: site.locale,
      ...(publishedTime ? { publishedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      site: site.twitter,
      creator: site.twitter,
      title: fullTitle,
      description,
    },
  };
}
