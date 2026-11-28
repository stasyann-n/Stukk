import { useEffect, useId, useRef, type ReactNode } from 'react'
import Icon from './Icon'

export function Segments<T extends string>({ label, items, value, onChange }: {
  label: string; items: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (value: T) => void
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {items.map((item) => <button type="button" className="chip" key={item.value} aria-pressed={value === item.value}
        onClick={() => onChange(item.value)}>{item.label}</button>)}
    </div>
  )
}

export function Tiles<T extends string | number>({ label, options, selected, onChange, multiple, columns = 2, max }: {
  label: string; options: ReadonlyArray<{ value: T; label: string; icon?: string }>; selected: readonly T[];
  onChange: (value: T) => void; multiple?: boolean; columns?: 2 | 3; max?: number
}) {
  const name = useId()
  return (
    <fieldset className="tiles">
      <legend>{label}</legend>
      <div className={`tiles__grid tiles__grid--${columns}`}>
        {options.map((option) => {
          const checked = selected.includes(option.value)
          return <label className="choice tile" key={option.value}>
            <input type={multiple ? 'checkbox' : 'radio'} name={name} aria-label={option.label} checked={checked}
              disabled={max !== undefined && selected.length >= max && !checked} onChange={() => onChange(option.value)} />
            <span>{option.icon && <i aria-hidden="true">{option.icon}</i>}{option.label}</span>
          </label>
        })}
      </div>
    </fieldset>
  )
}

export function Progress({ step, total }: { step: number; total: number }) {
  return <div className="survey__progress">
    <div className="rules__progress" role="progressbar" aria-label="Етап анкети" aria-valuenow={step} aria-valuemin={1} aria-valuemax={total}>
      {Array.from({ length: total }, (_, index) => <span key={index} className={index < step ? 'is-filled' : ''} />)}
    </div>
    <span className="rules__step" aria-hidden="true">{step}/{total}</span>
  </div>
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog className="modal" ref={ref} aria-labelledby={heading}
      onCancel={(event) => { event.preventDefault(); onClose() }}>
      <header><h2 id={heading}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Закрити" onClick={onClose}><Icon name="close" /></button>
      </header>
      {children}
    </dialog>
  )
}

export function SearchField({ label, value, choices, onChange, maxLength = 90 }: {
  label: string; value: string; choices: readonly string[]; onChange: (value: string) => void; maxLength?: number
}) {
  const listId = useId()
  return <label className="field">{label}
    <input list={listId} value={value} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    <datalist id={listId}>{choices.map((choice) => <option key={choice} value={choice} />)}</datalist>
  </label>
}

export function FilterBar({ queryLabel, placeholder, cityLabel, choices, query, city, onQuery, onCity, children }: {
  queryLabel: string; placeholder: string; cityLabel: string; choices: readonly string[]; query: string; city: string;
  onQuery: (query: string) => void; onCity: (city: string) => void; children?: ReactNode
}) {
  return <div className="filter-panel panel">
    <label className="field">{queryLabel}
      <input type="search" value={query} placeholder={placeholder} onChange={(event) => onQuery(event.target.value)} />
    </label>
    <label className="field">{cityLabel}
      <select aria-label={cityLabel} value={city} onChange={(event) => onCity(event.target.value)}>
        <option value="">Усі міста</option>{choices.map((option) => <option key={option}>{option}</option>)}
      </select>
    </label>
    {children}
  </div>
}
