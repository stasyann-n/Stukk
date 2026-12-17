# Інструкція зі збірки макету та прототипу у Figma

> [!IMPORTANT]
> У поточному середовищі **не підключена авторизована інтеграція Figma для редагування файлів**. Тому я не створював файл у Figma напряму, а підготував усі точні параметри, SVG-ресурси та 27 готових скріншотів для швидкого перенесення у ваш проєкт Figma.

---

## 1. Структура сторінок у Figma

Створіть у Figma такі 7 сторінок (у вказаному порядку):

1. `00 — Overview` — назва проєкту **Stukk 3.0 Auth UI/UX**, опис цілей, посилання на гілку `feature/auth-ui-ux` і коротка навігація по сторінках.
2. `01 — Design System` — Color Variables, Text Styles та Spacing/Radius токени.
3. `02 — User Flow` — візуальні стрілки між мініатюрами екранів за схемою з [user-flow.md](user-flow.md).
4. `03 — Authentication Mobile` — 10 фреймів розміром **390 × 844 px** (з відступом 64 px між фреймами).
5. `04 — Authentication Desktop` — 10 фреймів розміром **1440 × 900 px** (зовнішній фон `#0E0B14`, центральна колонка `760 px` з фоном `#17141F`, всередині форма/картка `460 px`).
6. `05 — Components & States` — мастер-компоненти з варіантами та всі стани помилок/завантаження.
7. `06 — Interactive Prototype` — копія або інстанси мобільних і десктопних екранів із налаштованими зв’язками Prototype.

---

## 2. Налаштування Variables & Styles (`01 — Design System`)

### Color Variables
* `bg/primary`: `#17141F`
* `bg/outer-desktop`: `#0E0B14`
* `bg/surface`: `#242031`
* `border/default`: `#39334F`
* `border/filled`: `#554C74`
* `text/primary`: `#F6F3FE`
* `text/muted`: `#B8AFCC`
* `accent/lime`: `#D6FF3F`
* `accent/ink`: `#17141F`
* `accent/lavender`: `#B8A8FF`
* `accent/coral`: `#FE5A35`
* `status/error`: `#FFB19A`

### Text Styles
* `Display / Hero`: **Unbounded** Black (`900`), `48 px` (desktop) / `34 px` (mobile), line-height `108%`, letter-spacing `-4%`.
* `Display / Page Title`: **Unbounded** Black (`900`), `34 px` (desktop) / `26 px` (mobile), line-height `108%`, letter-spacing `-5.5%`.
* `Display / Wordmark`: **Unbounded** Black (`900`), `20 px`, line-height `100%`, letter-spacing `-5.5%`.
* `Body / Default`: **Manrope** SemiBold (`600`), `16 px`, line-height `145%`.
* `Body / Muted`: **Manrope** Medium/SemiBold (`600`), `14 px`, line-height `145%`.
* `Label / Field`: **Manrope** ExtraBold (`800`), `14 px`.
* `Caption / Hint & Error`: **Manrope** SemiBold/Bold (`600–700`), `13 px`, line-height `140%`.
* `Button / Primary & Secondary`: **Manrope** ExtraBold (`800`), `16 px`.

---

## 3. Майстер-компоненти та Auto Layout (`05 — Components & States`)

### `Button`
* **Auto Layout**: Horizontal, Center/Center, `gap: 10px`, `padding: 10px 14px`, `min-height: 60px` (`48px` для `Plain`), `corner-radius: 100px`.
* **Variants**:
  * `Hierarchy`: `Primary` (`#D6FF3F`, текст `#17141F`) | `Secondary` (`#242031`, stroke `1px #39334F`, текст `#F6F3FE`) | `Plain` (прозорий фон, `14px`)
  * `State`: `Default` | `Hover` (`#B8A8FF` stroke для Secondary; 94% brightness для Primary) | `Pressed` (`scale 0.98`) | `Disabled` (`#242031`, текст `#B8AFCC`) | `Loading` (іконка-спінер 18px + текст)

