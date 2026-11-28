export const avatarChoices = {
  face: { label: 'Форма обличчя', options: [
    { value: 'round', label: 'Кругла' }, { value: 'oval', label: 'Овальна' }, { value: 'softSquare', label: 'М’який квадрат' },
  ] },
  hair: { label: 'Зачіска', options: [
    { value: 'wave', label: 'Хвиля' }, { value: 'crop', label: 'Коротка' }, { value: 'bob', label: 'Каре' }, { value: 'bun', label: 'Пучок' },
  ] },
  hairColor: { label: 'Колір волосся', options: [
    { value: 'ink', label: 'Чорний' }, { value: 'brown', label: 'Каштановий' }, { value: 'ginger', label: 'Мідний' },
    { value: 'blond', label: 'Пшеничний' }, { value: 'plum', label: 'Сливовий' }, { value: 'silver', label: 'Срібний' },
  ] },
  expression: { label: 'Вираз обличчя', options: [
    { value: 'smile', label: 'Посмішка' }, { value: 'calm', label: 'Спокій' }, { value: 'wink', label: 'Підморгування' },
  ] },
  clothing: { label: 'Одяг', options: [
    { value: 'sweater', label: 'Светр' }, { value: 'hoodie', label: 'Худі' }, { value: 'shirt', label: 'Сорочка' },
  ] },
  glasses: { label: 'Окуляри', options: [
    { value: 'none', label: 'Без окулярів' }, { value: 'round', label: 'Круглі' }, { value: 'square', label: 'Прямокутні' },
  ] },
  accessory: { label: 'Аксесуар', options: [
    { value: 'none', label: 'Без аксесуарів' }, { value: 'earring', label: 'Сережка' },
    { value: 'headphones', label: 'Навушники' }, { value: 'pin', label: 'Значок' },
  ] },
  tone: { label: 'Колір фону', options: [
    { value: 'lavender', label: 'Лавандовий' }, { value: 'lime', label: 'Лаймовий' }, { value: 'coral', label: 'Кораловий' },
  ] },
  decoration: { label: 'Декор фону', options: [
    { value: 'plain', label: 'Однотонний' }, { value: 'stars', label: 'Зірки' }, { value: 'arch', label: 'Арка' },
  ] },
} as const

export type AvatarFeature = keyof typeof avatarChoices
type AvatarValues = { [Key in AvatarFeature]: typeof avatarChoices[Key]['options'][number]['value'] }
export type CustomAvatar = AvatarValues & { version: 2 }

export const defaultAvatar: CustomAvatar = {
  version: 2, face: 'round', hair: 'wave', hairColor: 'ink', expression: 'smile', clothing: 'sweater',
  glasses: 'none', accessory: 'none', tone: 'lavender', decoration: 'stars',
}

export const hairColors: Record<CustomAvatar['hairColor'], string> = {
  ink: '#272035', brown: '#643b37', ginger: '#a94f3f', blond: '#e5b875', plum: '#622949', silver: '#a4a0b6',
}

export const toneColors: Record<CustomAvatar['tone'], string> = { lavender: '#b8a8ff', lime: '#d6ff3f', coral: '#fe7864' }

export function migrateAvatar(value: unknown): CustomAvatar | undefined {
  if (!value || typeof value !== 'object' || !('version' in value) || ![1, 2].includes(Number(value.version))) return
  const saved = value as Record<string, unknown>
  const fields = Object.fromEntries((Object.keys(avatarChoices) as AvatarFeature[]).map((key) => [
    key, avatarChoices[key].options.some(({ value: option }) => option === saved[key]) ? saved[key] : defaultAvatar[key],
  ])) as AvatarValues
  return { ...fields, version: 2 }
}
