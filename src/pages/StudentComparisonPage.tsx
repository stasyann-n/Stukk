import { useState } from 'react'
import { CandidatePicker, comparisonLimit, RemoveCandidate, type Selection } from '../components/ComparisonSelection'
import { Modal, Segments } from '../components/Controls'
import Icon from '../components/Icon'
import { Avatar, FitDetails } from '../components/Student'
import {
  comparisonSections, comparisonSummary, housingSummary, type Candidate, type ComparisonRow, type Filter,
} from '../data/student-comparison'
import type { StudentProfile } from '../types/demo'
import '../styles/student-comparison.css'

const filters = [
  { value: 'all', label: 'Усе' }, { value: 'match', label: 'Збіги' },
  { value: 'different', label: 'Відмінності' }, { value: 'important', label: 'Важливі розбіжності' },
] as const

const empty = {
  all: 'Поки немає відповідей.',
  match: 'Серед заповнених відповідей поки немає точних збігів.',
  different: 'Серед заповнених відповідей немає відмінностей.',
  important: 'За наявними відповідями принципових розбіжностей не виявлено.',
}

function InfoIcon() {
  return <svg aria-hidden="true" className="compare-info" viewBox="0 0 20 20">
    <circle cx="10" cy="10" r="8" /><path d="M10 9v5m0-8v.3" />
  </svg>
}

function OwnCard({ profile }: { profile: StudentProfile }) {
  return <section className="compare-own" aria-label="Моя анкета">
    <Avatar profile={profile} />
    <div>
      <h2><span>Я</span>{profile.name}</h2>
      <p>{housingSummary(profile) || 'Моя анкета'}</p>
    </div>
    <a href="#rules/edit/compare" aria-label="Редагувати мою анкету">
      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m4 16 12-12a2.83 2.83 0 0 1 4 4L8 20l-5 1Zm10-10 4 4" /></svg>
    </a>
  </section>
}

function status(fit: Candidate['fit']) {
  if (fit.score === null) return 'Недостатньо даних'
  if (fit.blocking) return 'Принципова розбіжність'
  if (fit.partial) return 'Попередня оцінка'
  return fit.rows.every((row) => row.score === 100) ? 'Повний збіг за оцінкою' : 'Є розбіжності'
}

function CandidateCard({ candidate, selection }: { candidate: Candidate; selection: Selection }) {
  const { student, fit } = candidate
  const [explaining, setExplaining] = useState(false)
  const score = fit.score === null ? '—' : `${fit.score}%`
  const preliminary = fit.partial && fit.blocking
  return <article className="compare-card" aria-label={student.name} data-blocking={fit.blocking}>
    <RemoveCandidate candidate={candidate} selection={selection} />
    <div className="compare-identity">
      <Avatar profile={student} />
      <h2>{student.name}</h2>
    </div>
    <button type="button" className="compare-score" onClick={() => setExplaining(true)}
      aria-haspopup="dialog" aria-label={`Пояснити сумісність: ${student.name}`}
      aria-description={`${score} ${status(fit)}${preliminary ? ' · попередньо' : ''}`}>
      <strong>{score}<InfoIcon /></strong>
      {fit.score !== null && <span className="compare-track"><span style={{ width: `${fit.score}%` }} /></span>}
      <span>{status(fit)}{preliminary && <small>Попередня оцінка</small>}</span>
    </button>
    <CandidatePicker selection={selection} replace={candidate} />
    {explaining && <Modal title={`Я та ${student.name}`} onClose={() => setExplaining(false)}>
      {fit.score !== null && <p>Сумісність — {fit.score}%{fit.partial && ' · попередньо'}. Це середнє оцінок за доступними критеріями.</p>}
      {fit.partial && <p className="muted">В анкетах бракує даних для повної оцінки. Пропущені відповіді не знижують бал.</p>}
      <FitDetails fit={fit} />
    </Modal>}
  </article>
}

function Insights({ profile, candidate }: { profile: StudentProfile; candidate: Candidate }) {
  const { strength, difference, blocking, question } = comparisonSummary(profile, candidate)
  return <article className="compare-insights">
    <h3>{candidate.student.name}</h3>
    {strength && <p><span className="compare-mark match"><Icon name="check" /></span>{strength}</p>}
    {difference && <p><span className="compare-mark different" aria-hidden="true">≠</span>{difference}</p>}
    {blocking.length > 0 && <p className="conflict"><span className="compare-mark important" aria-hidden="true">!</span>
      <span><b>Принципово</b> · {blocking.join(', ')}</span></p>}
    {candidate.fit.score === null && <p>Бракує відповідей для висновків. Заповни свою анкету, щоб побачити оцінку.</p>}
    <p className="compare-discussion"><Icon name="chat" />{question}</p>
  </article>
}

