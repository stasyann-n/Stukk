export type ColorOption<T extends string = string> = {
  value: T
  label: string
  hex: string
}

export const avatarChoices = {
  face: {
    label: 'Форма обличчя',
    options: [
      { value: 'round', label: 'Кругла' },
      { value: 'oval', label: 'Овальна' },
      { value: 'softSquare', label: 'М’який квадрат' },
      { value: 'heart', label: 'Серцеподібна' },
      { value: 'long', label: 'Видовжена' },
    ],
  },
  skinTone: {
    label: 'Колір шкіри',
    options: [
      { value: 'porcelain', label: 'Порцеляновий' },
      { value: 'peach', label: 'Світло-персиковий' },
      { value: 'warm', label: 'Теплий беж' },
      { value: 'olive', label: 'Оливковий' },
      { value: 'caramel', label: 'Карамельний' },
      { value: 'deep', label: 'Темний' },
    ],
  },
  hair: {
    label: 'Зачіска',
    options: [
      { value: 'crop', label: 'Коротка' },
      { value: 'longStraight', label: 'Довге пряме' },
      { value: 'medium', label: 'Середня довжина' },
      { value: 'wave', label: 'Хвилясте' },
      { value: 'curly', label: 'Кучеряве' },
      { value: 'afro', label: 'Афро' },
      { value: 'bob', label: 'Каре' },
      { value: 'pixie', label: 'Піксі' },
      { value: 'ponytail', label: 'Хвіст' },
      { value: 'bun', label: 'Високий пучок' },
      { value: 'lowBun', label: 'Низький пучок' },
      { value: 'braids', label: 'Брейди' },
      { value: 'sidePart', label: 'Бічний проділ' },
      { value: 'buzz', label: 'Їжачок' },
      { value: 'undercut', label: 'Андеркат' },
      { value: 'bald', label: 'Без волосся' },
    ],
  },
  hairColor: {
    label: 'Колір волосся',
    options: [
      { value: 'ink', label: 'Чорний' },
      { value: 'darkBrown', label: 'Темно-коричневий' },
      { value: 'brown', label: 'Коричневий' },
      { value: 'lightBrown', label: 'Світло-коричневий' },
      { value: 'chestnut', label: 'Каштановий' },
      { value: 'blond', label: 'Блонд' },
      { value: 'platinum', label: 'Платиновий блонд' },
      { value: 'ginger', label: 'Рудий' },
      { value: 'copper', label: 'Мідний' },
      { value: 'silver', label: 'Сірий' },
      { value: 'white', label: 'Білий' },
      { value: 'pink', label: 'Рожевий' },
      { value: 'purple', label: 'Фіолетовий' },
      { value: 'plum', label: 'Сливовий' },
      { value: 'blue', label: 'Синій' },
      { value: 'green', label: 'Зелений' },
      { value: 'burgundy', label: 'Бордовий' },
    ],
  },
  eyes: {
    label: 'Форма очей',
    options: [
      { value: 'classic', label: 'Класичні' },
      { value: 'wink', label: 'Підморгування' },
      { value: 'happy', label: 'Усміхнені' },
      { value: 'wide', label: 'Виразні' },
      { value: 'calm', label: 'Спокійні' },
    ],
  },
  eyeColor: {
    label: 'Колір очей',
    options: [
      { value: 'dark', label: 'Темний' },
      { value: 'brown', label: 'Карий' },
      { value: 'hazel', label: 'Горіховий' },
      { value: 'blue', label: 'Блакитний' },
      { value: 'green', label: 'Зелений' },
      { value: 'violet', label: 'Фіалковий' },
    ],
  },
  eyebrows: {
    label: 'Брови',
    options: [
      { value: 'none', label: 'Непомітні' },
      { value: 'natural', label: 'Природні' },
      { value: 'thick', label: 'Густі' },
      { value: 'arched', label: 'Вигнуті' },
      { value: 'straight', label: 'Прямі' },
    ],
  },
  mouth: {
    label: 'Вираз рота',
    options: [
      { value: 'smile', label: 'Посмішка' },
      { value: 'calm', label: 'Спокій' },
      { value: 'openSmile', label: 'Широка усмішка' },
      { value: 'smirk', label: 'Легка усмішка' },
      { value: 'surprised', label: 'Здивування' },
    ],
  },
  facialHair: {
    label: 'Борода та вуса',
    options: [
      { value: 'none', label: 'Немає' },
      { value: 'stubble', label: 'Щетина' },
      { value: 'mustache', label: 'Вуса' },
      { value: 'goatee', label: 'Еспаньйолка' },
      { value: 'shortBeard', label: 'Коротка борода' },
      { value: 'fullBeard', label: 'Густа борода' },
    ],
  },
  freckles: {
    label: 'Веснянки',
    options: [
      { value: 'none', label: 'Без веснянок' },
      { value: 'light', label: 'З веснянками' },
    ],
  },
  clothing: {
    label: 'Одяг',
    options: [
      { value: 'sweater', label: 'Светр' },
      { value: 'hoodie', label: 'Худі' },
      { value: 'shirt', label: 'Сорочка' },
      { value: 'tshirt', label: 'Футболка' },
      { value: 'turtleneck', label: 'Водолазка' },
      { value: 'jacket', label: 'Куртка' },
    ],
  },
  clothingColor: {
    label: 'Колір одягу',
    options: [
      { value: 'auto', label: 'Базовий' },
      { value: 'plum', label: 'Сливовий' },
      { value: 'lavender', label: 'Лавандовий' },
      { value: 'lime', label: 'Лаймовий' },
      { value: 'coral', label: 'Кораловий' },
      { value: 'cream', label: 'Кремовий' },
      { value: 'charcoal', label: 'Графітовий' },
      { value: 'teal', label: 'Бірюзовий' },
    ],
  },
  glasses: {
    label: 'Окуляри',
    options: [
      { value: 'none', label: 'Без окулярів' },
      { value: 'round', label: 'Круглі' },
      { value: 'square', label: 'Прямокутні' },
      { value: 'sunglasses', label: 'Сонцезахисні' },
      { value: 'catEye', label: 'Котяче око' },
    ],
  },
  hat: {
    label: 'Головний убір',
    options: [
      { value: 'none', label: 'Без убору' },
      { value: 'beanie', label: 'Шапка біні' },
      { value: 'cap', label: 'Кепка' },
      { value: 'headband', label: 'Пов’язка' },
    ],
  },
  accessory: {
    label: 'Аксесуари',
    options: [
      { value: 'none', label: 'Без аксесуарів' },
      { value: 'earring', label: 'Сережка' },
      { value: 'earringsPair', label: 'Сережки' },
      { value: 'headphones', label: 'Навушники' },
      { value: 'pin', label: 'Значок' },
    ],
  },
  tone: {
    label: 'Колір фону',
    options: [
      { value: 'lavender', label: 'Лавандовий' },
      { value: 'lime', label: 'Лаймовий' },
      { value: 'coral', label: 'Кораловий' },
      { value: 'sky', label: 'Небесний' },
      { value: 'mint', label: 'М’ятний' },
      { value: 'peach', label: 'Персиковий' },
      { value: 'lilac', label: 'Бузковий' },
      { value: 'amber', label: 'Бурштиновий' },
    ],
  },
  decoration: {
    label: 'Декор фону',
    options: [
      { value: 'plain', label: 'Однотонний' },
      { value: 'stars', label: 'Зірки' },
      { value: 'arch', label: 'Арка' },
      { value: 'dots', label: 'Крапки' },
      { value: 'waves', label: 'Хвилі' },
    ],
  },
} as const

