import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Coffeio | Bikaner in Three Sips',
    short_name: 'Coffeio',
    description: 'Explore Coffeio’s coffee, iced drinks, food and desserts in JNV Colony, Bikaner.',
    start_url: '/',
    display: 'standalone',
    background_color: '#fff6e8',
    theme_color: '#fff6e8',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  }
}
