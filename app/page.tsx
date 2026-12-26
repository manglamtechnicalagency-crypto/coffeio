import type { Metadata } from 'next'
import { CafePage } from '@/components/cafe-page'
import { VisitNotes } from '@/components/visit-notes'
import { cafeGraph, pageDescription, pageTitle, shareImage, siteUrl } from '@/lib/cafe-search'

export const metadata: Metadata = {
  title: pageTitle, description: pageDescription,
  alternates: { canonical: siteUrl },
  openGraph: {
    type: 'website', locale: 'en_IN', url: siteUrl, siteName: 'Coffeio',
    title: pageTitle, description: pageDescription, images: [shareImage],
  },
  twitter: {
    card: 'summary_large_image', title: pageTitle, description: pageDescription,
    images: [{ url: shareImage.url, alt: shareImage.alt }],
  },
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(cafeGraph).replace(/</g, '\\u003c'),
        }}
      />
      <CafePage visitNotes={<VisitNotes />} />
    </>
  )
}
