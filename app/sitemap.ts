import type { MetadataRoute } from 'next'
import { siteUrl } from '@/lib/cafe-search'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  // Only the homepage is a separate indexable page. Tab hashes are not URLs
  // for the sitemap. Omit lastModified until a real revision timestamp exists.
  return [{ url: siteUrl }]
}
