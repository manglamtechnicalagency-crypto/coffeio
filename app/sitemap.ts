import type { MetadataRoute } from 'next'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://coffeio.pages.dev/',
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'weekly',
      priority: 1,
    },
  ]
}
