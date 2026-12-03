# стук (Stukk) 2.1

Студентська платформа для пошуку сумісних співмешканців, формування груп і спілкування. Інтерфейс українською, на React, TypeScript і Vite. Фірмові кольори, типографіка та ілюстрації дверей спираються на [макет Figma](docs/design/stuk.pdf).

## Запуск

Потрібні Node.js 20.19+ (гілка 20.x) або 22.12+ і npm.

```bash
npm ci
npm run dev
```

Відкрийте адресу, яку покаже Vite (зазвичай `http://localhost:5173`). Команда `npm run build` перевіряє типи й створює збірку в `dist/`. Команда `npm test` запускає перевірки демо, API та SQL/RLS.

## Авторизація в основному Stukk

1. У гілці `feature/auth-integration` виконайте `npm ci`. Скопіюйте `.env.example` у `.env.local`, якщо файлу ще немає. У файлі задайте Project URL і Publishable API Key командного `stukk-dev`, де міграцію профілів уже застосовано. Для стандартних маршрутів залиште обидві змінні `VITE_AUTH_*_PATH` порожніми.
2. Після погодження з командою в **Supabase → Authentication → URL Configuration → Redirect URLs** додайте `http://localhost:5173/auth/callback` і `http://localhost:5173/reset-password`. Збережіть чинний `/auth-test.html` у списку для діагностики. Якщо запускаєте через іншу адресу або порт, зареєструйте обидві точні адреси цього запуску. Використовуйте ті самі домен і профіль браузера для запиту та відкриття листа.
3. Запустіть `npm run dev -- --port 5173 --strictPort` і відкрийте `http://localhost:5173/`. На головній доступні виділені дії входу, реєстрації та гостьового демо. У **Профіль** можна редагувати анкету й вийти з акаунта. Після реєстрації та підтвердження почніть із чернетки, заповніть ім’я, університет та обидва міста. У завершеному профілі через **Зберегти зміни** можна очистити обов’язкове поле й повернути анкету в чернетку.
4. Для перевірки ізоляції на одному профілі браузера увійдіть як А, змініть серверне ім’я та локальну спеціальність, збережіть і оновіть сторінку. Вийдіть, увійдіть як Б та перевірте, що обидва поля мають власні значення Б. Після повернення в А локальне поле має відновитися лише на цьому браузері. Гостьові дані лишаються в окремому локальному сховищі.
5. На сторінці входу натисніть **Забули пароль?**. Запросіть лист, відкрийте посилання, встановіть новий пароль, вийдіть та перевірте вхід із ним. Повторно використане чи прострочене посилання має показати повідомлення без форми нового пароля.

### Netlify та Supabase для перевірки розгортання

- У Deploy Preview перевірте версію Node.js (22.12+), команду `npm run build` і публікацію `dist`. У repository-файлі `public/_redirects` задано два внутрішні переписування на `index.html`. Перевірте пряме відкриття обох URL після збірки, зокрема при оновленні сторінки. На екрані без коду очікується повідомлення про посилання.
- Для контексту Deploy Preview задайте `VITE_SUPABASE_URL` і `VITE_SUPABASE_PUBLISHABLE_KEY` від `stukk-dev`. Для тестового домену додайте його точні HTTPS-адреси `/auth/callback` та `/reset-password` у Supabase. Зміни production-змінних і **Site URL** погодьте окремо. Стандартна пошта Supabase дозволяє обмежену кількість листів скринькам команди; для інших тестових скриньок потрібен власний SMTP.

Для автоматизованого проходження в Chromium виконайте `npx playwright install chromium`, потім `npm run test:e2e`. Ці тести запускають production-збірку з підставними відповідями Supabase. Для локального браузера можна задати `PLAYWRIGHT_CHROMIUM_EXECUTABLE` з абсолютним шляхом до Chromium.

## Тестова авторизація

