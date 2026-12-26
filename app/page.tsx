import type { Metadata } from 'next'
import { CafePage } from '@/components/cafe-page'
import { cafe } from '@/lib/menu'

const siteUrl = 'https://coffeio.pages.dev/'

export const metadata: Metadata = {
  robots: { index: true, follow: true },
  alternates: { canonical: siteUrl },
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
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CafeOrCoffeeShop',
  name: 'Coffeio',
  url: siteUrl,
  telephone: cafe.phone,
  image: `${siteUrl}images/og-image.jpg`,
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

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <CafePage />
    </>
  )
}
