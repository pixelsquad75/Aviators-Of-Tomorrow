import type { Metadata } from 'next'
import { SITE_CONFIG } from '@/lib/constants/site'

interface RouteSeoOptions {
  title: string
  description: string
  path: string
  image?: string
}

function clampText(text: string, maxLength: number): string {
  const clean = text.trim().replace(/\s+/g, ' ')
  if (clean.length <= maxLength) return clean
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`
}

/**
 * Generates strict AEO/SEO route metadata enforcing <=60 char titles,
 * <=155 char descriptions, self-referencing canonical URLs, and 1200x630 OpenGraph images.
 */
export function buildRouteMetadata({ title, description, path, image }: RouteSeoOptions): Metadata {
  const safeTitle = clampText(title, 60)
  const safeDescription = clampText(description, 155)
  const canonicalUrl = `${SITE_CONFIG.url}${path}`
  const ogImage = image || '/images/og-banner.jpg'

  return {
    title: {
      absolute: safeTitle,
    },
    description: safeDescription,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: canonicalUrl,
      siteName: SITE_CONFIG.name,
      title: safeTitle,
      description: safeDescription,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${SITE_CONFIG.name} — ${safeTitle}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: safeTitle,
      description: safeDescription,
      images: [ogImage],
    },
  }
}
