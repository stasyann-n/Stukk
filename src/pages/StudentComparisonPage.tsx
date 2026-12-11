import Icon from '../components/Icon'
import { Avatar, Score } from '../components/Student'
import type { getCompatibility } from '../data/compatibility'
import { money } from '../data/demo'
import { criteria, household, living, rhythm, type Prompt } from '../data/questions'
import type { Question, Student } from '../types/demo'
import '../styles/student-comparison.css'

type Candidate = { student: Student; fit: ReturnType<typeof getCompatibility> }
type Row = { label: string; value: (student: Student) => string | undefined }

const monthFormat = new Intl.DateTimeFormat('uk-UA', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const collator = new Intl.Collator('uk')
const list = (items: string[]) => [...items].sort(collator.compare).join(', ')

const housing: Row[] = [
  { label: 'Бюджет на місяць', value: ({ budget }) => budget > 0 ? money(budget) : undefined },
  { label: 'Бажане місто', value: ({ targetCity }) => targetCity },
  { label: 'Райони', value: ({ districts }) => list(districts) },
]

const wishes: Row[] = [
  { label: 'Заселення', value: ({ moveIn }) => {
    const date = new Date(`${moveIn}-01T00:00:00Z`)
    return Number.isNaN(date.getTime()) ? undefined : monthFormat.format(date)
  } },
  { label: 'Кількість співмешканців', value: ({ roommates }) => roommates > 0 ? String(roommates) : undefined },
  { label: 'Для мене принципово', value: ({ priorities }) => list(priorities.map((item) => criteria[item])) },
  { label: 'Побажання до співмешканців', value: ({ ideal }) => ideal.trim() },
  { label: 'Інтереси', value: ({ interests }) => list(interests) },
]

const promptLabels: Record<Question, string> = {
  wake: 'Підйом', sleep: 'Сон', study: 'Навчання поза парами', clean: 'Прибирання', dishes: 'Посуд',
  cook: 'Готування', chores: 'Розподіл обов’язків', guests: 'Частота візитів', overnight: 'Гості з ночівлею',
  smoking: 'Куріння', acceptSmoking: 'Ставлення до куріння', pets: 'Домашні тварини', social: 'Спілкування',
}

function answerRows(prompts: Prompt[]): Row[] {
  return prompts.map(({ key, options }) => ({
    label: promptLabels[key],
    value: ({ answers }) => options[answers[key] ?? -1],
  }))
}

const sections = [
  { title: 'Житло', rows: housing },
  { title: 'Ритм дня', rows: answerRows(rhythm) },
  { title: 'Побутові звички', rows: answerRows(household) },
  { title: 'Спільне проживання', rows: answerRows(living) },
  { title: 'Побажання', rows: wishes, optional: true },
]

export default function StudentComparisonPage({ pair }: { pair?: [Candidate, Candidate] }) {
  return <main className="screen detail-page stack">
    <a className="button button--secondary compare-back" href="#doors/saved"><Icon name="back" />До збережених профілів</a>
    <h1 className="page-title">Порівняння студентів</h1>
    {pair ? <>
      <p className="muted">Рядки з різними відповідями підсвічені лавандовим.</p>
      <p className="muted compare-scroll-hint">Гортай таблицю вбік, щоб побачити обидва профілі.</p>
      <div className="compare-scroll" role="region" aria-label="Таблиця порівняння" tabIndex={0}>
        <table className="compare-table">
          <thead><tr>
            <th scope="col">Параметр</th>
            {pair.map(({ student }) => <th key={student.id} scope="col">
              <span className="compare-student"><Avatar profile={student} />{student.name}</span>
            </th>)}
          </tr></thead>
          <tbody><tr>
            <th scope="row">Сумісність із тобою</th>
            {pair.map(({ student, fit }) => <td key={student.id}>
              <Score fit={fit} />
              {fit.blocking && fit.score !== null && <div className="muted compare-percent">
                {fit.score}%{fit.partial && ' · попередньо'}
              </div>}
            </td>)}
          </tr></tbody>
          {sections.map(({ title, rows, optional }) => {
            const values = rows.map(({ label, value }) => ({ label, cells: pair.map(({ student }) => value(student)) }))
              .filter(({ cells }) => !optional || cells.some(Boolean))
            if (!values.length) return null
            return <tbody key={title}>
              <tr><th scope="rowgroup" colSpan={3}>{title}</th></tr>
              {values.map(({ label, cells: [left, right] }) => <tr key={label} className={left && right && left !== right ? 'compare-different' : undefined}>
                <th scope="row">{label}</th>
                {[left, right].map((value, index) => <td key={pair[index].student.id}>
                  {value || <span className="muted">Не вказано</span>}
                </td>)}
              </tr>)}
            </tbody>
          })}
        </table>
      </div>
    </> : <p className="empty-state">Обери два збережені профілі, щоб відкрити порівняння.</p>}
  </main>
}
