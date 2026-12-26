import type { MenuCategoryId } from './menu'

export type SipId = 'latte' | 'flat' | 'matcha'

export type MoodOption = {
  label: string
  hint: string
  scores: Record<SipId, number>
}

export type MoodQuestion = {
  id: string
  prompt: string
  options: MoodOption[]
}

export type SipResult = {
  id: SipId
  title: string
  tagline: string
  description: string
  image: string
  alt: string
  color: string
  category: Extract<MenuCategoryId, 'hot-coffee' | 'cold-drinks'>
  pairing: string
  pairingCategory: 'Food' | 'Desserts'
  vibe: string
}

export type TriviaQuestion = {
  id: string
  prompt: string
  options: string[]
  answer: number
  fact: string
}

export type DailyPerk = {
  id: string
  title: string
  code: string
  note: string
  color: string
}

export type LeaderboardEntry = {
  id: string
  name: string
  score: number
  total: number
  streak: number
  day: string
}

export const moodQuestions: MoodQuestion[] = [
  {
    id: 'time',
    prompt: 'When are you dropping into Coffeio?',
    options: [
      { label: 'Slow morning start', hint: 'Quiet table, warm cup', scores: { flat: 3, latte: 1, matcha: 0 } },
      { label: 'Sunny Bikaner afternoon', hint: 'Need something cold & bright', scores: { latte: 3, matcha: 2, flat: 0 } },
      { label: 'Golden hour hangout', hint: 'Long chats & something fun', scores: { matcha: 3, latte: 2, flat: 1 } },
    ],
  },
  {
    id: 'flavor',
    prompt: 'Pick your flavour lane.',
    options: [
      { label: 'Bold & velvety', hint: 'Espresso up front, silky finish', scores: { flat: 3, latte: 1, matcha: 0 } },
      { label: 'Cool & creamy', hint: 'Chilled milk, smooth espresso swirl', scores: { latte: 3, flat: 1, matcha: 1 } },
      { label: 'Fruity & fresh', hint: 'Bright tea notes with a golden twist', scores: { matcha: 3, latte: 0, flat: 0 } },
    ],
  },
  {
    id: 'bite',
    prompt: 'What sits next to your cup?',
    options: [
      { label: 'Spicy Paneer Burger', hint: 'Savory, warm & filling', scores: { latte: 2, flat: 1, matcha: 2 } },
      { label: 'Biscoff Cheesecake', hint: 'Caramelised & comforting', scores: { flat: 3, latte: 2, matcha: 0 } },
      { label: 'Mango Cheesecake', hint: 'Light, sweet & zesty', scores: { matcha: 3, latte: 1, flat: 0 } },
    ],
  },
]

export const sipResults: Record<SipId, SipResult> = {
  latte: {
    id: 'latte',
    title: 'Iced Latte',
    tagline: 'Easygoing, cool, and always down for one more round.',
    description: 'Smooth espresso poured over chilled milk and ice — built for warm JNV Colony afternoons.',
    image: '/images/latte.webp',
    alt: 'Espresso swirling into milk over ice in a tall glass',
    color: '#b6e3f3',
    category: 'cold-drinks',
    pairing: 'Spicy Paneer Burger',
    pairingCategory: 'Food',
    vibe: 'Cold & smooth',
  },
  flat: {
    id: 'flat',
    title: 'Flat White',
    tagline: 'Focused taste. No extra fuss, just rich microfoam.',
    description: 'Espresso balanced with silky steamed milk — cozy, bold, and ideal alongside cheesecake.',
    image: '/images/flat.webp',
    alt: 'A flat white with leaf-shaped latte art in a ceramic cup',
    color: '#ffb797',
    category: 'hot-coffee',
    pairing: 'Biscoff Cheesecake',
    pairingCategory: 'Desserts',
    vibe: 'Warm & velvety',
  },
  matcha: {
    id: 'matcha',
    title: 'Mango Matcha Latte',
    tagline: 'Playful, layered, and never boring.',
    description: 'Earthy matcha stacked over sweet golden mango for a bright, refreshing sip you will keep coming back for.',
    image: '/images/matcha.webp',
    alt: 'A layered mango matcha latte with green tea and golden mango',
    color: '#e0edaa',
    category: 'cold-drinks',
    pairing: 'Mango Cheesecake',
    pairingCategory: 'Desserts',
    vibe: 'Bright & layered',
  },
}

