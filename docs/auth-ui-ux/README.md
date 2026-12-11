# Stukk 3.0 — UI/UX Handoff авторизації

Ця папка містить повну дизайн-документацію, специфікацію екранів, скріншоти, інструкцію для перенесення у Figma та чекліст юзабіліті-тестування для потоку авторизації **Stukk 3.0** (`feature/auth-ui-ux`).

> [!NOTE]
> Оригінальна документація проєкту (`README.md`, `docs/backend-qa-checklist.md`, `docs/design/stuk.pdf`) не змінювалася.

---

## 1. Дизайн-система (токени з `src/styles/global.css`)

### Кольори

| Токен CSS | HEX | Призначення |
| --- | --- | --- |
| `--bg` | `#17141F` | Основний фон застосунку та полів усередині карток |
| `--door-shadow` | `#0E0B14` | Зовнішній фон на десктопі (`>= 800px`) і фон модалок |
| `--surface` | `#242031` | Фон карток (`.panel`), вторинних кнопок і перемикачів |
| `--line` | `#39334F` | Рамки карток, інпутів і розділювачів |
| `--text` | `#F6F3FE` | Основний текст і заголовки |
| `--muted` | `#B8AFCC` | Другорядний текст, підписи й підказки |
| `--lime` | `#D6FF3F` | Головний акцент (primary CTA, активні чіпси, успішна валідація) |
| `--ink` | `#17141F` | Контрастний текст поверх лаймових елементів |
| `--lavender` | `#B8A8FF` | Фокус-обведення (`:focus-visible`), hover-рамки, інформаційні акценти |
| `--coral` | `#FE5A35` | Брендовий акцент ілюстрацій та сповіщень |
| `.conflict` / `--error` | `#FFB19A` | Повідомлення про помилки та рамки невалідних полів |

### Типографіка

* **Заголовки та логотип (`--display`)**: `Unbounded Variable`, `font-weight: 900`, `line-height: 1.08`, `letter-spacing: -0.055em`.
  * `HomePage h1`: `clamp(34px, 12.3vw, 48px)`
  * Auth `h1`: `clamp(26px, 7.2vw, 34px)`
  * `Wordmark`: `20px / 1` (`900`)
* **Основний текст, кнопки та форми**: `Manrope Variable`.
  * Кнопки `.button`: `16px`, `font-weight: 800`
  * Поля вводу `.field input`: `16px`, `font-weight: 600` (запобігає автозуму на iOS Safari)
  * Лейбли полів: `14px`, `font-weight: 800`
  * Підказки й помилки полів: `13px`, `font-weight: 600–700`

### Розміри та відступи

* Контейнер застосунку `.app`: `min(100%, 760px)` по центру сторінки.
* Auth-контейнер `.auth-shell`: `min(100%, 460px)` по центру `.app`.
* Бічний відступ `--gutter`: `clamp(16px, 6.15vw, 24px)`.
* Головні кнопки (`.button`): `min-height: 60px`, `border-radius: 100px`, `padding: 10px 14px`.
* Вторинна текстова кнопка (`.button--plain`): `min-height: 48px`, `font-size: 14px`.
* Чіпси (`.chip`): `min-height: 44px`, `border-radius: 100px`, `padding: 8px 14px`.
* Картка форми (`.panel`): `padding: 16px` (`20px` у `.auth-status-card`), `border-radius: 20px`, `gap: 14px`.
* Поля вводу: `min-height: 48px`, `border-radius: 12px`, `padding: 10px 12px` (`padding-inline-end: 50px` для поля з кнопкою показу пароля `40×40px`).

---

## 2. Каталог екранів (Screens 01–10)

