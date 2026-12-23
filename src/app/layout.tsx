import type { Metadata } from 'next'
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google'
import { GoogleAnalytics } from '@/components/analytics/GoogleAnalytics'
import {
  Footer,
  Header,
  MobileStickyBar,
  TopUtilityBar,
} from '@/components/layout'
import { JsonLd } from '@/components/seo/JsonLd'
import { WebMcpTools } from '@/components/seo/WebMcpTools'
import { DemoBookingModal } from '@/components/ui/DemoBookingModal'
import { ThankYouModal } from '@/components/ui/ThankYouModal'
import { MotionProvider } from '@/components/ui/MotionProvider'
import DograhVoiceWidget from '@/components/voice/DograhVoiceWidget'
import { SITE_CONFIG } from '@/lib/constants/site'
import { buildOrganizationSchema } from '@/lib/seo/schema'
import './globals.css'

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
  title: {
    default: "Aviators Of Tomorrow — India's #1 DGCA Ground School",
    template: '%s | Aviators Of Tomorrow',
  },
  description:
    "Aviators Of Tomorrow — India's #1 DGCA Ground School led by Airline Captains in Dwarka Delhi & Live Online. Call +91 93106 70588.",
  icons: {
    icon: '/images/aot-icon.webp',
    apple: '/images/aot-icon.webp',
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_CONFIG.url,
    siteName: SITE_CONFIG.name,
    title: "Aviators Of Tomorrow — India's #1 DGCA Ground School",
    description:
      "Aviators Of Tomorrow — India's #1 DGCA Ground School. Call +91 93106 70588.",
    images: [
      {
        url: '/images/og-banner.jpg',
        width: 1200,
        height: 630,
        alt: "Aviators Of Tomorrow — India's #1 DGCA Ground School",
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Aviators Of Tomorrow — India's #1 DGCA Ground School",
    description:
      "Aviators Of Tomorrow — India's #1 DGCA Ground School. Call +91 93106 70588.",
    images: ['/images/og-banner.jpg'],
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}>
      <body className="flex min-h-screen flex-col bg-white font-sans text-slate-900 selection:bg-sky-200 selection:text-cockpit-navy">
        <JsonLd data={buildOrganizationSchema()} />
        <MotionProvider>
          <TopUtilityBar />
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileStickyBar />
          <DograhVoiceWidget />
          <DemoBookingModal />
          <ThankYouModal />
        </MotionProvider>
        <GoogleAnalytics />
        <WebMcpTools />
      </body>
    </html>
  )
}
