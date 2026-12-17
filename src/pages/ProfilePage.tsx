import { useState } from 'react'
import { AuthBanner, ResumeOnboardingCard } from '../components/AuthControls'
import { Modal } from '../components/Controls'
import AvatarEditor, { type AvatarSavePayload } from '../components/AvatarEditor'
import Icon from '../components/Icon'
import DiscoveryNotice from '../components/DiscoveryNotice'
import { useDiscoveryControls } from '../useDiscovery'
import { BackLink, Wordmark } from '../components/Navigation'
import { FitDetails, ProfileFacts, ProfileIntro } from '../components/Student'
import { getCompatibility } from '../data/compatibility'
import { isDiscoverable, studentById } from '../data/demo'
import { statuses } from '../data/questions'
import type { CurrentUser } from '../types/api'
import type { DemoState, SearchStatus, Student, StudentProfile } from '../types/demo'
import type { Profile } from '../types/profile'

export function OwnProfilePage({ state, onChange, onSaveAppearance, onVerify, onUnblock, onReset, account }: {
  state: DemoState; onChange: (patch: Partial<StudentProfile>) => void;
  onSaveAppearance: (payload: AvatarSavePayload) => Promise<void> | void;
  onVerify: () => void; onUnblock: (id: string) => void; onReset: () => void
  account?: { user: CurrentUser; profile?: Profile; onSignOut: () => void; signingOut: boolean; signOutError: string }
}) {
  const [reset, setReset] = useState(false)
  const discovery = useDiscoveryControls()
  const changeVisibility = discovery?.save ?? onChange
  const busy = discovery && (discovery.saving || !discovery.ready)
  const [editAvatar, setEditAvatar] = useState(false)
  const [appearanceNotice, setAppearanceNotice] = useState('')
  const [visibility, setVisibility] = useState(false)
  const { profile } = state
  const hasAppearance = Boolean(profile.avatar || (profile.avatarMode === 'photo' && profile.avatarPhotoUrl))

  return <main className="screen detail-page stack">
    <Wordmark />
    <ProfileIntro profile={profile} />
    <button type="button" className="chip avatar-reminder" onClick={() => { setAppearanceNotice(''); setEditAvatar(true) }}>
      {!hasAppearance && <span aria-hidden="true" />}
      {profile.avatarMode === 'photo' && profile.avatarPhotoUrl
        ? 'Змінити фото або аватар'
        : profile.avatar
          ? 'Редагувати аватар'
          : 'Створи свій аватар'}
    </button>
    {appearanceNotice && <AuthBanner tone="success" message={appearanceNotice} />}
    {profile.bio && <p>{profile.bio}</p>}
    {state.completed ? (
      <a className="button button--primary" href="#rules/edit">Редагувати анкету</a>
    ) : (
      <ResumeOnboardingCard step={state.step} serverProfile={account?.profile} />
    )}
    <section className="panel stack">
      <h2>Налаштування</h2>
      {discovery && <DiscoveryNotice discovery={discovery} />}
      <label className="field">Статус пошуку
        <select aria-label="Статус пошуку" disabled={busy} value={profile.status} onChange={(event) => changeVisibility({ status: event.target.value as SearchStatus })}>
          {Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="toggle-field"><input type="checkbox" disabled={busy} checked={profile.hidden} onChange={(event) => changeVisibility({ hidden: event.target.checked })} />Приховати мій профіль із пошуку</label>
      <button type="button" className="chip" onClick={() => setVisibility(true)}>Як мене бачать у пошуку?</button>
      {account ? <div className="stack">
        <h3>Акаунт</h3>
        {account.user.email && <p className="auth-email-pill">{account.user.email}</p>}
        <div className="item-tags">
          <span className={`tag${account.user.emailConfirmed ? ' verified' : ''}`}>
            {account.user.emailConfirmed && <Icon name="check" />}
            {account.user.emailConfirmed ? 'Пошту підтверджено' : 'Пошту ще не підтверджено'}
          </span>
        </div>
        {account.signOutError && <p className="conflict" role="alert">{account.signOutError}</p>}
        <button type="button" className="chip" disabled={account.signingOut} onClick={account.onSignOut}>
          {account.signingOut ? 'Завершуємо сеанс…' : 'Вийти з акаунта'}
        </button>
      </div> : <div className="stack">
        <p className="muted">Підтвердження студентської пошти демонстраційне, листи не надсилаються.</p>
        <button type="button" className="chip" disabled={profile.verified} onClick={onVerify}>{profile.verified ? 'Підтверджено в демо' : 'Підтвердити студентську пошту в демо'}</button>
      </div>}
      {state.blocked.length > 0 && <div className="stack"><h3>Заблоковані профілі</h3>{state.blocked.map((id) => <div className="panel-heading" key={id}>
        <span>{studentById(id)?.name}</span><button type="button" className="chip" onClick={() => onUnblock(id)}>Розблокувати</button>
      </div>)}</div>}
      <button type="button" className="chip danger" onClick={() => setReset(true)}>
        {account ? 'Скинути локальні дані акаунта' : 'Скинути демонстраційні дані'}
      </button>
    </section>
    <ProfileFacts profile={profile} />
    {editAvatar && (
      <AvatarEditor
        avatar={profile.avatar}
        initialMode={profile.avatarMode ?? 'avatar'}
        savedPhotoUrl={profile.avatarPhotoUrl}
        isAccount={Boolean(account)}
        onClose={() => setEditAvatar(false)}
        onSave={async (payload) => {
          await onSaveAppearance(payload)
          setEditAvatar(false)
          if (payload.removePhoto) setAppearanceNotice('Фотографію профілю видалено.')
          else if (payload.mode === 'photo') setAppearanceNotice('Фотографію профілю збережено.')
          else setAppearanceNotice('Аватар збережено.')
        }}
      />
    )}
    {visibility && <Modal title="Видимість профілю" onClose={() => setVisibility(false)}>
      {profile.hidden ? <p>Твій профіль приховано з пошуку.</p> :
        discovery ? <p>{isDiscoverable(profile) ? 'Студенти бачать твоє ім’я, аватар і місто пошуку.' : 'Пошук призупинено. Тебе не видно серед студентів.'}</p> :
        !isDiscoverable(profile) ? <p>Твій профіль доступний у каталозі. Рекомендації показують активних студентів.</p> :
        <><p className="muted">Твій профіль може з’являтися в рекомендаціях інших студентів.</p><ProfileIntro profile={profile} /></>}
    </Modal>}
    {reset && <Modal title={account ? 'Скинути локальні дані акаунта?' : 'Скинути демонстраційні дані?'} onClose={() => setReset(false)}>
      <p>{account
        ? 'Додаткові поля анкети, запити, групи й повідомлення цього акаунта буде видалено з браузера. Серверний профіль збережеться.'
        : 'Анкета, запити, групи й повідомлення, збережені у цьому браузері, будуть видалені.'}</p>
      <div className="dialog-actions">
        <button type="button" className="button button--secondary" onClick={() => setReset(false)}>Скасувати</button>
        <button type="button" className="button button--primary" onClick={onReset}>Скинути</button>
      </div>
    </Modal>}
  </main>
}

export default function ProfilePage({ student, state, back, onKnock, onSave, onBlock, onReport }: {
  student: Student; state: DemoState; back: string; onKnock: () => void; onSave: () => void;
  onBlock: () => void; onReport: (reason: string) => void
}) {
  const [modal, setModal] = useState<'report' | 'block' | null>(null)
  const [reason, setReason] = useState('')
  const saved = state.saved.includes(student.id)
  const matched = state.matches.includes(student.id)
  const pending = state.outgoing.includes(student.id) && !matched
  const fit = getCompatibility(state.profile, student)

  return <main className="screen detail-page stack">
    <BackLink href={back} circle />
    <ProfileIntro profile={student} />
    <p>{student.bio}</p>
    <div className="profile-buttons">
      <button type="button" className="button button--primary" onClick={onKnock} disabled={pending}><Icon name="knock" />
        {matched ? 'До чату' : pending ? 'Стук надіслано' : 'Постукати'}
      </button>
      <button type="button" className="button button--secondary bookmark" aria-pressed={saved} onClick={onSave}>{saved ? 'У збережених' : 'Зберегти'}</button>
    </div>
    <FitDetails fit={fit} />
    <ProfileFacts profile={student} />
    <section className="item-tags">
      <button type="button" className="chip" disabled={Boolean(state.reported[student.id])} onClick={() => setModal('report')}>{Boolean(state.reported[student.id]) ? 'Скарга збережена' : 'Поскаржитися'}</button>
      <button type="button" className="chip danger" onClick={() => setModal('block')}>Заблокувати</button>
    </section>
    {modal && <Modal title={modal === 'report' ? 'Скарга на профіль' : 'Заблокувати профіль?'} onClose={() => setModal(null)}>
      {modal === 'report' ? <><p className="muted">Скарга залишиться в цьому демо.</p><label className="field">Причина
        <select aria-label="Причина" value={reason} onChange={(event) => setReason(event.target.value)}>
          <option value="">Обери причину</option><option>Спам</option><option>Неприйнятний вміст</option><option>Інша причина</option>
        </select>
      </label></> : <p>Профіль стане недоступним для пошуку, нових запитів і особистих повідомлень.</p>}
      <div className="dialog-actions">
        <button type="button" className="button button--secondary" onClick={() => setModal(null)}>Скасувати</button>
        <button type="button" className="button button--primary" disabled={modal === 'report' && !reason}
          onClick={() => { if (modal === 'block') onBlock(); else onReport(reason); setModal(null) }}>{modal === 'report' ? 'Зберегти скаргу' : 'Заблокувати'}</button>
      </div>
    </Modal>}
  </main>
}
