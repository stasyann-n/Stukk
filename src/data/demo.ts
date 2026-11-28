import { defaultAvatar, type CustomAvatar } from './avatar'
import { normalizeMemberColors } from './groupColors'
import { migrateRules } from './groupRules'
import { findCityByName, officialDistricts, universityById } from './catalogs'
import type { Application, DemoState, Group, Message, Student, StudentProfile } from '../types/demo'

export const me = 'me'

export const emptyProfile: StudentProfile = {
  name: '', age: '', university: '', major: '', year: '', city: '', tone: 'lavender', answers: {},
  targetCity: '', districts: [], budget: 0, moveIn: '', roommates: 0, priorities: [],
  interests: [], bio: '', ideal: '', status: 'active', hidden: false, verified: false,
}

const kpi = universityById.get('174')!
const kyiv = findCityByName('Київ')!

export const demoProfile: StudentProfile = {
  ...emptyProfile,
  name: 'Марко', age: '20', university: kpi.name, universityId: kpi.id, major: 'Дизайн', city: 'Київ', year: '3',
  tone: 'lime', targetCity: kyiv.name, targetCityId: kyiv.id, districts: ['Подільський', 'Голосіївський'], budget: 6500, roommates: 2,
  answers: { wake: 2, sleep: 2, clean: 1, dishes: 0, chores: 1, guests: 2, overnight: 1, smoking: 0, acceptSmoking: 0, pets: 1, social: 1 },
  interests: ['Творчість', 'Готування'],
  bio: 'Вчуся на дизайні, у вихідні готую сніданки й гуляю містом.',
  ideal: 'Люди, з якими можна домовитися про спільні справи.',
  verified: true,
}

type Seed = readonly [id: string, name: string, age: number, major: string, city: string, district: string, budget: number, bio: string]
const people: Seed[] = [
  ['solomiia', 'Соломія', 19, 'Журналістика', 'Київ', 'Поділ', 6000, 'Пишу репортажі, читаю та люблю вечеряти разом.'],
  ['maksym', 'Максим', 20, 'Комп’ютерні науки', 'Київ', 'Солом’янка', 6500, 'Після пар граю в настільні ігри. Маю кота.'],
  ['daryna', 'Дарина', 21, 'Архітектура', 'Київ', 'Голосіїв', 7500, 'Малюю й збираю кімнатні рослини. Ціную тихі вечори.'],
  ['oksana', 'Оксана', 20, 'Історія', 'Львів', 'Галицький', 6000, 'Люблю бібліотеки й повільні сніданки.'],
  ['andrii', 'Андрій', 22, 'Математика', 'Львів', 'Франківський', 5500, 'Готую пасту й вирушаю в гори на вихідних.'],
  ['kateryna', 'Катерина', 19, 'Соціологія', 'Львів', 'Сихів', 6000, 'Після пар бігаю та дивлюся кіно.'],
  ['nazar', 'Назар', 21, 'Філологія', 'Київ', 'Оболонь', 5500, 'Вчу мови та збираю книжки.'],
  ['lia', 'Лія', 18, 'Культурологія', 'Київ', 'Поділ', 7000, 'Граю на клавішах у навушниках і люблю подорожі.'],
  ['artem', 'Артем', 23, 'Інженерія', 'Харків', 'Шевченківський', 5000, 'Часто майструю, у вихідні граю у футбол.'],
  ['marta', 'Марта', 20, 'Економіка', 'Харків', 'Київський', 5500, 'Зранку тренуюся, ввечері готую на день уперед.'],
  ['yurii', 'Юрій', 20, 'Екологія', 'Дніпро', 'Соборний', 5000, 'Вирощую зелень та люблю велопрогулянки.'],
  ['alina', 'Аліна', 22, 'Біологія', 'Дніпро', 'Центральний', 6000, 'Вдома читаю, а готувати люблю разом.'],
  ['ihor', 'Ігор', 20, 'Логістика', 'Одеса', 'Приморський', 6500, 'Вчуся у бібліотеці та влаштовую кіновечори.'],
  ['yaryna', 'Ярина', 19, 'Мистецтвознавство', 'Одеса', 'Київський', 7000, 'Малюю море й інколи запрошую друзів на чай.'],
  ['bohdan', 'Богдан', 22, 'Філософія', 'Київ', 'Голосіїв', 6000, 'Працюю ввечері й планую справи наперед.'],
  ['sofiia', 'Софія', 18, 'Право', 'Київ', 'Дарниця', 5500, 'Збираю пазли й дуже люблю ранкові прогулянки.'],
  ['roman', 'Роман', 23, 'Статистика', 'Львів', 'Личаківський', 6500, 'Люблю тишу й гострі соуси.'],
  ['mariia', 'Марія', 21, 'Психологія', 'Київ', 'Поділ', 6500, 'Збираю вініл і люблю спокійні вечори.'],
]

