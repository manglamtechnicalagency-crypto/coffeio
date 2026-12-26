import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { cafe } from '@/lib/menu'
import './globals.css'

const bricolage = localFont({
  src: '../public/fonts/bricolage-grotesque.woff2',
  weight: '200 800',
  variable: '--font-bricolage',
  display: 'swap',
})

const dmSans = localFont({
  src: '../public/fonts/dm-sans.woff2',
  weight: '100 1000',
  variable: '--font-dm-sans',
  display: 'swap',
})

const caveat = localFont({
  src: '../public/fonts/caveat.woff2',
  weight: '400 700',
  variable: '--font-caveat',
  display: 'swap',
})

const siteUrl = 'https://coffeio.pages.dev'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Coffeio | Bikaner in Three Sips',
  description:
    'Explore Coffeio’s coffee, iced drinks, food and desserts in JNV Colony, Bikaner. Find directions or order online.',
  robots: { index: true, follow: true },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: siteUrl,
    siteName: 'Coffeio',
    title: 'Coffeio | Bikaner in Three Sips',
    description:
      'Explore Coffeio’s coffee, iced drinks, food and desserts in JNV Colony, Bikaner. Find directions or order online.',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Coffeio — Bikaner in Three Sips',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Coffeio | Bikaner in Three Sips',
    description:
      'Explore Coffeio’s coffee, iced drinks, food and desserts in JNV Colony, Bikaner.',
    images: ['/images/og-image.jpg'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#fff6e8',
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CafeOrCoffeeShop',
  name: 'Coffeio',
  url: siteUrl,
  telephone: cafe.phone,
  image: `${siteUrl}/images/og-image.jpg`,
  address: {
    '@type': 'PostalAddress',
    streetAddress: '4D, 21, Sector 4, JNV Colony',
    addressLocality: 'Bikaner',
    addressRegion: 'Rajasthan',
    postalCode: '334003',
    addressCountry: 'IN',
  },
  hasMenu: cafe.menu,
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-IN"
      suppressHydrationWarning
      className={`${bricolage.variable} ${dmSans.variable} ${caveat.variable} no-js`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: "document.documentElement.classList.replace('no-js','js')",
          }}
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
          }}
        />
        {children}
      </body>
    </html>
  )
}
