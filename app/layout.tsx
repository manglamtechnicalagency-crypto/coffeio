import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Coffeio | Bikaner in Three Sips',
  description: 'Explore Coffeio’s coffee, iced drinks, food and desserts in JNV Colony, Bikaner. Find directions or order online.',
  robots: { index: false, follow: false },
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN">
    <head>
      <link rel="preload" as="font" type="font/woff2" href="/fonts/bricolage-grotesque.woff2" crossOrigin="anonymous"/>
      <link rel="preload" as="font" type="font/woff2" href="/fonts/dm-sans.woff2" crossOrigin="anonymous"/>
    </head>
    <body>{children}</body>
  </html>
}