1. Скопіюйте `.env.example` у `.env.local` і заповніть Project URL та Publishable API Key тестового Supabase. Запустіть `npm ci`, потім `npm run dev`.
2. У Supabase відкрийте **Authentication → Providers → Email** і увімкніть реєстрацію через email та підтвердження адреси.
3. У **Authentication → URL Configuration** встановіть **Site URL** на головну адресу застосунку, наприклад `http://localhost:5173`. До **Redirect URLs** додайте `http://localhost:5173/auth-test.html`. Для розгорнутого застосунку додайте точну HTTPS-адресу, наприклад `https://stukk.example.com/auth-test.html`, і встановіть його головну адресу як **Site URL**. Для запуску через `127.0.0.1` або інший порт додайте окремий точний URL.
4. Відкрийте `/auth-test.html`. Для користувачів А і Б візьміть дві доступні тестові скриньки й два окремі профілі браузера. У кожному профілі зареєструйте свій акаунт і відкрийте посилання з листа в тому самому профілі та на тій самій адресі, з якої робили запит. PKCE зберігає код перевірки в браузері.
5. Перевірте різні email та ID, оновіть сторінки й переконайтеся, що обидва сеанси збереглися. Вийдіть з А й перевірте, що Б і далі має свій сеанс. Для А натисніть **Забули пароль?**, відкрийте лист у профілі А, задайте новий пароль, вийдіть і ввійдіть із новим паролем.

Стандартний поштовий сервіс Supabase призначений для тестування, має низькі ліміти й надсилає пошту лише на адреси учасників команди проєкту. Для інших тестових скриньок налаштуйте власний SMTP у **Authentication → SMTP Settings**. Зі стандартними шаблонами підтвердження й відновлення посилання має використовувати `{{ .ConfirmationURL }}`.

Для чинного тестового проєкту `stukk-dev` міграцію вже застосовано. Стасу для локального запуску достатньо Project URL і Publishable API Key, які слід записати в `.env.local`. Для незалежної перевірки використовуйте [чекліст для Саші](docs/backend-qa-checklist.md).

## Тестові профілі в Supabase

### Застосування міграції після погодження

1. У Supabase відкрийте саме проєкт **stukk-dev**, далі **SQL Editor → New query**.
2. Скопіюйте весь файл [міграції profiles](supabase/migrations/20261203000000_create_profiles.sql) і натисніть **Run** один раз. Якщо з’явиться помилка, перевірте її текст перед повторним запуском. Таблиця, тригери, права й RLS створюються в одній транзакції.
3. У **Table Editor → profiles** перевірте, що для наявних тестових акаунтів з’явилися чернетки. Новий акаунт має отримати чернетку під час реєстрації. Table Editor працює з правами адміністратора, тому доступ клієнтів перевіряється окремо.

### Перевірка на MacBook

1. У Terminal перейдіть у робочу копію з цією зміною на гілці `feature/auth-backend`. Переконайтеся, що `.env.local` вказує на **stukk-dev**. Виконайте `npm ci`, щоб встановити залежності, `npm run build`, щоб перевірити збірку, та `npm test`, щоб запустити тести, включно з локальною перевіркою міграції на PostgreSQL через PGlite.
2. Виконайте `npm run dev -- --port 5173 --strictPort` і відкрийте `http://localhost:5173/auth-test.html` у двох окремих профілях браузера. Увійдіть тестовими акаунтами А і Б. Якщо один із них створено після міграції, перевірите і тригер реєстрації, і заповнення профілю для наявного акаунта.
3. Для А заповніть лише ім’я, поставте прапорець завершення й натисніть **Зберегти профіль**. Форма має повідомити про відсутні поля. Зніміть прапорець і збережіть чернетку. Потім виберіть університет, місто навчання й інше місто для пошуку житла. Поставте прапорець, збережіть і оновіть сторінку. Усі чотири поля й статус мають зберегтися.
4. Для Б збережіть інші тестові дані. Перезавантажте обидві сторінки та перевірте, що кожен бачить свої значення. Вийдіть і знову увійдіть як А, щоб перевірити збереження між сеансами.
5. У завершеній анкеті А очистьте місто пошуку житла й збережіть. База має повернути анкету в чернетку. Якщо знову позначити її завершеною без цього міста, збереження має бути відхилене.

### Перевірка правил доступу через API

Відкрийте **Developer Tools → Console** в A на `/auth-test.html`, запущеному через `npm run dev`. У першому рядку замініть приклад на ID акаунта Б, який показує його тестова сторінка. Код використовує поточний сеанс А й не виводить його токени. Виконуйте перевірку лише на тестових акаунтах.

