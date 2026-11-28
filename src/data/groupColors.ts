export const groupColors = {
  lime: { name: 'Лаймовий', hex: '#d6ff3f' },
  coral: { name: 'Кораловий', hex: '#fe7864' },
  lavender: { name: 'Лавандовий', hex: '#b8a8ff' },
  blue: { name: 'Синій', hex: '#81a9ff' },
  turquoise: { name: 'Бірюзовий', hex: '#53d9da' },
  mint: { name: 'М’ятний', hex: '#a6edc9' },
  pink: { name: 'Рожевий', hex: '#f49abc' },
  peach: { name: 'Персиковий', hex: '#ffd0ac' },
  orange: { name: 'Помаранчевий', hex: '#ffa65a' },
  violet: { name: 'Фіолетовий', hex: '#ad88ed' },
  olive: { name: 'Оливковий', hex: '#becb80' },
  emerald: { name: 'Смарагдовий', hex: '#6bd49b' },
  amber: { name: 'Бурштиновий', hex: '#f3ca6c' },
  rose: { name: 'Трояндовий', hex: '#dc829b' },
  sky: { name: 'Небесний', hex: '#9bdaf9' },
  lilac: { name: 'Бузковий', hex: '#dfb3f0' },
  stone: { name: 'Кам’яний', hex: '#a9a3b5' },
  silver: { name: 'Сріблястий', hex: '#bcc9d1' },
  cream: { name: 'Кремовий', hex: '#e5d7bf' },
  mist: { name: 'Димчастий', hex: '#9fb6b7' },
} as const

export type GroupColor = keyof typeof groupColors
export type MemberColors = Partial<Record<string, GroupColor>>
const ids = Object.keys(groupColors) as GroupColor[]
const neutrals: GroupColor[] = ['stone', 'silver', 'cream', 'mist']

export function isGroupColor(value: unknown): value is GroupColor {
  return typeof value === 'string' && Object.hasOwn(groupColors, value)
}

export function freeNeutralColor(occupied: ReadonlySet<GroupColor>) {
  return [...neutrals, ...ids].find((id) => !occupied.has(id))
}

export function occupiedColors(colors: MemberColors, except?: string) {
  return new Set(Object.entries(colors).flatMap(([id, color]) => id !== except && color ? [color] : []))
}

function demoColor(groupId: string, memberId: string, used: ReadonlySet<GroupColor>) {
  const hash = Array.from(`${groupId}/${memberId}`).reduce((value, char) => (value * 31 + char.charCodeAt(0)) >>> 0, 0)
  const index = hash % (ids.length - neutrals.length)
  return [...ids.slice(index), ...ids.slice(0, index)].find((id) => !used.has(id))
}

export function normalizeMemberColors(groupId: string, members: string[], colors: MemberColors = {}) {
  const result: MemberColors = {}
  const occupied = new Set<GroupColor>()
  for (const id of members) {
    const color = colors[id]
    if (isGroupColor(color) && !occupied.has(color)) {
      result[id] = color
      occupied.add(color)
    }
  }
  for (const id of members) {
    if (id === 'me' || result[id]) continue
    const color = demoColor(groupId, id, occupied)
    if (color) {
      result[id] = color
      occupied.add(color)
    }
  }
  return result
}

export function withoutMemberColor(colors: MemberColors, memberId: string) {
  const { [memberId]: _freed, ...remaining } = colors
  return remaining
}

export function memberAccent(group: { members: string[]; memberColors: MemberColors }, memberId: string) {
  if (!group.members.includes(memberId)) return
  return group.memberColors[memberId] ?? freeNeutralColor(occupiedColors(group.memberColors))
}
