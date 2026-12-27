const postalAddress = {
  streetAddress: '4D, 21, Sector 4, JNV Colony', addressLocality: 'Bikaner',
  addressRegion: 'Rajasthan', postalCode: '334003', addressCountry: 'IN',
} as const

export const cafe = {
  postalAddress,
  phone: '+91 97845 60707', tel: 'tel:+919784560707',
  directions: 'https://maps.app.goo.gl/74DKu1WL9os9HvUL7',
  order: 'https://onelink.to/coffeioapp',
  menu: 'https://www.swiggy.com/city/bikaner/coffeio-chanakya-nagar-jnv-colony-rest956347',
  zomato: 'https://www.zomato.com/bikaner/coffeio-sadul-ganj',
  address: `${postalAddress.streetAddress}, ${postalAddress.addressLocality}, ${postalAddress.addressRegion} ${postalAddress.postalCode}`,
}

export const socials = [
  { id: 'instagram', label: 'Instagram', handle: '@coffeio.in', href: 'https://www.instagram.com/coffeio.in' },
  { id: 'facebook', label: 'Facebook', handle: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61558767982698' },
] as const

export const drinks = [
  {id: 'latte', title: 'Iced Latte', lines: ['Iced', 'Latte'], notes: ['Espresso', 'Cold milk'], color: '#b6e3f3', alt: 'Espresso swirling into milk over ice in a tall glass'},
  {id: 'flat', title: 'Flat White', lines: ['Flat', 'White'], notes: ['Espresso', 'Microfoam'], color: '#ffb797', alt: 'A flat white with leaf-shaped latte art in a ceramic cup'},
  {id: 'matcha', title: 'Mango Matcha Latte', lines: ['Mango', 'Matcha'], notes: ['Matcha', 'Mango'], color: '#e0edaa', alt: 'A layered mango matcha latte with green tea and golden mango'},
]

export const stops = [
  {title:'Brew', at:0, hold:[0,.06]},
  {title:drinks[0].title, at:.33, hold:[.30,.38]},
  {title:drinks[1].title, at:.63, hold:[.60,.68]},
  {title:drinks[2].title, at:.96, hold:[.92,1]},
] as const

export const pair = [
  {id:'burger',name:'Spicy Paneer Burger', category:'food', alt:'A paneer burger in a sesame bun'},
  {id:'cake', name:'Biscoff Cheesecake', category:'desserts', alt:'A slice of cheesecake with a caramelised biscuit'},
] as const

export const categories = [
  {id: 'hot-coffee', name: 'Hot coffee', items: ['Flat White', 'Americano', 'Pistachio Latte', 'Coffeio Longar Classic', 'Chocolate Affogato']},
  {id: 'cold-drinks', name: 'Cold drinks', items: ['Iced Latte', 'Iced Mocha', 'Iced Americano', 'Deconstructed Iced Coffee', 'Mango Matcha Latte']},
  {id: 'food', name: 'Food', items: ['Spicy Paneer Burger', 'Peri Peri Paneer Popcorns', 'Nachos Chips & Dips']},
  {id: 'desserts', name: 'Desserts', items: ['Biscoff Cheesecake', 'Mango Cheesecake', 'New York Baked Cheesecake', 'Fudge Brownie with Ice Cream']},
] as const

export type MenuCategoryId = (typeof categories)[number]['id']


// JNV Colony delivery listing, not a dine-in tariff. An unlisted item has no
// inferred price. Updating the menu requires an explicit price or null.
type MenuItem = (typeof categories)[number]['items'][number]
export const priceSnapshot = { date: '2026-12-26', label: '26 Dec 2026' } as const
export const menuPrices: Readonly<Record<MenuItem, number | null>> = {
  'Flat White': 245, 'Americano': 210, 'Pistachio Latte': 295,
  'Coffeio Longar Classic': 245, 'Chocolate Affogato': 275,
  'Iced Latte': 270, 'Iced Mocha': 310, 'Iced Americano': 215,
  'Deconstructed Iced Coffee': 350, 'Mango Matcha Latte': 415,
  'Spicy Paneer Burger': 295, 'Peri Peri Paneer Popcorns': 395,
  'Nachos Chips & Dips': 315, 'Biscoff Cheesecake': 270,
  'Mango Cheesecake': null, 'New York Baked Cheesecake': null,
  'Fudge Brownie with Ice Cream': 270,
}
export const swiggyCombos = [
  { name: 'Crunchy Veggie Burger + Virgin Mojito', price: 355 },
  { name: 'Spicy Paneer Burger + Virgin Mojito', price: 415 },
] as const


// Only pair product names with their existing, corresponding artwork.
// No unrelated photo or placeholder is displayed for the rest of the menu.
type MenuArtwork = { src: string; alt: string; tone: 'peach' | 'sky' | 'lime' | 'caramel' }
export const menuArtwork: Readonly<Partial<Record<MenuItem, MenuArtwork>>> = {
  'Flat White': { src: '/images/flat.webp', alt: drinks[1].alt, tone: 'peach' },
  'Iced Latte': { src: '/images/latte.webp', alt: drinks[0].alt, tone: 'sky' },
  'Mango Matcha Latte': { src: '/images/matcha.webp', alt: drinks[2].alt, tone: 'lime' },
  'Spicy Paneer Burger': { src: '/images/burger.webp', alt: pair[0].alt, tone: 'peach' },
  'Biscoff Cheesecake': { src: '/images/cake.webp', alt: pair[1].alt, tone: 'caramel' },
}