const universitiesByCity: Record<string, string> = {
  Київ: '79', Львів: '282', Харків: '62', Дніпро: '111', Одеса: '28',
}
const avatars = ['coral', 'lavender', 'lime'] as const
const sampleAvatars: Partial<Record<string, CustomAvatar>> = {
  solomiia: { ...defaultAvatar, tone: 'coral', face: 'oval', hair: 'bob', hairColor: 'ginger', accessory: 'earring' },
  bohdan: { ...defaultAvatar, expression: 'calm', hair: 'crop', glasses: 'round', clothing: 'hoodie' },
}
const hobbies = [['Книги', 'Готування'], ['Відеоігри', 'Настільні ігри'], ['Творчість', 'Кіно'], ['Спорт', 'Подорожі'], ['Музика', 'Книги']]

export const students: Student[] = people.map(([id, name, age, major, city, district, budget, bio], index) => ({
  ...emptyProfile,
  id, name, major, city, budget, bio, age: String(age), year: String(Math.min(5, age - 17)), targetCity: city,
  university: universityById.get(universitiesByCity[city])?.name ?? '',
  universityId: universitiesByCity[city], targetCityId: findCityByName(city)?.id, tone: avatars[index % avatars.length],
  districts: officialDistricts(findCityByName(city), [district]), avatar: sampleAvatars[id],
  roommates: index === 0 ? 2 : 1 + index % 3, moveIn: index % 4 === 2 ? '2027-02' : '2027-01',
  interests: hobbies[index % hobbies.length], status: index === 16 ? 'found' : index === 17 ? 'paused' : 'active',
  verified: true, responds: index % 3 === 0, knockedFirst: index === 2 || index === 6,
  ideal: ['Домовлятися про побут заздалегідь', 'Підтримувати особистий простір', 'Час від часу проводити час разом'][index % 3],
  answers: {
    wake: (index + 2) % 6, sleep: (index + 2) % 6, study: index % 6, evening: index % 6,
    clean: (index + 1) % 4, dishes: index % 4, cook: index % 4, chores: (index + 1) % 4,
    sharing: index % 4, guests: (index + 2) % 5, overnight: (index + 1) % 3,
    smoking: index % 7 === 4 ? 1 : index % 7 === 5 ? 2 : 0,
    acceptSmoking: index % 7 === 4 ? 1 : index % 7 === 5 ? 2 : 0,
    pets: index === 1 ? 0 : index % 4 === 3 ? 2 : 1, social: (index + 1) % 4,
  },
}))

export const studentById = (id: string) => students.find((student) => student.id === id)
export const personName = (id: string, profile: StudentProfile) => id === me ? profile.name || 'Ти' : studentById(id)?.name ?? 'Учасник'
export const personalKey = (id: string) => `person:${id}`
export const groupKey = (id: string) => `group:${id}`