```js
const idB = 'ID-акаунта-Б';
const { getSupabaseClient } = await import('/src/data/supabase.ts');
const client = getSupabaseClient();
const own = await client.from('profiles').select().single();
if (own.error || !own.data || own.data.id === idB) throw new Error('Увійдіть як А та перевірте ID Б');
const foreignRead = await client.from('profiles').select('id').eq('id', idB);
const foreignWrite = await client.from('profiles').update({ display_name: 'RLS перевірка' }).eq('id', idB).select('id');
const foreignInsert = await client.from('profiles').insert({ id: idB });
const systemFields = await Promise.all(
  ['id', 'created_at', 'updated_at'].map((field) =>
    client.from('profiles').update({ [field]: own.data[field] }).eq('id', own.data.id)
  )
);
const incomplete = await client.from('profiles').update({
  onboarding_completed: true, target_city_id: null,
}).eq('id', own.data.id);
console.table({
  foreignRead: foreignRead.error?.code ?? foreignRead.data?.length,
  foreignWrite: foreignWrite.error?.code ?? foreignWrite.data?.length,
  foreignInsert: foreignInsert.error?.code,
  systemFields: systemFields.map(({ error }) => error?.code).join(', '),
  incomplete: incomplete.error?.code,
});
```

Очікувані результати. Для читання й оновлення чужого рядка — `0`, для створення чужого профілю та змін системних полів — `42501`, для завершення неповної анкети — `23514`. Поверніться в Б й перевірте його дані. Тепер вийдіть з А кнопкою **Вийти** та в тій самій консолі виконайте `(await client.from('profiles').select('id')).error?.code`. Очікується `42501`. Якщо консоль скинула змінні, повторіть два рядки з `import` і створенням `client`.

## API інтеграції для фронтенду

Імпортуйте функції авторизації з `src/data/auth.ts`, профілів — із `src/data/profiles.ts`, а типи — із `src/types/api.ts` і `src/types/profile.ts`. Використовуйте одну спільну конфігурацію Supabase з `.env.local`. SDK зберігає сеанс і оновлює токени. Публічні функції повертають лише дані, потрібні інтерфейсу.

| Функція | Параметри | Дані успішного результату |
| --- | --- | --- |
| `signUp` | `{ email, password }: Credentials` | `SignUpOutcome`: `{ status: 'confirmation_required' }` або `{ status: 'signed_in', user }` |
| `signIn` | `{ email, password }: Credentials` | `CurrentUser` |
| `signOut` | Без параметрів | `null`. Завершує поточний сеанс браузера. |
| `resetPassword` | `{ email: string }` | `null`. Для повідомлення використовуйте «Якщо акаунт існує, надійде лист». |
| `updatePassword` | `{ password: string }` | `null`. Потребує активного сеансу, зокрема після переходу з листа відновлення. |
| `getCurrentUser` | Без параметрів | `CurrentUser \| null`. Перевіряє користувача через Supabase. |
| `getProfile` | Необов’язково `{ signal?: AbortSignal }` | `Profile` поточного акаунта |
| `updateProfile` | `patch: ProfilePatch` | Оновлений `Profile` зі статусом анкети й часом від бази |
| `subscribeToAuthChanges` | `(change: AuthChange) => void` | Функція відписки. Це синхронний виклик, що повертає `ApiResult`. |
| `handleAuthCallback` | Без параметрів, читає поточну адресу в браузері | `AuthCallbackOutcome` зі статусом `no_callback`, `signed_in` або `password_recovery`. Два останні також містять `user`. |

Асинхронні функції повертають `Promise<ApiResult<T>>`. При успіху читайте `result.data` після перевірки `result.ok`. При помилці використовуйте `result.error.code` для логіки інтерфейсу, а `result.error.message` для повідомлення. Наприклад, `email_not_confirmed` підказує перевірити пошту, `unauthenticated` — відкрити вхід, `invalid_callback` — запросити новий лист. `getCurrentUser()` повертає успішний `null`, якщо сеансу немає. `getProfile()` у такому разі повертає `unauthenticated`. `CurrentUser` має поля `id`, `email` і `emailConfirmed`.

`ProfilePatch` приймає лише `display_name`, `university_id`, `study_city_id`, `target_city_id` та `onboarding_completed`. Пропущене поле зберігає попереднє значення, а `null` очищає поле, яке допускає порожнє значення. Порожній PATCH повертає `validation`. При очищенні обов’язкового поля без передачі статусу база повертає анкету в чернетку. Явне `onboarding_completed: true` за неповних даних поверне `validation`. Власника профілю визначає поточний сеанс, а права перевіряє RLS.

### Підключення екранів Стаса

