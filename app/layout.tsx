import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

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
  metadataBase: new URL('https://coffeio.pages.dev'),
  title: 'Coffeio | Bikaner in Three Sips',
  description:
    'Explore Coffeio’s coffee, iced drinks, food and desserts in JNV Colony, Bikaner. Find directions or order online.',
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
            __html: "document.documentElement.classList.replace('no-js','js')",
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
