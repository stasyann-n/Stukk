import cityRows from './catalogs/cities.json'
import universityRows from './catalogs/universities.json'

export interface CatalogOption {
  id: string
  name: string
  detail?: string
  search: string
}

export interface University {
  id: string
  name: string
  city: string
  aliases: string[]
  parentId?: string
}

export type City = typeof cityRows[number]

const collator = new Intl.Collator('uk')
export const normalizeSearch = (value: string) =>
  value.toLocaleLowerCase('uk').normalize('NFKC').replace(/['’ʼ`]/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export const cities = [...cityRows].sort((a, b) => collator.compare(a.name, b.name) || collator.compare(a.region, b.region))
export const cityById = new Map(cities.map((city) => [city.id, city]))
export const cityOptions: CatalogOption[] = cities.map((city) => ({
  id: city.id,
  name: city.name,
  detail: [city.region, city.county && `${city.county} район`].filter(Boolean).join(' · '),
  search: normalizeSearch(`${city.name} ${city.region} ${city.county}`),
}))

export function findCityByName(name: string) {
  const normalized = normalizeSearch(name)
  const matches = cities.filter((city) => normalizeSearch(city.name) === normalized)
  return matches.length === 1 ? matches[0] : undefined
}

export const universities: University[] = universityRows
export const universityById = new Map(universities.map((university) => [university.id, university]))
export const universityOptions: CatalogOption[] = [...universities].sort((a, b) => collator.compare(a.name, b.name)).map((university) => {
  const parent = university.parentId ? universityById.get(university.parentId) : undefined
  return {
    id: university.id,
    name: university.name,
    detail: university.city,
    search: normalizeSearch([` ${university.id} `, university.name, university.city, ...university.aliases,
      parent?.name ?? '', ...(parent?.aliases ?? [])].join(' ')),
  }
})

export function findLegacyUniversity(name: string, city: string) {
  const normalized = normalizeSearch(name)
  const matches = universities.filter((university) => (!city || normalizeSearch(city) === normalizeSearch(university.city)) &&
    [university.name, ...university.aliases].some((alias) => normalizeSearch(alias) === normalized))
  return matches.length === 1 ? matches[0] : undefined
}

const legacyDistricts: Record<string, Record<string, string>> = {
  Київ: {
    Поділ: 'Подільський', Голосіїв: 'Голосіївський', 'Солом’янка': 'Солом’янський',
    Оболонь: 'Оболонський', Дарниця: 'Дарницький',
  },
  Львів: { Сихів: 'Сихівський' },
}

export function officialDistricts(city: City | undefined, values: string[]) {
  if (!city) return values
  const official = new Map(city.districts.map(({ name }) => [normalizeSearch(name), name]))
  const aliases = legacyDistricts[city.name] ?? {}
  return Array.from(new Set(values.map((name) => official.get(normalizeSearch(aliases[name] ?? name)) ?? name)))
}

export function searchOptions(options: CatalogOption[], query: string) {
  const normalized = normalizeSearch(query)
  if (!normalized) return options
  const terms = normalized.split(' ')
  const direct: CatalogOption[] = []
  const related: CatalogOption[] = []
  for (const option of options) {
    if (!terms.every((term) => option.search.includes(term))) continue
    const name = normalizeSearch(option.name)
    if (name.startsWith(normalized)) direct.push(option)
    else related.push(option)
  }
  return [...direct, ...related]
}
