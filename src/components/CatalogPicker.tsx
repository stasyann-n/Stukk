import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react'
import { cityById, cityOptions, searchOptions, universityById, universityOptions, type CatalogOption, type City, type University } from '../data/catalogs'

const PAGE_SIZE = 50

function CatalogPicker({ label, placeholder, options, selectedId, onSelect, onEdit }: {
  label: string; placeholder: string; options: CatalogOption[]; selectedId?: string;
  onSelect: (id: string) => void; onEdit?: () => void
}) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [visible, setVisible] = useState(PAGE_SIZE)
  const selected = selectedId ? options.find((option) => option.id === selectedId) : undefined
  const query = draft ?? (onEdit ? selected?.name : '') ?? ''
  const results = useMemo(() => searchOptions(options, query), [options, query])
  const shown = results.slice(0, visible)

  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, id, open])

  function choose(option: CatalogOption) {
    if (option.id !== selectedId) onSelect(option.id)
    setDraft(null)
    setOpen(false)
    setActive(-1)
    setVisible(PAGE_SIZE)
  }

  function navigate(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
      setActive(-1)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      const next = active < 0
        ? event.key === 'ArrowDown' ? 0 : shown.length - 1
        : Math.max(0, Math.min(results.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)))
      if (!results.length) return
      if (next >= visible) setVisible(visible + PAGE_SIZE)
      setActive(next)
    } else if (event.key === 'Enter' && (open || Boolean(draft))) {
      event.preventDefault()
      if (open && active >= 0 && results[active]) choose(results[active])
      else setOpen(true)
    }
  }

  return <div className="catalog-picker">
    <label className="field" htmlFor={id}>{label}
      <input id={id} type="text" role="combobox" aria-expanded={open} aria-autocomplete="list"
        aria-controls={open ? `${id}-results` : undefined} aria-activedescendant={open && active >= 0 && shown[active] ? `${id}-option-${active}` : undefined}
        autoComplete="off" placeholder={placeholder} value={draft ?? selected?.name ?? ''}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => { setOpen(false); setActive(-1); setDraft(null) }}
        onKeyDown={navigate}
        onChange={(event) => {
          setDraft(event.target.value)
          setOpen(true)
          setActive(-1)
          setVisible(PAGE_SIZE)
          if (selectedId) onEdit?.()
        }} />
    </label>
    {open && <>
      <ul id={`${id}-results`} className="catalog-picker__results" role="listbox" aria-label={label}
        onScroll={(event) => {
          const list = event.currentTarget
          if (shown.length < results.length && list.scrollHeight - list.scrollTop - list.clientHeight < 60) {
            setVisible((limit) => limit + PAGE_SIZE)
          }
        }}>
        {shown.map((option, index) => <li id={`${id}-option-${index}`} role="option" aria-selected={option.id === selectedId}
          className={index === active ? 'is-active' : undefined} key={option.id}
          onMouseDown={(event) => event.preventDefault()} onClick={() => choose(option)}>
          <strong>{option.name}</strong>{option.detail && <span>{option.detail}</span>}
        </li>)}
      </ul>
      {!shown.length && <p className="muted" role="status">Записів за цим пошуком немає.</p>}
    </>}
  </div>
}

export function UniversityPicker({ value, onChange }: { value?: string; onChange: (university?: University) => void }) {
  return <CatalogPicker label="Університет" placeholder="Назва або абревіатура" options={universityOptions} selectedId={value}
    onSelect={(id) => onChange(universityById.get(id))} onEdit={() => onChange()} />
}

export function CityPicker({ label, value, onChange }: { label: string; value?: string; onChange: (city?: City) => void }) {
  return <div className="catalog-field">
    <CatalogPicker label={label} placeholder="Почни вводити назву міста" options={cityOptions} selectedId={value}
      onSelect={(id) => onChange(cityById.get(id))} />
    {value && <button type="button" className="chip" onClick={() => onChange()}>Очистити місто</button>}
  </div>
}

export function DistrictPicker({ city, values, onChange, label = 'Бажані райони' }: {
  city?: City; values: string[]; onChange: (values: string[]) => void; label?: string
}) {
  const districts = city?.districts ?? []
  const legacy = values.filter((name) => !districts.some((district) => district.name === name))
  const remove = (name: string) => onChange(values.filter((value) => value !== name))

  return <fieldset className="tiles district-picker">
    <legend>{label}</legend>
    <div className="item-tags">
      <button type="button" className="chip" aria-pressed={!values.length} onClick={() => onChange([])}>Будь-який район</button>
      {districts.map((district) => <button type="button" className="chip" key={district.id}
        aria-pressed={values.includes(district.name)} onClick={() => values.includes(district.name)
          ? remove(district.name) : onChange([...values, district.name])}>{district.name}</button>)}
    </div>
    {!districts.length && <p className="muted">{city ? 'У довіднику для цього міста немає адміністративних районів.' : 'Обери місто, щоб побачити його райони.'}</p>}
    {legacy.map((name) => <button type="button" className="chip" key={name} aria-label={`Видалити раніше збережений район: ${name}`}
      onClick={() => remove(name)}>{name} ×</button>)}
  </fieldset>
}