export type AvatarFeature = keyof typeof avatarChoices
type AvatarValues = { [Key in AvatarFeature]: typeof avatarChoices[Key]['options'][number]['value'] }
export type CustomAvatar = AvatarValues & { version: 3 }

export const defaultAvatar: CustomAvatar = {
  version: 3,
  face: 'round',
  skinTone: 'peach',
  hair: 'wave',
  hairColor: 'ink',
  eyes: 'classic',
  eyeColor: 'dark',
  eyebrows: 'none',
  mouth: 'smile',
  facialHair: 'none',
  freckles: 'none',
  clothing: 'sweater',
  clothingColor: 'auto',
  glasses: 'none',
  hat: 'none',
  accessory: 'none',
  tone: 'lavender',
  decoration: 'stars',
}

export const hairColors: Record<CustomAvatar['hairColor'], string> = {
  ink: '#272035',
  darkBrown: '#3f2826',
  brown: '#643b37',
  lightBrown: '#8c624d',
  chestnut: '#7a3e30',
  blond: '#e5b875',
  platinum: '#f4e6c8',
  ginger: '#a94f3f',
  copper: '#cf6a3b',
  silver: '#a4a0b6',
  white: '#f1eef7',
  pink: '#f08bb4',
  purple: '#8a63d2',
  plum: '#622949',
  blue: '#5f8ef7',
  green: '#5ec78c',
  burgundy: '#6f233f',
}

