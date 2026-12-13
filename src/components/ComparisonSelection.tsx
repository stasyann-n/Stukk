import { useState } from 'react'
import { housingSummary, type Candidate } from '../data/student-comparison'
import { Modal } from './Controls'
import Icon from './Icon'
import { Avatar, Score } from './Student'

export type Selection = {
  candidates: Candidate[]
  available: Candidate[]
  onSelect: (ids: string[]) => void
}

export function CandidatePicker({ selection, replace }: { selection: Selection; replace?: Candidate }) {
  const [open, setOpen] = useState(false)
  const { candidates, available, onSelect } = selection
  if (!available.length) return null

  function choose(id: string) {
    const ids = candidates.map(({ student }) => student.id)
    onSelect(replace ? ids.map((current) => current === replace.student.id ? id : current) : [...ids, id])
    setOpen(false)
  }

  return <>
    <button type="button" className="chip compare-picker" aria-haspopup="dialog"
      aria-label={replace && `Замінити: ${replace.student.name}`} onClick={() => setOpen(true)}>
      {replace ? <><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 8h17l-4-4M21 16H4l4 4" /></svg>Замінити</> :
        <><span aria-hidden="true">+</span>Додати студента</>}
    </button>
    {open && <Modal title={replace ? `Заміна для «${replace.student.name}»` : 'Додати зі збережених'} onClose={() => setOpen(false)}>
      {available.map(({ student, fit }) => <button key={student.id} className="panel compare-option" type="button"
        aria-label={`Обрати: ${student.name}`} onClick={() => choose(student.id)}>
        <Avatar profile={student} />
        <span><strong>{student.name}</strong><span className="muted">{housingSummary(student)}</span></span>
        <Score fit={fit} />
      </button>)}
    </Modal>}
  </>
}

export function RemoveCandidate({ selection, candidate }: { selection: Selection; candidate: Candidate }) {
  const { student } = candidate
  return <button type="button" className="compare-remove" aria-label={`Прибрати з порівняння: ${student.name}`}
    onClick={() => selection.onSelect(selection.candidates.map((item) => item.student.id).filter((id) => id !== student.id))}>
    <Icon name="close" />
  </button>
}

export const comparisonLimit = 2

export function ComparisonSelection({ selection }: { selection: Selection }) {
  const { candidates, available, onSelect } = selection
  if (!candidates.length && !available.length) return <p className="empty-state">
    Збережи хоча б одну анкету, щоб порівняти її зі своєю. <a className="compare-catalog" href="#doors/catalog">До каталогу</a>
  </p>
  return <section className="panel compare-selection" aria-label="Вибір студентів для порівняння">
    <div className="panel-heading">
      <h2>Порівняти зі мною</h2>
      <span className="tag" role="status">Вибрано {candidates.length}/{comparisonLimit}</span>
    </div>
    {candidates.length === 0 ? <p className="muted">Твоя анкета вже в порівнянні. Обери одного або двох студентів.</p> :
      <div className="compare-picks">
        {candidates.map((candidate) => <div key={candidate.student.id}>
          <Avatar profile={candidate.student} />
          <strong>{candidate.student.name}</strong>
          <RemoveCandidate selection={selection} candidate={candidate} />
        </div>)}
      </div>}
    <div className="compare-actions">
      <button type="button" className="chip chip--active" disabled={!candidates.length}
        onClick={() => { window.location.hash = 'doors/saved/compare' }}>Порівняти</button>
      {candidates.length > 0 && <button type="button" className="chip" onClick={() => onSelect([])}>Скасувати вибір</button>}
    </div>
  </section>
}