| № | Назва | Файл / Маршрут | Основна функція | Скріншоти |
| --- | --- | --- | --- | --- |
| 01 | Вітальний екран | `HomePage.tsx` (`#home`) | Ієрархія: **Створити акаунт** → **Увійти** → **Спробувати з демопрофілем** + перевірка сеансу | [Mobile](screenshots/mobile/01-welcome.png) · [Desktop](screenshots/desktop/01-welcome.png) |
| 02 | Реєстрація | `AuthPage.tsx` (`#auth/sign-up`) | Email, Пароль, Повтори пароль, показ/приховування, вимога ≥6 символів, пояснення підтвердження | [Mobile](screenshots/mobile/02-registration.png) · [Desktop](screenshots/desktop/02-registration.png) |
| 03 | Вхід | `AuthPage.tsx` (`#auth/sign-in`) | Email, Пароль, показ/приховування, «Забули пароль?», перемикач на реєстрацію | [Mobile](screenshots/mobile/03-login.png) · [Desktop](screenshots/desktop/03-login.png) |
| 04 | Очікування пошти | `AuthPage.tsx` (після `signUp`) | Заголовок «Підтвердь свою пошту», email, поради про «Спам», «Змінити email» (+ прев’ю станів повторного надсилання) | [Mobile](screenshots/mobile/04-verification-pending.png) · [Desktop](screenshots/desktop/04-verification-pending.png) |
| 05 | Пошту підтверджено | `AuthPage.tsx` (`/auth/callback`) | Успішна активація «Пошту підтверджено!», перехід до анкети або профілю | [Mobile](screenshots/mobile/05-email-verified.png) · [Desktop](screenshots/desktop/05-email-verified.png) |
| 06 | Відновлення пароля | `AuthPage.tsx` (`#auth/recover`) | Запит листа на email («Надіслати лист»), повернення до входу | [Mobile](screenshots/mobile/06-password-recovery.png) · [Desktop](screenshots/desktop/06-password-recovery.png) |
| 07 | Лист відновлення надіслано | `AuthPage.tsx` (після `resetPassword`) | Нейтральне повідомлення без розкриття існування акаунта + «Надіслати ще раз» | [Mobile](screenshots/mobile/07-recovery-sent.png) · [Desktop](screenshots/desktop/07-recovery-sent.png) |
| 08 | Новий пароль | `AuthPage.tsx` (`/reset-password`) | «Новий пароль» + «Повтори пароль», показ/приховування, валідація, «Зберегти пароль» | [Mobile](screenshots/mobile/08-new-password.png) · [Desktop](screenshots/desktop/08-new-password.png) |
| 09 | Пароль змінено | `AuthPage.tsx` (після `updatePassword`) | «Пароль успішно змінено» + перехід до профілю (з урахуванням активного PKCE-сеансу) | [Mobile](screenshots/mobile/09-password-changed.png) · [Desktop](screenshots/desktop/09-password-changed.png) |
| 10 | Продовження анкети | `AuthControls.tsx`, `HomePage.tsx`, `ProfilePage.tsx` | Відновлення кроку 6-крокової анкети + чекліст 4 обов’язкових полів профілю | [Mobile](screenshots/mobile/10-resume-onboarding.png) · [Desktop](screenshots/desktop/10-resume-onboarding.png) |

---

## 3. Компоненти, стани й повідомлення про помилки

Усі стани доступні інтерактивно в ізольованій dev-вітрині `/#dev-auth-preview/states` (працює лише в `npm run dev` і повністю вирізається з production-збірки):

* **Стани полів**: `Default`, `Focus` (`--lavender`), `Filled` (`#554C74`), `Hover`, `Error` (`#FFB19A` + `aria-invalid`), `Disabled`, `Success` (`--lime`).
* **Стани кнопок**: `Primary Default`, `Hover`, `Pressed`, `Disabled`, `Loading` (зі спінером), `Secondary`, `Plain`.
* **Українські повідомлення про помилки та стани**:
  * Невалідний email → `Перевір формат пошти, наприклад student@univ.ua.`
  * Вже зареєстрований email (демонстрація лише в ізольованому UI-прев’ю) → `Схоже, акаунт із цією поштою вже існує. Спробуй увійти або відновити пароль.`
  * Закороткий пароль → `Пароль має містити щонайменше 6 символів.`
  * Паролі не збігаються → `Паролі не збігаються.`
  * Невірний логін/пароль → `Перевірте email і пароль.` + швидке посилання `Відновити пароль`
  * Пошту не підтверджено → `Спочатку підтвердь email за посиланням із листа.`
  * Немає інтернету → `Supabase тимчасово недоступний. Перевір з’єднання й повтори.`
  * Прострочене/недійсне посилання → `Посилання недійсне, прострочене або вже використане...` (без форми пароля)
  * Rate limiting → `Забагато спроб. Зачекайте й повторіть.`
  * Загальна помилка → `Не вдалося виконати дію. Повторіть спробу.`
  * Перевірка сеансу → `Перевіряємо сеанс…` / `Завантажуємо профіль…`