1. На формі реєстрації викликайте `signUp` і для `confirmation_required` покажіть нейтральне «Перевірте пошту». На формі входу використовуйте `signIn`, а для виходу — `signOut`.
2. На старті застосунку завантажте поточного користувача. Підпишіться на події Auth із компонента або провайдера й відпишіться під час його демонтажу. Після зміни акаунта скиньте попередній профіль і викличте `getProfile` для нового. Після `updateProfile` оновіть стан об’єктом, який повернула база.
3. На сторінках повернення з листа викличте `handleAuthCallback()`. Обробник вручну міняє PKCE-код на сеанс, прибирає параметри авторизації з адреси й повертає `invalid_callback` для простроченого або повторно використаного посилання. При `password_recovery` покажіть форму нового пароля й викличте `updatePassword` після її підтвердження. Посилання треба відкривати в тому самому профілі браузера, у якому зроблено запит. На майбутніх сторінках повернення застосуйте `Referrer-Policy: no-referrer`, як на `auth-test.html`, і запускайте обробник до сторонньої аналітики.
4. За порожніх `VITE_AUTH_CONFIRMATION_PATH` і `VITE_AUTH_RECOVERY_PATH` основний сайт використовує `/auth/callback` і `/reset-password`, а діагностична сторінка повертає на `/auth-test.html`. Якщо потрібні інші шляхи, задайте їх явно в межах поточного домену й переконайтеся, що вони підтримані хостингом і додані до списку Supabase. Перезапустіть Vite після зміни `.env.local`.

Приклад для React. Тут початковий користувач завантажується через `getCurrentUser`, а підписка оновлює стан після подій SDK.

```tsx
useEffect(() => {
  let active = true
  let changed = false
  const subscription = subscribeToAuthChanges(({ event, user }) => {
    if (event === 'INITIAL_SESSION') return
    changed = true
    setUser(user)
  })
  if (!subscription.ok) setError(subscription.error.message)

  void getCurrentUser().then((result) => {
    if (!active || changed) return
    if (result.ok) setUser(result.data)
    else setError(result.error.message)
  })

  return () => {
    active = false
    if (subscription.ok) subscription.data()
  }
}, [])

useEffect(() => {
  setProfile(null)
  if (!userId) return
  const controller = new AbortController()
  void getProfile({ signal: controller.signal }).then((result) => {
    if (controller.signal.aborted) return
    if (result.ok) setProfile(result.data)
    else setError(result.error.message)
  })
  return () => controller.abort()
}, [userId]) // userId — user?.id зі стану React, лише для повторного завантаження

async function saveHousingCity(cityId: string | null) {
  const result = await updateProfile({ target_city_id: cityId })
  if (result.ok) setProfile(result.data)
  else setError(result.error.message)
}
```

Приклад обробників форм. `showError` і `showNotice` тут оновлюють стан повідомлень React.

```tsx
async function register(email: string, password: string) {
  const result = await signUp({ email, password })
  if (!result.ok) return showError(result.error.message)
  if (result.data.status === 'confirmation_required') showNotice('Перевірте пошту.')
  else setUser(result.data.user)
}

async function login(email: string, password: string) {
  const result = await signIn({ email, password })
  if (!result.ok) return showError(result.error.message)
  setUser(result.data)
}

async function logout() {
  const result = await signOut()
  if (!result.ok) return showError(result.error.message)
  setUser(null)
}

async function sendRecoveryLink(email: string) {
  const result = await resetPassword({ email })
  if (!result.ok) return showError(result.error.message)
  showNotice('Якщо акаунт існує, надійде лист.')
}

// Викличте під час відкриття сторінки повернення з листа.
async function completeEmailLink() {
  const result = await handleAuthCallback()
  if (!result.ok) return showError(result.error.message)
  if (result.data.status === 'no_callback') return
  setUser(result.data.user)
  setShowPasswordForm(result.data.status === 'password_recovery')
}

async function savePassword(password: string) {
  const result = await updatePassword({ password })
  if (!result.ok) return showError(result.error.message)
  setShowPasswordForm(false)
  showNotice('Пароль оновлено.')
}
```

### Ручний сценарій STUKK-BE-06

1. Запустіть `npm ci` і `npm run dev -- --port 5173 --strictPort`. Відкрийте `/auth-test.html` з тестовим Supabase, де вже застосовано міграцію профілів.
2. Зареєструйте новий тестовий акаунт, відкрийте лист у тому самому браузері й перевірте, що форма показує акаунт та його чернетку. Знову відкрийте те саме посилання. Очікується помилка з пропозицією запросити новий лист.
3. Увійдіть і оновіть сторінку. Змініть одне поле профілю й перевірте, що решта збереглася. Заповніть і завершіть анкету, потім очистьте місто пошуку житла. Після збереження статус має повернутися в чернетку.
4. Вийдіть, перевірте повідомлення для неправильного пароля, потім замовте відновлення. Відкрийте лист у тому самому браузері, встановіть новий пароль, вийдіть і перевірте вхід із ним.