export const triviaBank: TriviaQuestion[] = [
  {
    id: 'colony',
    prompt: 'Which Bikaner neighbourhood is home to Coffeio?',
    options: ['JNV Colony', 'Lalgarh Palace', 'Kote Gate', 'Rampuria Street'],
    answer: 0,
    fact: 'Find Coffeio at 4D, 21, Sector 4, JNV Colony, Bikaner.',
  },
  {
    id: 'layers',
    prompt: 'Which two notes layer inside our Mango Matcha Latte?',
    options: ['Mint & Lemon', 'Matcha & Mango', 'Vanilla & Chai', 'Cocoa & Cream'],
    answer: 1,
    fact: 'Earthy green matcha meets golden mango in one cool layered glass.',
  },
  {
    id: 'flat-white',
    prompt: 'What tops the espresso in a classic Flat White?',
    options: ['Whipped cream', 'Crushed ice', 'Microfoam', 'Condensed milk'],
    answer: 2,
    fact: 'Fine, glossy microfoam folds straight into espresso for a velvety texture.',
  },
  {
    id: 'burger',
    prompt: 'Which burger is featured on Coffeio’s bites showcase?',
    options: ['Classic Aloo Burger', 'Spicy Paneer Burger', 'Mushroom Melt', 'Smoky Corn Burger'],
    answer: 1,
    fact: 'Our Spicy Paneer Burger pairs effortlessly with a cold Iced Latte.',
  },
  {
    id: 'affogato',
    prompt: 'Which hot coffee menu item blends espresso with a frozen treat?',
    options: ['Chocolate Affogato', 'Americano', 'Pistachio Latte', 'Iced Mocha'],
    answer: 0,
    fact: 'Affogato means “drowned” — warm coffee poured over chilled sweetness.',
  },
  {
    id: 'cheesecakes',
    prompt: 'How many cheesecakes appear in our Desserts tab?',
    options: ['One', 'Two', 'Three', 'Four'],
    answer: 2,
    fact: 'Biscoff Cheesecake, Mango Cheesecake, and New York Baked Cheesecake!',
  },
  {
    id: 'three-sips',
    prompt: 'Which trio stars in “Bikaner in three sips”?',
    options: [
      'Americano, Mocha, Chai',
      'Iced Latte, Flat White, Mango Matcha Latte',
      'Espresso, Frappe, Cold Brew',
      'Pistachio Latte, Matcha, Affogato',
    ],
    answer: 1,
    fact: 'Scroll from Iced Latte to Flat White to Mango Matcha Latte.',
  },
  {
    id: 'dessert-pair',
    prompt: 'Which biscuit inspires our signature caramelised cheesecake?',
    options: ['Oreo', 'Digestive', 'Biscoff', 'Shortbread'],
    answer: 2,
    fact: 'Biscoff Cheesecake is a fan favourite right beside a hot Flat White.',
  },
  {
    id: 'cold-twist',
    prompt: 'Which item on our Cold drinks tab breaks coffee down into parts?',
    options: ['Iced Americano', 'Deconstructed Iced Coffee', 'Iced Mocha', 'Iced Latte'],
    answer: 1,
    fact: 'Deconstructed Iced Coffee lets you mix the ratio exactly how you like it.',
  },
  {
    id: 'sector',
    prompt: 'Which sector in JNV Colony is Coffeio located in?',
    options: ['Sector 1', 'Sector 2', 'Sector 4', 'Sector 7'],
    answer: 2,
    fact: 'Coffeio sits at 4D, 21, Sector 4, JNV Colony, Bikaner 334003.',
  },
  {
    id: 'pistachio',
    prompt: 'Which nut-flavoured drink sits on the Hot coffee tab?',
    options: ['Almond Cortado', 'Pistachio Latte', 'Hazelnut Brew', 'Walnut Mocha'],
    answer: 1,
    fact: 'Pistachio Latte brings a creamy, lightly nutty twist to espresso.',
  },
  {
    id: 'matcha-origin',
    prompt: 'What is matcha made from?',
    options: ['Roasted barley', 'Finely ground green tea leaves', 'Dried mint buds', 'Pressed coffee husks'],
    answer: 1,
    fact: 'Matcha uses shade-grown whole green tea leaves stone-ground into a vibrant powder.',
  },
  {
    id: 'americano',
    prompt: 'What turns an espresso shot into an Americano?',
    options: ['Steamed milk', 'Hot or cold water', 'Condensed milk', 'Cocoa syrup'],
    answer: 1,
    fact: 'Espresso diluted with water keeps rich aroma with a lighter body.',
  },
  {
    id: 'espresso-origin',
    prompt: 'What does the Italian word “espresso” loosely refer to?',
    options: ['Dark roast', 'Pressed out / made to order', 'Sweet milk', 'Morning cup'],
    answer: 1,
    fact: 'Hot water is forced under pressure through finely ground coffee beans.',
  },
  {
    id: 'crema',
    prompt: 'What is the golden-brown foam layer atop a fresh espresso called?',
    options: ['Velvet', 'Crema', 'Froth', 'Amber'],
    answer: 1,
    fact: 'Crema traps aromatic oils released during high-pressure extraction.',
  },
  {
    id: 'mocha-flavor',
    prompt: 'Which flavour transforms an Iced Latte into an Iced Mocha?',
    options: ['Cinnamon', 'Chocolate', 'Cardamom', 'Caramel'],
    answer: 1,
    fact: 'Espresso, chilled milk, ice, and chocolate come together in an Iced Mocha.',
  },
  {
    id: 'paneer-snack',
    prompt: 'Which spicy snack joins our burger on the Food tab?',
    options: ['Chilli Garlic Fries', 'Peri Peri Paneer Popcorns', 'Masala Bun', 'Cheese Toast'],
    answer: 1,
    fact: 'Peri Peri Paneer Popcorns and Nachos Chips & Dips round out the Food tab.',
  },
  {
    id: 'brownie-pair',
    prompt: 'What comes served alongside our Fudge Brownie?',
    options: ['Whipped butter', 'Ice Cream', 'Fruit jam', 'Salted peanuts'],
    answer: 1,
    fact: 'Warm Fudge Brownie with Ice Cream is pure comfort after coffee.',
  },
  {
    id: 'ny-cake',
    prompt: 'Which classic city names one of Coffeio’s baked cheesecakes?',
    options: ['Paris', 'Tokyo', 'New York', 'London'],
    answer: 2,
    fact: 'New York Baked Cheesecake is rich, dense, and classic.',
  },
  {
    id: 'coffee-cherry',
    prompt: 'Technically, a coffee “bean” is actually the seed of what?',
    options: ['A root bulb', 'A coffee cherry fruit', 'A pine cone', 'A cocoa pod'],
    answer: 1,
    fact: 'Most coffee cherries hold two flat-sided seeds nestled inside.',
  },
  {
    id: 'pincode',
    prompt: 'What is the postal pincode of Coffeio’s Bikaner address?',
    options: ['334001', '334003', '302001', '342001'],
    answer: 1,
    fact: '4D, 21, Sector 4, JNV Colony, Bikaner, Rajasthan 334003.',
  },
  {
    id: 'latte-meaning',
    prompt: 'What does “latte” literally mean in Italian?',
    options: ['Tall glass', 'Milk', 'Ice', 'Foam'],
    answer: 1,
    fact: 'Ordering “latte” in Italy gets you plain milk — ask for caffè latte!',
  },
  {
    id: 'caffeine-myth',
    prompt: 'Which typically has more caffeine by equal weight: light or dark roast?',
    options: ['Light roast (slightly)', 'Dark roast (double)', 'Dark roast (triple)', 'Decaf'],
    answer: 0,
    fact: 'Roasting dark breaks down a tiny fraction of caffeine, so light roasts stay slightly stronger by weight.',
  },
  {
    id: 'nachos-food',
    prompt: 'Which crunchy sharable sits alongside paneer on the Food tab?',
    options: ['Garlic Bread', 'Nachos Chips & Dips', 'Spring Rolls', 'Veg Puff'],
    answer: 1,
    fact: 'Great to split across the table over cold drinks and long chats.',
  },
]

