export const budgetRange = { minimum: 4000, maximum: 25000, step: 500 }

export function isSupportedBudget(value: number) {
  const { minimum, maximum, step } = budgetRange
  return value >= minimum && value <= maximum && (value - minimum) % step === 0
}