Скріншоти станів:
* [Компоненти й стани (Desktop)](screenshots/states/components-and-states-desktop.png)
* [Компоненти й стани (Mobile)](screenshots/states/components-and-states-mobile.png)
* [Inline-валідація реєстрації](screenshots/states/screen-02-validation-errors-mobile.png)
* [Resend Loading (UI-прев’ю)](screenshots/states/screen-04-resend-loading-mobile.png)
* [Resend Success (UI-прев’ю)](screenshots/states/screen-04-resend-success-mobile.png)
* [Прострочене посилання підтвердження (Mobile)](screenshots/states/auth-callback-expired-mobile.png)
* [Прострочене посилання відновлення (Desktop)](screenshots/states/reset-password-expired-desktop.png)

---

## 4. Результати автоматичної перевірки (локально, без production)

* `npx --no-install tsc --noEmit` — **пройдено** (0 помилок TypeScript).
* `npm test` — **22/22 тестів пройдено** (сховище, чати, груповий пошук, API-обгортка Supabase з mock-відповідями, PostgreSQL/PGlite RLS-міграція, сумісність).
* `npm run test:e2e` (Playwright + локальний Chrome проти production-збірки з підставним сервером `https://stukk-e2e.invalid`) — **8/8 тестів пройдено**:
  * Реєстрація з підтвердженням пароля, PKCE `/auth/callback`, вхід, відновлення `/reset-password`, повторне використання/прострочене посилання.
  * Ізоляція двох акаунтів А та Б і гостьового демо в `localStorage`.
  * Проходження 6-крокової анкети та повернення в чернетку при очищенні міста житла.
  * Демо-навігація, групи та локальний чат.
  * Валідація форми, показ/приховування пароля, зміна email на Екрані 04, повторне надсилання листа відновлення, відновлення кроку анкети після перезавантаження.
  * Відсутність горизонтального скролу на ширинах `320, 375, 390, 480, 768, 1024, 1440 px` і недоступність `#dev-auth-preview` у production-збірці.

---

## 5. Обмеження та залежності від бекенду

1. **Повторне надсилання листа підтвердження реєстрації (Екран 04)**: модуль `src/data/auth.ts` наразі не експортує метод повторної відправки `supabase.auth.resend({ type: 'signup', email })`. У реальному `AuthPage.tsx` кнопка зміни пошти працює повноцінно, а візуальні стани «Надіслати лист повторно» (Loading / Success) продемонстровано в ізольованій dev-вітрині `#dev-auth-preview/screen-04`.
2. **Крос-девайсне відновлення кроку анкети (Екран 10)**: у базі даних Supabase (`profiles`) зберігаються 4 обов’язкові поля (`display_name`, `university_id`, `study_city_id`, `target_city_id`) і `onboarding_completed`. Поточний крок анкети (`0..5`) та відповіді на побутові запитання зберігаються локально в браузері (`stuk:account:v1:<userId>`). Для відновлення точного кроку між різними пристроями знадобиться розширення схеми `profiles` на бекенді.
3. **Сеанс після зміни пароля (Екран 09)**: PKCE-посилання відновлення Supabase автоматично створює активну сесію користувача перед `updatePassword`. Тому після збереження нового пароля користувач уже увійшов в акаунт (немає потреби логінитися повторно, якщо він сам не натисне «Вийти з акаунта»).
4. **Пряме редагування Figma та живий огляд Chrome DevTools**: MCP-інструмент для редагування Figma не підключений у середовищі, тому для Figma підготовлено покроковий гайд [figma-handoff-guide.md](figma-handoff-guide.md), SVG-асети та скріншоти. Живий сайт `https://stukk.netlify.app/` не вдалося відкрити через `chrome_devtools` через відсутність активного `DevToolsActivePort` у Chrome, однак локальна перевірка в Chrome виконана через Playwright.
