import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { siteUrl } from '@/lib/cafe-search'

const bricolage = localFont({
  src: './fonts/bricolage-grotesque.woff2',
  weight: '200 800',
  variable: '--font-bricolage',
  display: 'swap',
})

const dmSans = localFont({
  src: './fonts/dm-sans.woff2',
  weight: '100 1000',
  variable: '--font-dm-sans',
  display: 'swap',
})

const caveat = localFont({
  src: './fonts/caveat.woff2',
  weight: '400 700',
  variable: '--font-caveat',
  display: 'swap',
})

export const metadata: Metadata = {
  title: { default: 'Coffeio Café, Bikaner', template: '%s | Coffeio' },
  metadataBase: new URL(siteUrl),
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
            __html:
              "(function(){var r=document.documentElement;r.classList.replace('no-js','js');var h=location.hash;var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(rm||(h&&h!=='#drinks')){r.classList.add('skip-loader')}else{r.classList.add('is-loading')}})()",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
