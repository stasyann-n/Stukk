import type { DiscoveryControls } from '../useDiscovery'

export default function DiscoveryNotice({ discovery }: { discovery: DiscoveryControls }) {
  return <>
    <p className="muted">Під час активного пошуку інші студенти бачать твоє ім’я, аватар і місто пошуку.
      Якщо зупиниш пошук, відкриті запити буде скасовано. У чатах ім’я й аватар залишаться.</p>
    {discovery.error && <div className="stack">
      <p role="alert" className="conflict">{discovery.error}</p>
      <button type="button" className="chip" disabled={discovery.saving} onClick={discovery.retry}>Оновити налаштування</button>
    </div>}
    {!discovery.ready && !discovery.error && <p role="status">Перевіряємо видимість профілю…</p>}
    {discovery.saving && <p role="status">Зберігаємо зміни…</p>}
  </>
}