const relations = {
  match: { mark: '✓', label: 'Збіг' }, different: { mark: '≠', label: 'Відмінність' },
  unknown: { mark: '–', label: 'Недостатньо даних' },
}

function explanation(row: ComparisonRow, cell: ComparisonRow['cells'][number]) {
  const { topic, relation } = cell
  if (topic?.blocking && topic.label === 'Куріння') {
    return 'Звичка курити суперечить вимозі іншої людини. ' + topic.explanation
  }
  if (topic?.blocking) return `Принципова розбіжність за критерієм «${topic.label}». ${topic.explanation}`
  if (relation === 'unknown') return 'Бракує відповіді в одній або обох анкетах.'
  if (row.label === 'Бюджет на місяць' && relation === 'match') return 'Ваші бюджети збігаються.'
  const comparison = relation === 'match' ? 'Відповіді збігаються.' : 'Відповіді різні. Це варто обговорити.'
  if (!topic) return comparison + ' Цей пункт не має окремого бала.'
  if (topic.score === null) return comparison + ' Для оцінки критерію бракує даних.'
  return `${comparison} ${topic.label} — ${topic.score}%. ${topic.explanation}`
}

function Answers({ row }: { row: ComparisonRow }) {
  const [expanded, setExpanded] = useState(false)
  return <div className="compare-row">
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {row.label}<InfoIcon />
    </button>
    <dl className="compare-values">
      <div className="compare-mine"><dt>Я</dt><dd>{row.mine || 'Не вказано'}</dd></div>
      {row.cells.map(({ student, relation, value, topic }) => <div key={student.id} className={`compare-value ${relation}`}>
        <dt><span aria-label={relations[relation].label} role="img">{relations[relation].mark}</span>{student.name}
          {topic?.blocking && <span className="important" role="img" aria-label={`Принципова розбіжність: ${topic.label}`}>!</span>}
        </dt>
        <dd>{value || 'Не вказано'}</dd>
      </div>)}
    </dl>
    {expanded && <div className="compare-explanation">
      {row.cells.map((cell) => <p key={cell.student.id}><b>{cell.student.name}</b> · {explanation(row, cell)}</p>)}
    </div>}
  </div>
}

function Details({ profile, candidates }: { profile: StudentProfile; candidates: Candidate[] }) {
  const [filter, setFilter] = useState<Filter>('all')
  const sections = comparisonSections(profile, candidates, filter)
  return <section className="compare-details stack" aria-label="Детальне порівняння">
    <h2>Відповіді в анкетах</h2>
    <Segments label="Фільтр порівняння" items={filters} value={filter} onChange={setFilter} />
    {filter === 'important' && sections.length > 0 && <p className="muted">
      Тут усі відповіді за критеріями, у яких є принципова розбіжність.
    </p>}
    {!sections.length && <p className="empty-state" role="status">{empty[filter]}</p>}
    {sections.map(({ title, rows }, index) => {
      const important = rows.some(({ cells }) => cells.some(({ topic }) => topic?.blocking))
      return <details className="compare-topic" key={filter + title} open={filter !== 'all' || index === 0}>
        <summary>
          <span>{title}</span>
          {important && <span className="compare-mark important" role="img" aria-label="Принципова розбіжність">!</span>}
          <span className="compare-count">{rows.length}</span>
          <Icon name="back" />
        </summary>
        <div>{rows.map((row) => <Answers row={row} key={row.label} />)}</div>
      </details>
    })}
  </section>
}

export default function StudentComparisonPage({ profile, selection, accountDemo }: {
  profile: StudentProfile; selection: Selection; accountDemo: boolean
}) {
  const { candidates } = selection
  return <main className="screen detail-page stack comparison">
    <a className="compare-back" href="#doors/saved"><Icon name="back" />До збережених профілів</a>
    <h1 className="page-title">Порівняння студентів</h1>
    {accountDemo && <p className="muted">Твоя анкета порівнюється зі збереженими демоанкетами.</p>}
    <OwnCard profile={profile} />
    {candidates.length > 0 ? <>
      <div className="compare-grid">
        {candidates.map((candidate) => <CandidateCard key={candidate.student.id} candidate={candidate} selection={selection} />)}
      </div>
      {candidates.length < comparisonLimit && <CandidatePicker selection={selection} />}
      <section className="compare-overview stack">
        <h2>Що варто знати перед вибором?</h2>
        <div className="compare-grid">
          {candidates.map((candidate) => <Insights key={candidate.student.id} profile={profile} candidate={candidate} />)}
        </div>
        {candidates.some(({ fit }) => fit.partial) && <p className="muted">Частина відповідей відсутня. Висновки за неповними анкетами попередні.</p>}
      </section>
      <Details profile={profile} candidates={candidates} />
    </> : <>
      <p className="empty-state">Обери одну або дві збережені анкети для порівняння зі своєю.</p>
      <CandidatePicker selection={selection} />
    </>}
  </main>
}