export const dailyPerks: DailyPerk[] = [
  {
    id: 'extra-sip',
    title: 'Double-Check Mood Match',
    code: 'COFFEIO-SIP',
    note: 'Show your quiz result and ask the barista about today’s iced special.',
    color: '#b6e3f3',
  },
  {
    id: 'sweet-pair',
    title: 'Cheesecake Pairing Day',
    code: 'COFFEIO-CAKE',
    note: 'Try a Flat White alongside Biscoff or New York Baked Cheesecake.',
    color: '#ffb797',
  },
  {
    id: 'matcha-club',
    title: 'Golden Matcha Club',
    code: 'COFFEIO-MATCHA',
    note: 'Mango Matcha mood unlocked — ask what chilled combos are pouring today.',
    color: '#e0edaa',
  },
  {
    id: 'regular-perk',
    title: 'JNV Regular Shoutout',
    code: 'COFFEIO-BKN',
    note: 'Screenshot this scratch card and flash your streak on your next visit.',
    color: '#b6e3f3',
  },
  {
    id: 'snack-time',
    title: 'Snack Table Pick',
    code: 'COFFEIO-BITES',
    note: 'Spicy Paneer Burger + Iced Latte makes an unbeatable evening combo.',
    color: '#ffb797',
  },
  {
    id: 'morning-brew',
    title: 'First-Sip Lucky Pull',
    code: 'COFFEIO-BREW',
    note: 'Start slow with a classic Americano or Pistachio Latte.',
    color: '#e0edaa',
  },
]

