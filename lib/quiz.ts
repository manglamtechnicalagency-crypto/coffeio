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
  category: 'Hot coffee' | 'Cold drinks'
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
    prompt: 'Pick your flavor lane.',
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
    category: 'Cold drinks',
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
    category: 'Hot coffee',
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
    category: 'Cold drinks',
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
      'Iced Latte, Flat White, Mango Matcha',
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
]

export function getDailyTrivia(dayKey: string): TriviaQuestion[] {
  let hash = 0
  for (let i = 0; i < dayKey.length; i++) {
    hash = (hash * 31 + dayKey.charCodeAt(i)) % 100000
  }
  const picked: TriviaQuestion[] = []
  const pool = [...triviaBank]
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = (hash + i * 7) % pool.length
    picked.push(pool.splice(idx, 1)[0])
  }
  return picked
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
