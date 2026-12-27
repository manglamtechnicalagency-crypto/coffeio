import { cafe, categories, socials } from './menu'

// One production origin for canonical, crawler files, structured data and cards.
// Never derive these URLs from a preview hostname.
export const siteUrl = 'https://coffeio.pages.dev/'
export const pageTitle = 'Coffeio Café, JNV Colony, Bikaner | Menu & Directions'
export const pageDescription = 'Explore hot coffee, iced drinks, the Spicy Paneer Burger and Biscoff Cheesecake at Coffeio in JNV Colony, Bikaner. See menu prices, order online or get directions.'
export const shareImage = {
  url: new URL('images/og-image.jpg', siteUrl).href, width: 1200, height: 630,
  alt: 'Coffeio — Bikaner in Three Sips',
}

// One café entity, linked to this menu. Keep the machine-readable menu tied to
// the same data as the visible tabs. Delivery estimates are not in-store Offers.
export const cafeGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', '@id': siteUrl + '#webpage', url: siteUrl, name: pageTitle,
      description: pageDescription, inLanguage: 'en-IN', mainEntity: { '@id': siteUrl + '#cafe' } },
    {
      '@type': 'CafeOrCoffeeShop', '@id': siteUrl + '#cafe', name: 'Coffeio',
      url: siteUrl, telephone: cafe.tel.replace('tel:', ''), hasMap: cafe.directions,
      image: shareImage.url, logo: new URL('images/coffeio-logo.webp', siteUrl).href,
      address: { '@type': 'PostalAddress', ...cafe.postalAddress },
      sameAs: socials.map(social => social.href),
      hasMenu: { '@id': siteUrl + '#menu' },
    },
    {
      '@type': 'Menu', '@id': siteUrl + '#menu', url: siteUrl + '#menu', name: 'Coffeio menu',
      inLanguage: 'en-IN', hasMenuSection: categories.map(category => ({
        '@type': 'MenuSection', name: category.name,
        hasMenuItem: category.items.map(name => ({ '@type': 'MenuItem', name })),
      })),
    },
  ],
}
