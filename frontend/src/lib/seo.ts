/**
 * Centralized SEO & Canonical URL Utilities for SHAHIN Motors Public Showroom.
 *
 * Guarantees consistent metadataBase, localized canonical URLs, and hreflang alternates
 * across static, dynamic, and localized pages without localhost leakage in production.
 */

export function getSiteUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
    return envUrl.replace(/\/+$/, '');
  }
  return 'https://ztrmotors.com';
}

export interface RouteAlternates {
  canonical: string;
  languages: {
    en: string;
    ar: string;
    'x-default': string;
  };
}

export function getAlternateUrls(path: string, locale: string): RouteAlternates {
  const siteUrl = getSiteUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const suffix = cleanPath === '/' ? '' : cleanPath;

  return {
    canonical: `${siteUrl}/${locale}${suffix}`,
    languages: {
      en: `${siteUrl}/en${suffix}`,
      ar: `${siteUrl}/ar${suffix}`,
      'x-default': `${siteUrl}/en${suffix}`,
    },
  };
}