const groupSeeds: (Omit<Group, 'rules' | 'memberColors'> & { rules: string })[] = [
  { id: 'nashi', name: 'Наші двері', city: 'Львів', districts: ['Галицький', 'Франківський'], budget: 6000, capacity: 4, owner: 'oksana', members: ['oksana', 'andrii', 'kateryna'], seeking: true, description: 'Шукаємо четвертого співмешканця. Любимо порядок, спокійні вечори та настільні ігри.', rules: 'Чергуємо прибирання, гостей узгоджуємо.', wishes: 'Людина зі схожим бюджетом і спокійним ритмом.' },
  { id: 'podil', name: 'Сусіди з Подолу', city: 'Київ', districts: ['Поділ'], budget: 6500, capacity: 3, owner: 'solomiia', members: ['solomiia', 'lia'], seeking: true, description: 'Шукаємо третю людину. Раз на тиждень влаштовуємо спільну вечерю.', rules: 'Без куріння вдома. Розподіляємо чергування.', wishes: 'Любить готувати або просто спілкуватися за вечерею.' },
  { id: 'quiet', name: 'Тихі вечори', city: 'Харків', districts: ['Шевченківський'], budget: 5500, capacity: 3, owner: 'marta', members: ['marta', 'artem'], seeking: true, description: 'Нам потрібен третій співмешканець, який поважає тишу ввечері.', rules: 'Після 23:00 дотримуємося тиші.', wishes: 'Заздалегідь узгоджує гостей.' },
  { id: 'weekend', name: 'Спільна кухня', city: 'Київ', districts: ['Голосіїв'], budget: 6200, capacity: 3, owner: 'bohdan', members: ['bohdan', me], seeking: true, description: 'Знайомимося, узгоджуємо бюджет та спільні правила.', rules: 'Домовляємося про чергування.', wishes: 'Відкрита до домовленостей людина.' },
]

const groups = groupSeeds.map((group) => {
  const city = findCityByName(group.city)
  return {
    ...group, cityId: city?.id, districts: officialDistricts(city, group.districts),
    rules: migrateRules(group.rules), memberColors: normalizeMemberColors(group.id, group.members),
  }
})

export function freshDemo(): DemoState {
  return {
    profile: { ...emptyProfile }, step: 0, completed: false, saved: [], skipped: [], outgoing: [],
    dismissed: [], matches: [], blocked: [], reported: {}, groups: groups.filter(({ id }) => id !== 'weekend'), applications: [], messages: {}, unread: [],
  }
}

export function sampleDemo(): Partial<DemoState> {
  const minute = 60 * 1000
  const now = Date.now()
  const messages: Record<string, Message[]> = {
    [personalKey('bohdan')]: [
      { id: 'p1', author: 'bohdan', text: 'Привіт! Можемо звірити наші побутові звички?', createdAt: now - 32 * minute },
    ],
    [personalKey('lia')]: [
      { id: 'p2', author: 'lia', text: 'Привіт! Чи зручно тобі жити на Подолі?', createdAt: now - 94 * minute },
    ],
    [groupKey('weekend')]: [
      { id: 'g1', author: 'bohdan', text: 'Вітаю! Пропоную обговорити наші правила співжиття тут.', createdAt: now - 1450 * minute },
      { id: 'g2', author: 'bohdan', text: 'Почнімо з чергувань на кухні?', createdAt: now - 1449 * minute },
      { id: 'g3', author: me, text: 'Гарна думка. Мені зручно чергувати у вихідні.', createdAt: now - 36 * minute },
      { id: 'g4', author: 'bohdan', text: 'Домовилися! Я можу прибирати посеред тижня.', createdAt: now - 33 * minute },
    ],
  }
  return { matches: ['bohdan', 'lia'], groups, messages, unread: [personalKey('bohdan'), groupKey('weekend')] }
}

export const money = (value: number) => `${new Intl.NumberFormat('uk-UA').format(value)} ₴`
export const study = (student: StudentProfile) => [student.major, student.year && `${student.year} курс`].filter(Boolean).join(' · ')

export function newApplication(groupId: string, studentId: string): Application {
  return { groupId, studentId, status: 'pending' }
}

export const isDiscoverable = (profile: StudentProfile) => !profile.hidden && profile.status === 'active'