export function getCafeRank(totalPoints: number): { label: string; nextAt: number | null } {
  if (totalPoints >= 300) return { label: 'Barista Boss', nextAt: null }
  if (totalPoints >= 150) return { label: 'Latte Legend', nextAt: 300 }
  if (totalPoints >= 60) return { label: 'Daily Regular', nextAt: 150 }
  return { label: 'First Sipper', nextAt: 60 }
}

function seededRng(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function dayKeyToEpochDays(dayKey: string): number {
  const [y, m, d] = dayKey.split('-').map(Number)
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return 0
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000)
}

export function getDailyTrivia(dayKey: string): TriviaQuestion[] {
  // Partition 24 questions into non-repeating 8-day cycles (3 per day, 0 overlaps in a cycle).
  const epochDays = dayKeyToEpochDays(dayKey)
  const perDay = 3
  const cycleLen = Math.floor(triviaBank.length / perDay) // 8 days
  const cycleId = Math.floor(epochDays / cycleLen)
  const slot = ((epochDays % cycleLen) + cycleLen) % cycleLen

  const cycleRng = seededRng(cycleId * 2654435761 + 17)
  const shuffledBank = shuffleWithRng(triviaBank, cycleRng)
  const slice = shuffledBank.slice(slot * perDay, slot * perDay + perDay)

  // Deterministically shuffle each question's options to eliminate answer-position bias.
  return slice.map((q, qi) => {
    const optRng = seededRng(epochDays * 1009 + qi * 131 + 7)
    const tagged = q.options.map((text, idx) => ({ text, correct: idx === q.answer }))
    const mixed = shuffleWithRng(tagged, optRng)
    return {
      ...q,
      options: mixed.map((o) => o.text),
      answer: mixed.findIndex((o) => o.correct),
    }
  })
}

export function makeEntryId(dayKey: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${dayKey}-${crypto.randomUUID()}`
  }
  return `${dayKey}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function getDailyPerk(dayKey: string): DailyPerk {
  let hash = 0
  for (let i = 0; i < dayKey.length; i++) {
    hash = (hash * 37 + dayKey.charCodeAt(i)) % 100000
  }
  return dailyPerks[hash % dailyPerks.length]
}

export function getLocalDayKey(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getYesterdayKey(date = new Date()): string {
  const prev = new Date(date.getTime())
  prev.setDate(prev.getDate() - 1)
  return getLocalDayKey(prev)
}
