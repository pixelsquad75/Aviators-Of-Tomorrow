import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const wpBlogs = require('./src/data/wp-blogs.json')

const RESERVED_ROOT_SLUGS = new Set([
  'about-us',
  'airline-preparation-classes',
  'blogs',
  'book-free-counseling',
  'contact',
  'disclaimer',
  'eligibility-quiz',
  'faculty-and-mentors',
  'faqs',
  'jobs',
  'payments',
  'pilot-guide',
  'privacy-policy',
  'programs',
  'refund-and-scholarship-policy',
  'student-results-hall-of-fame',
  'terms-and-conditions',
])

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  },
  async headers() {
    return [
      {
        source: '/',
        headers: [
          {
            key: 'Link',
            value:
              '</llms.txt>; rel="alternate"; type="text/plain"; title="LLM Summary", </sitemap.xml>; rel="sitemap"; type="application/xml"',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(self), geolocation=(), payment=()',
          },
          { key: 'X-DNS-Prefetch-Control', value: 'on' },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.dograh.com https://www.googletagmanager.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; media-src 'self' blob: https://*.dograh.com; connect-src 'self' https://*.supabase.co https://*.dograh.com wss://*.dograh.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com; frame-src 'self' https://*.dograh.com https://www.google.com https://maps.google.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self';",
          },
        ],
      },
      ...(process.env.NODE_ENV === 'production'
        ? [
            {
              source: '/images/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
            {
              source: '/videos/:path*',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=31536000, immutable',
                },
              ],
            },
            {
              // Zero-cookie edge cache directive for public informational pages in production
              source: '/((?!api|admin|mock-test/portal).*)',
              headers: [
                {
                  key: 'Cache-Control',
                  value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
                },
              ],
            },
          ]
        : []),
    ]
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'join.aviatorsoftomorrow.com' }],
        destination: 'https://aviatorsoftomorrow.com/book-free-counseling',
        permanent: true,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'aot.aviatorsoftomorrow.com' }],
        destination: 'https://aviatorsoftomorrow.com/',
        permanent: true,
      },
      {
        source: '/best-pilot-training-in-india-2',
        destination: '/programs/dgca-cpl-ground-classes',
        permanent: true,
      },
      {
        source: '/best-pilot-training-institute-in-india',
        destination: '/',
        permanent: true,
      },
      {
        source: '/pilot-training-institute',
        destination: '/programs/dgca-cpl-ground-classes',
        permanent: true,
      },
      {
        source: '/commercial-pilot-license-cpl',
        destination: '/programs/dgca-cpl-ground-classes',
        permanent: true,
      },
      {
        source: '/commercial-pilot-license',
        destination: '/programs/dgca-cpl-ground-classes',
        permanent: true,
      },
      {
        source: '/airline-transport-pilot-license',
        destination: '/programs/atpl-ground-classes',
        permanent: true,
      },
      {
        source: '/cadet-pilot-programme',
        destination: '/programs/air-india-cadet-programme',
        permanent: true,
      },
      {
        source: '/aircraft-type-rating',
        destination: '/programs/type-rating-prep',
        permanent: true,
      },
      {
        source: '/dgca-class-1-medical',
        destination: '/pilot-guide/dgca-class-1-medical',
        permanent: true,
      },
      {
        source: '/dgca-class-2-medical',
        destination: '/pilot-guide/dgca-class-2-medical',
        permanent: true,
      },
      {
        source: '/dgca-computer-number-application-assistance',
        destination: '/pilot-guide/dgca-computer-number',
        permanent: true,
      },
      {
        source: '/how-to-become-a-pilot-after-12th',
        destination: '/pilot-guide/how-to-become-a-pilot-in-india',
        permanent: true,
      },
      {
        source: '/how-to-become-a-pilot-after-12th-complete-guide',
        destination: '/pilot-guide/how-to-become-a-pilot-in-india',
        permanent: true,
      },
      {
        source: '/free-pilot-career-counselling',
        destination: '/book-free-counseling',
        permanent: true,
      },
      {
        source: '/aviators-of-tomorrow-reviews',
        destination: '/student-results-hall-of-fame',
        permanent: true,
      },
      {
        source: '/about-us-best-pilot-training-institute',
        destination: '/about-us',
        permanent: true,
      },
      {
        source: '/refund-and-scholarship-policy',
        destination: '/refund-policy',
        permanent: true,
      },
      {
        source: '/pilot-guide/pilot-salary-in-india-2026',
        destination: '/pilot-guide/pilot-salary-in-india-2027',
        permanent: true,
      },
      {
        source: '/blogs/dgca-exam-calendar-strategy-2026',
        destination: '/blogs/dgca-exam-calendar-strategy-2027',
        permanent: true,
      },
      {
        source: '/blogs/choosing-flying-school-india-vs-south-africa-2026',
        destination: '/blogs/choosing-flying-school-india-vs-south-africa-2027',
        permanent: true,
      },
      {
        source: '/category/:slug*',
        destination: '/blogs',
        permanent: true,
      },
      ...wpBlogs
        .filter((post) => post.slug && post.slug.includes('2027'))
        .flatMap((post) => {
          const oldSlug = post.slug.replace(/2027/g, '2026')
          return [
            {
              source: `/${oldSlug}`,
              destination: `/blogs/${post.slug}`,
              permanent: true,
            },
            {
              source: `/blogs/${oldSlug}`,
              destination: `/blogs/${post.slug}`,
              permanent: true,
            },
          ]
        }),
      {
        source: '/terms-of-service',
        destination: '/terms-and-conditions',
        permanent: true,
      },
      {
        source: '/aviators-of-tomorrow-dehradun',
        destination: '/pilot-training-in-delhi',
        permanent: true,
      },
      {
        source: '/best-pilot-training-in-dehradun',
        destination: '/pilot-training-in-delhi',
        permanent: true,
      },
      ...wpBlogs
        .filter((post) => post.slug && !RESERVED_ROOT_SLUGS.has(post.slug))
        .map((post) => ({
          source: `/${post.slug}`,
          destination: `/blogs/${post.slug}`,
          permanent: true,
        })),
    ]
  },
}

export default nextConfig
