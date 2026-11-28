import { FloorPlan } from '../components/Illustrations'
import { BottomNav } from '../components/Navigation'
import { apartmentFilters, filterApartments, housing, money, roomName } from '../data/demo'
import type { Apartment, Candidate, Filter } from '../types/demo'

const filters = Object.entries(apartmentFilters) as [Filter, string][]

function ApartmentCard({ apartment, budget, match }: { apartment: Apartment; budget: number; match?: Candidate }) {
  const { area, rent, metroMinutes, furnished, tone } = apartment
  const sharedFit = match && metroMinutes <= housing.metroFilterMinutes && rent <= Math.min(budget, match.targetRent)

  return (
    <article className="apartment">
      <div className={`apartment__image tone-${tone}`}>
        {sharedFit && <span className="apartment__fit">Підходить вам обом</span>}
        <FloorPlan alternate={!furnished} />
      </div>
      <div className="apartment__body">
        <div className="apartment__prices">
          <div><strong>{money(rent / housing.rentShares)}</strong><p>з особи на місяць</p></div>
          <div><h2>{roomName.title} · {area} м²</h2><p>{money(rent)} разом</p></div>
        </div>
        <ul className="apartment__tags">
          <li className="tag">{metroMinutes} хв до метро</li>
          <li className="tag">{furnished ? 'З меблями' : 'Без меблів'}</li>
        </ul>
      </div>
    </article>
  )
}

export default function ApartmentsPage({
  budget, filter, match, onFilter,
}: {
  budget: number
  filter: Filter
  match?: Candidate
  onFilter: (filter: Filter) => void
}) {
  const listings = filterApartments(filter)

  return (
    <>
      <main className="apartments">
        <h1>Квартири для двох</h1>
        <p className="apartments__description">{match ? `Ви з ${match.withName}` : housing.city} · до {money(budget)} на місяць</p>

        <div className="apartments__filters" role="group" aria-label="Фільтри квартир">
          {filters.map(([value, label]) => (
            <button type="button" key={value} className="chip" aria-pressed={value === filter} onClick={() => onFilter(value)}>
              {label}
            </button>
          ))}
        </div>
        <div className="apartments__list" aria-live="polite">
          {listings.length ? listings.map((apartment) => (
            <ApartmentCard key={apartment.id} apartment={apartment} budget={budget} match={match} />
          )) : <p>За цим фільтром поки немає квартир.</p>}
        </div>
      </main>
      <BottomNav active="apartments" />
    </>
  )
}