## Як пройти демо

- **Анкета.** Вкажіть ім’я та вік, далі заповніть будь-які із запропонованих характеристик. Повернутися до відповідей можна з вкладки профілю. Кнопка «Спробувати з демопрофілем» одразу відкриває пошук із прикладами діалогів.
- **Двері.** Свайп ліворуч пропускає профіль, праворуч надсилає стук. Дії також доступні кнопками. У каталозі є пошук, фільтр міста й активності. Запити, закладки та докладні профілі доступні тут само. Для швидкої перевірки взаємного стуку відкрийте профіль Соломії або прийміть отриманий запит від Дарини.
- **Групи.** Для створення вкажіть назву, місто, бюджет на людину та максимальну кількість учасників. Опис, райони й правила необов’язкові. Правила можна обрати з плиток або додати власні. Після створення чи симуляції вступу оберіть один із 20 персональних кольорів. Його можна змінити зі сторінки групи. Якщо пропустити вибір, застосунок призначить вільний нейтральний відтінок. Адміністратор може керувати заявками й складом групи.
- **Чати.** Особисті діалоги відкриваються після взаємного стуку, групові після вступу. Швидкі питання доступні в особистих чатах. Повідомлення одного автора об’єднуються в межах календарного дня, якщо між ними не більше п’яти хвилин. У групах ім’я й аватар мають персональний акцент, а колір бульбашок приглушений. Позиція в історії зберігається, поки читаєте старі повідомлення. Натисніть Enter для надсилання або Shift+Enter для нового рядка. Для старих записів без збереженого часу відображається «Дата невідома».
- **Профіль.** Тут редагуються анкета, видимість і статус пошуку. У редакторі аватара можна змінювати обличчя, волосся, одяг, аксесуари та фон. Групові кольори змінюють акцент, зберігаючи риси глобального аватара. Підтвердження пошти, скарги та блокування діють локально. Скидання повертає демо в початковий стан.

## Сумісність

Для двох студентів порівнюються години підйому й сну, побут, гості, куріння та вимоги щодо нього, тварини, бюджет, місце, бажана кількість сусідів, заселення, спілкування та спільні інтереси. Підсумок — середнє відомих оцінок. Бракує відповідей — оцінка позначена як попередня. Відомі розбіжності за принциповими вимогами мають пріоритет, тому в рекомендаціях такі профілі розміщуються після інших. Для груп порівнюються структуровані дані про місто й райони, бюджет та розмір компанії. Текстові правила групи доступні для самостійного порівняння.

## Межі демо

18 профілів, групи, поштове підтвердження, відповіді та заявки вигадані. Історія й дії зберігаються в LocalStorage поточного браузера. Сервера, поштових листів та синхронізації між учасниками немає. Вигадані студентські профілі посилаються на реальні записи ЄДЕБО. Авторизація та паролі не використовуються.

## Локальні довідники

- **ЄДЕБО.** У застосунку доступна вибірка з 17 закладів, звірених із [публічними картками ЄДЕБО](https://registry.edbo.gov.ua/opendata/universities). Код у JSON відповідає адресі картки `https://registry.edbo.gov.ua/university/<код>`. У вибірці є окремий запис Полтавського інституту університету «Україна» зі своїм містом. Повний експорт у середовищі розробки недоступний, тому охоплення закладів і підрозділів часткове.
- **КАТОТТГ.** У локальному довіднику всі 463 міста (категорії M і K) та 108 районів у містах (категорія B) із [версіонованої копії CSV від 16.05.2025](https://github.com/igskak/KATOTTG/blob/fb57623a943ee5e90d2c4c910b48665879103e87/kodifikator-16-05-2025.csv). Категорії описані [Держстатом](https://stat.gov.ua/uk/page-contents/kodyfikator-administratyvno-terytorialnykh-odynyts-ta-terytoriy-terytorialnykh-hromad). [Мінрозвитку](https://mininfra.gov.ua/diialnist/rozvytok-mistsevoho-samovriaduvannia/kodyfikator-administratyvno-terytorialnykh-odynyts-ta-terytorii-terytorialnykh-hromad) публікує новіші редакції, тому окремі назви й межі могли змінитися. Для оновлення з CSV тієї самої структури запусти `python3 scripts/import-katottg.py шлях/до/файлу.csv`.

Пошук у довідниках працює локально. Старі дані профілю й груп збережено. Відомі попередні назви зв’язуються з офіційними записами, решта лишається видимою як раніше збережене значення до оновлення.
