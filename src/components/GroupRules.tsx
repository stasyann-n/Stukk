import { useState } from 'react'
import { Tiles } from './Controls'
import { newId, toggle } from '../data/actions'
import { ruleCategories, visibleRules, type GroupRules } from '../data/groupRules'

export function GroupRuleTags({ rules }: { rules: GroupRules }) {
  const entries = visibleRules(rules)
  return <ul className="item-tags group-rule-tags">
    {entries.map(({ id, text }) => <li key={id} className="tag">{text}</li>)}
  </ul>
}

export default function GroupRulesEditor({ rules, onChange }: { rules: GroupRules; onChange: (rules: GroupRules) => void }) {
  const [editing, setEditing] = useState<string>()
  const [text, setText] = useState('')

  function clearEdit() {
    setText('')
    setEditing(undefined)
  }

  function save() {
    const trimmed = text.trim()
    if (!trimmed) return
    const custom = editing ? rules.custom.map((rule) => rule.id === editing ? { ...rule, text: trimmed } : rule)
      : [...rules.custom, { id: newId(), text: trimmed }]
    onChange({ ...rules, custom })
    clearEdit()
  }

  return <section className="group-rules-editor stack" aria-label="Побутові правила">
    <div><h3>Побутові правила</h3><p className="muted">Необов’язково. Можна обрати кілька.</p></div>
    {ruleCategories.map(({ label, options }) => <Tiles key={label} label={label} options={options}
      selected={rules.presets} multiple onChange={(value) => onChange({ ...rules, presets: toggle(rules.presets, value) })} />)}
    {rules.custom.length > 0 && <ul className="stack">
      {rules.custom.map((rule) => <li className="panel group-rule-editor__custom" key={rule.id}>
        <p>{rule.text}</p>
        <div className="item-tags">
          <button type="button" className="chip" aria-label={`Редагувати правило: ${rule.text}`}
            onClick={() => { setEditing(rule.id); setText(rule.text) }}>Редагувати</button>
          <button type="button" className="chip danger" aria-label={`Видалити правило: ${rule.text}`}
            onClick={() => {
              onChange({ ...rules, custom: rules.custom.filter(({ id }) => id !== rule.id) })
              if (editing === rule.id) clearEdit()
            }}>Видалити</button>
        </div>
      </li>)}
    </ul>}
    <label className="field">{editing ? 'Редагування правила' : 'Власне правило'}
      <textarea rows={2} maxLength={350} value={text} onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            save()
          }
        }} />
    </label>
    <div className="item-tags">
      <button type="button" className="chip" disabled={!text.trim()} onClick={save}>{editing ? 'Зберегти правило' : 'Додати правило'}</button>
      {editing && <button type="button" className="chip" onClick={clearEdit}>Скасувати редагування правила</button>}
    </div>
  </section>
}
