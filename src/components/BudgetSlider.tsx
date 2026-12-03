import { useId } from 'react'
import { budgetRange } from '../data/budget'
import { money } from '../data/demo'

const { minimum, maximum, step } = budgetRange

export default function BudgetSlider({ label, value, onChange, optional = true, unsetLabel = 'Не визначено' }: {
  label: string; value: number; onChange: (value: number) => void; optional?: boolean; unsetLabel?: string
}) {
  const id = useId()
  const amount = value > 0 ? money(value) : unsetLabel

  return <div className="budget-slider">
    <div className="budget-slider__heading">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{amount}</output>
    </div>
    <input id={id} type="range" min={minimum} max={maximum} step={step}
      value={value || minimum} aria-valuetext={amount}
      onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      onPointerUp={(event) => { if (!value) onChange(event.currentTarget.valueAsNumber) }}
      onKeyDown={(event) => {
        if (!value && ['Home', 'ArrowLeft', 'ArrowDown'].includes(event.key)) {
          event.preventDefault()
          onChange(minimum)
        }
      }} />
    <div className="budget-slider__limits"><span>{money(minimum)}</span><span>{money(maximum)}</span></div>
    {optional && Boolean(value) && <button type="button" className="chip" onClick={() => onChange(0)}>Очистити бюджет</button>}
  </div>
}
