export const ruleCategories = [
  { label: 'Прибирання', options: [
    { value: 'weekly', label: 'Раз на тиждень' },
    { value: 'takeTurns', label: 'По черзі' },
    { value: 'cleanAfter', label: 'Кожен за собою' },
    { value: 'schedule', label: 'За спільним графіком' },
  ] },
  { label: 'Гості', options: [
    { value: 'noticeGuests', label: 'Попереджати про гостей' },
    { value: 'overnight', label: 'Ночівля за домовленістю' },
    { value: 'noSurpriseGuests', label: 'Без несподіваних гостей' },
  ] },
  { label: 'Спільні речі', options: [
    { value: 'askFirst', label: 'Питати перед використанням' },
    { value: 'shareSupplies', label: 'Спільні побутові засоби' },
    { value: 'separateFood', label: 'Особисті продукти окремо' },
  ] },
  { label: 'Побут', options: [
    { value: 'washDishes', label: 'Мити посуд після себе' },
    { value: 'splitExpenses', label: 'Ділити побутові витрати' },
    { value: 'coordinateShopping', label: 'Узгоджувати спільні покупки' },
  ] },
] as const

type RuleCategory = typeof ruleCategories[number]
type RuleId = RuleCategory['options'][number]['value']

const ruleLabels = new Map(ruleCategories.flatMap(({ options }) => options.map(({ value, label }) => [value, label] as const)))

export interface GroupRules {
  presets: RuleId[]
  custom: { id: string; text: string }[]
}

export const emptyGroupRules = (): GroupRules => ({ presets: [], custom: [] })

export function migrateRules(rules: GroupRules | string | undefined): GroupRules {
  if (typeof rules === 'string') {
    const text = rules.trim()
    return { presets: [], custom: text ? [{ id: 'legacy-rule', text }] : [] }
  }
  return {
    presets: Array.isArray(rules?.presets) ? [...new Set(rules.presets.filter((id) => ruleLabels.has(id)))] : [],
    custom: Array.isArray(rules?.custom) ? rules.custom.filter((rule) => rule && typeof rule.id === 'string' &&
      typeof rule.text === 'string' && rule.text.trim()) : [],
  }
}

export function visibleRules(rules: GroupRules) {
  const presets = rules.presets.flatMap((id) => {
    const text = ruleLabels.get(id)
    return text ? [{ id, text }] : []
  })
  return [...presets, ...rules.custom]
}