export const skinColors: Record<CustomAvatar['skinTone'], string> = {
  porcelain: '#fde1cf',
  peach: '#f9c1a2',
  warm: '#ebb08a',
  olive: '#d69b72',
  caramel: '#b67650',
  deep: '#7d4a31',
}

export const eyeColors: Record<CustomAvatar['eyeColor'], string> = {
  dark: '#292137',
  brown: '#6b4432',
  hazel: '#8c6b3b',
  blue: '#5c8fd6',
  green: '#52a47b',
  violet: '#876cd4',
}

export const clothingColors: Record<CustomAvatar['clothingColor'], string> = {
  auto: '#443660',
  plum: '#443660',
  lavender: '#8a75d6',
  lime: '#98bd27',
  coral: '#e25d42',
  cream: '#eee5f8',
  charcoal: '#2f2b3a',
  teal: '#3f9a9c',
}

export const toneColors: Record<CustomAvatar['tone'], string> = {
  lavender: '#b8a8ff',
  lime: '#d6ff3f',
  coral: '#fe7864',
  sky: '#9bdaf9',
  mint: '#a6edc9',
  peach: '#ffd0ac',
  lilac: '#dfb3f0',
  amber: '#f3ca6c',
}

export const swatchMaps: Partial<Record<AvatarFeature, Record<string, string>>> = {
  hairColor: hairColors,
  skinTone: skinColors,
  eyeColor: eyeColors,
  clothingColor: clothingColors,
  tone: toneColors,
}

function pickOption<K extends AvatarFeature>(key: K, raw: unknown): CustomAvatar[K] {
  const options = avatarChoices[key].options
  return options.some(({ value }) => value === raw)
    ? (raw as CustomAvatar[K])
    : defaultAvatar[key]
}

export function migrateAvatar(value: unknown): CustomAvatar | undefined {
  if (!value || typeof value !== 'object' || !('version' in value)) return
  const version = Number((value as { version?: unknown }).version)
  if (![1, 2, 3].includes(version)) return

  const saved = value as Record<string, unknown>
  const fields = Object.fromEntries(
    (Object.keys(avatarChoices) as AvatarFeature[]).map((key) => [key, pickOption(key, saved[key])]),
  ) as AvatarValues

  if (version === 1 || version === 2) {
    if (saved.expression === 'wink') {
      fields.eyes = 'wink'
      fields.mouth = 'smile'
    } else if (saved.expression === 'calm') {
      fields.eyes = 'classic'
      fields.mouth = 'calm'
    } else {
      fields.eyes = 'classic'
      fields.mouth = 'smile'
    }
  }

  return { ...fields, version: 3 }
}

function randomFrom<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)]
}

export function randomizeAvatar(rng: () => number = Math.random): CustomAvatar {
  const pick = <K extends AvatarFeature>(key: K): CustomAvatar[K] => {
    const options = avatarChoices[key].options as unknown as ReadonlyArray<{ value: CustomAvatar[K] }>
    return randomFrom(options, rng).value
  }

  const maybeNone = <K extends AvatarFeature>(key: K, keepChance: number): CustomAvatar[K] =>
    rng() > keepChance ? ('none' as CustomAvatar[K]) : pick(key)

  return {
    version: 3,
    face: pick('face'),
    skinTone: pick('skinTone'),
    hair: pick('hair'),
    hairColor: pick('hairColor'),
    eyes: pick('eyes'),
    eyeColor: pick('eyeColor'),
    eyebrows: rng() < 0.15 ? 'none' : randomFrom(avatarChoices.eyebrows.options.slice(1), rng).value,
    mouth: pick('mouth'),
    facialHair: maybeNone('facialHair', 0.28),
    freckles: maybeNone('freckles', 0.25),
    clothing: pick('clothing'),
    clothingColor: pick('clothingColor'),
    glasses: maybeNone('glasses', 0.35),
    hat: maybeNone('hat', 0.22),
    accessory: maybeNone('accessory', 0.45),
    tone: pick('tone'),
    decoration: pick('decoration'),
  }
}