### `TextField / PasswordField`
* **Auto Layout**: Vertical, `gap: 6px`, `Fill container`.
* Input box: `height: 48px`, `padding: 10px 12px` (`50px` справа для пароля), `corner-radius: 12px`, `fill: #17141F` (усередині картки), `stroke: 1px`.
* **Variants (`State`)**:
  * `Default`: stroke `#39334F`
  * `Hover`: stroke `#B8A8FF`
  * `Focus`: stroke `#B8A8FF` + outer ring `2px #B8A8FF` (offset `2px`)
  * `Filled`: stroke `#554C74`
  * `Error`: stroke `#FFB19A` + текст помилки `#FFB19A` знизу
  * `Success`: stroke `#D6FF3F` + рядок `✓ Паролі збігаються`
  * `Disabled`: opacity `56%`
* **Property `HasPasswordToggle`**: кнопка `40 × 40px` праворуч з іконкою `eye` / `eye-off`.

### `AuthBanner` та `AuthStatusCard`
* `AuthBanner`: Horizontal Auto Layout, `padding: 12px 14px`, `corner-radius: 16px`, `gap: 10px`. Варіанти: `Error`, `Success`, `Info`, `Loading`.
* `AuthStatusCard`: Vertical Auto Layout, Center, `padding: 20px`, `corner-radius: 20px`, `fill: #242031`, `stroke: 1px #39334F`, `gap: 12px`.

### Готові SVG-асети для імпорту
Перетягніть файли з [docs/auth-ui-ux/assets/](assets/) безпосередньо на полотно Figma:
* `door-mark.svg` — логотип-двері
* `entry-doors.svg` — три фірмові двері для Screen 01
* `icons-auth.svg` — набір іконок (`eye`, `eyeOff`, `mail`, `alert`, `check`, `refresh`)

---

## 4. Налаштування зв’язків прототипу (`06 — Interactive Prototype`)

| Початковий екран | Тригер (елемент) | Дія / Перехід | Цільовий екран |
| --- | --- | --- | --- |
| `01 Welcome` | Кнопка `Створити акаунт` | `On click -> Navigate to` (Smart Animate) | `02 Registration` |
| `01 Welcome` | Кнопка `Увійти` | `On click -> Navigate to` | `03 Login` |
| `02 Registration` | Кнопка `Увійти` (таб/лінк) | `On click -> Navigate to` | `03 Login` |
| `02 Registration` | Кнопка `Створити акаунт` (валідно) | `On click -> Navigate to` | `04 Email Verification Pending` |
| `02 Registration` | Іконка ока біля пароля | `On click -> Swap state` | Variant `PasswordVisible=true` |
| `03 Login` | Лінк `Забули пароль?` | `On click -> Navigate to` | `06 Password Recovery` |
| `03 Login` | Кнопка `Увійти` (існуючий) | `On click -> Navigate to` | `App / Profile` або `10 Resume Onboarding` |
| `04 Email Verification` | Кнопка `Надіслати лист повторно` | `On click -> After delay (600ms)` | `Resend Loading -> Resend Success` |
| `04 Email Verification` | Кнопка `Змінити email` | `On click -> Navigate to` | `02 Registration` |
| `04 Email Verification` | Симуляція кліку по листу | `On click -> Navigate to` | `05 Email Verified` |
| `05 Email Verified` | Кнопка `Перейти до анкети` | `On click -> Navigate to` | `Questionnaire Step 1` |
| `06 Password Recovery` | Кнопка `Надіслати лист` | `On click -> Navigate to` | `07 Recovery Email Sent` |
| `07 Recovery Email Sent` | Симуляція кліку по листу | `On click -> Navigate to` | `08 New Password` |
| `08 New Password` | Кнопка `Зберегти пароль` | `On click -> Navigate to` | `09 Password Changed` |
| `09 Password Changed` | Кнопка `До профілю` | `On click -> Navigate to` | `App / Profile` |
| `10 Resume Onboarding` | Кнопка `Продовжити анкету` | `On click -> Navigate to` | `Questionnaire Step 3` |
