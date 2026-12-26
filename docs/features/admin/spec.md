# Producer screen

The producer tickets (F4, ZEY-28 onwards) share this spec; each adds a section. The producer
logs in at `/yonetim/giris` and sees the orders under `/yonetim`. These pages have their own
header and none of the shop's. The browser never calls the backend: the Next.js server holds the
session and passes it on (`decisions/008-admin-session.md`).

# ZEY-28: The producer logs in with a username and password

Issue: #53 · Jira: ZEY-28 · Sketches: `docs/features/design/sketches/07-producer-login.png`,
`08-order-list.png` (the header only) · Contract: `POST /admin/login`, `GET /admin/me` in
`contracts/openapi.yaml` · Decision: `decisions/008-admin-session.md`

The producer types a username and a password and lands on `/yonetim/siparisler`, which for now
shows only the heading "Siparişler" and the producer's username. The backend checks the password
against one account read from its environment and keeps the session in memory for 8 hours
without requests.

## Interface

### Backend

**The account.** `application.yaml` reads it from the environment, never from git:

```yaml
admin:
  username: ${ADMIN_USERNAME}
  password-hash: ${ADMIN_PASSWORD_HASH}
```

No default: if either is missing, the backend does not start, so a forgotten variable shows at
deploy, not at the first login. Locally both are in `backend/.env`; live they are Render
environment variables. The test profile has its own test account in `application-test.yaml`;
that hash belongs to a password used only by the tests, never to the real account.

**Producing the hash** (goes into the backend README). `htpasswd` comes with macOS; `-n` prints
instead of writing a file, `-B` is BCrypt, `-C 12` its cost; it asks for the password, so the
password does not end up in the shell history. Cost 12 is four times Spring's default of 10: a login
takes about a quarter of a second, close to a second on the free plan's small processor, which a
few logins a day do not feel, while every guess against a stolen hash costs four times as much.
The cost is written inside the hash, so changing it later means only a new hash, no code change:

```bash
htpasswd -nBC 12 "" | tr -d ':\n'
```

**New dependency:** `spring-boot-starter-security`. The tests need nothing more: they log in
through `POST /admin/login` and send the session they get back, as the Next.js server does.

**`config/SecurityConfig`** (a new `config` package; `LayerRulesTest` gets a `Config` layer that
no other layer may use):

- `POST /admin/login` is open; every other `/admin/**` path needs a session; every other path
  (`/products`, `/orders`, `/payments`, `/health`) stays open, as before.
- **The account:** one user from `admin.username` and `admin.password-hash`, checked with a
  `BCryptPasswordEncoder`.
- **CSRF protection is off** in the backend: its session cookie never reaches a browser, so a form
  on another site cannot send it (decision 008). Spring's login form and HTTP Basic are off too.
- **No session → 401 ProblemDetail**, the contract's `Unauthorized`, written by the security
  filter before any controller runs. Spring's default would be an empty 401 or a redirect to a
  login page.
- **Session timeout:** `server.servlet.session.timeout: 8h` in `application.yaml`.
- **A new session id at every login:** Spring Security's default (session fixation protection),
  kept as it is.

**`controller/AdminController`:**

- `POST /admin/login`, body `dto/LoginRequest` (`username`, `password`, both `@NotBlank`). It
  hands both to Spring's `AuthenticationManager`. Right: it saves the logged-in user in the session
  and answers 204 with the `JSESSIONID` cookie. Wrong: `BadCredentialsException`.
- `GET /admin/me` answers `dto/AdminResponse` (`username`), the name of the session's user.

**`ProblemDetailHandler`:** a `BadCredentialsException` becomes a 401 with no `detail`, and is
**not logged**: a wrong password is an expected answer, and a log line about it could carry what
was typed. A blank field is the usual 400 naming the field.

### Frontend

**Route.** `app/yonetim/`: a plain folder, not a route group, because `yonetim` is meant to be in
the address. Its `layout.tsx` sets the design system and the fonts like the shop's, without
`SiteHeader`. The shop pages stay in `app/(magaza)/` and do not change.

```
app/yonetim/layout.tsx              design system and fonts, no shop header
app/yonetim/giris/page.tsx          the login page
app/yonetim/giris/actions.ts        login: the Server Action
app/yonetim/siparisler/page.tsx     the orders page (heading and username for now)
src/components/AdminHeader.tsx      "Zeydem · Yönetim", and the username when given
src/components/LoginForm.tsx        the form, "use client"
```

**`AdminHeader`.** Props: `username?: string`. "Zeydem · Yönetim" on the left; the username on
the right when it is given. The sketch puts "Siparişler" and "Çıkış yap" on the right; those
come with ZEY-32 and ZEY-31. Each page renders the header itself, because only the orders page
knows the username.

**`LoginForm`** (`"use client"`), as in the sketch:

| Label | Input | `name` | `autocomplete` |
|---|---|---|---|
| Kullanıcı adı | text, `required` | `username` | `username` |
| Şifre | `type="password"`, `required` | `password` | `current-password` |

- A heading "Üretici girişi" (`h1`), the two fields, the button "Giriş yap".
- `autocomplete` lets the browser's password manager fill and save the account.
- `required` lets the browser stop an empty field before anything is sent, so the 400 of the
  contract is a guard only.
- The form's `action` is the Server Action, through `useActionState`; while it runs the button is
  disabled.

**`login(previous, formData)`**, the Server Action in `app/yonetim/giris/actions.ts`:

1. `POST ${BACKEND_URL}/admin/login` with `{ username, password }` as JSON, with
   `BACKEND_TIMEOUT_MS`.
2. **204:** it takes the session id from the answer's `Set-Cookie` (`JSESSIONID=<id>`) and sets
   its own cookie with it:

   | Name | Value | HttpOnly | Secure | SameSite | Path | Expiry |
   |---|---|---|---|---|---|---|
   | `zeydem_admin` | the session id | yes | yes | Lax | `/yonetim` | none |

   Then it redirects to `/yonetim/siparisler`.
   - **Why `/yonetim`:** the shop's pages never send the cookie.
   - **Why no expiry:** the browser keeps the cookie until it closes, and the backend ends the
     session itself after 8 hours without requests.
   - **Why Secure works locally:** browsers allow Secure cookies on `http://localhost`.
3. **Any other answer, no answer, or no `JSESSIONID`:** no cookie, no redirect; it returns
   `{ failed: true }` and logs the status only, never the body it sent. The page shows nothing for
   this yet: the message is ZEY-29.

**`/yonetim/siparisler`** (a server page):

- It reads `zeydem_admin` and calls `GET ${BACKEND_URL}/admin/me` with
  `Cookie: JSESSIONID=<id>`, never cached (`cache: "no-store"`), because the answer depends on
  who asks.
- **200:** `AdminHeader` with the username, and the heading "Siparişler" (`h1`).
- **No cookie or 401:** the heading with an empty header, and nothing else; no order is shown
  yet (ZEY-32). ZEY-30 replaces this with a redirect to `/yonetim/giris`.
- **No answer:** the page throws, and Next.js shows its error page.

## The login flow

```mermaid
flowchart TD
    A["A · <b>Browser</b> · LoginForm<br/>the producer types the username and password<br/>and presses 'Giriş yap'"]
    B["B · <b>Next.js server</b> · login<br/>POST /admin/login {username, password}"]
    C{"C · <b>Backend</b><br/>BCrypt check against<br/>ADMIN_PASSWORD_HASH"}
    D["D · <b>Backend</b><br/>keeps 'x7f3… belongs to the producer' in memory<br/>answers 204, Set-Cookie: JSESSIONID=x7f3…"]
    E["E · <b>Next.js server</b> · login<br/>sets zeydem_admin=x7f3…<br/>(HttpOnly, Secure, Lax, Path /yonetim)<br/>redirects to /yonetim/siparisler"]
    F["F · <b>Browser</b><br/>opens /yonetim/siparisler<br/>and sends zeydem_admin"]
    G["G · <b>Next.js server</b> · the orders page<br/>GET /admin/me with Cookie: JSESSIONID=x7f3…"]
    H["H · <b>Backend</b><br/>finds x7f3… in memory<br/>answers 200 {username}"]
    I["I · <b>Browser</b><br/>'Zeydem · Yönetim', the username, 'Siparişler'"]
    X["X · <b>Backend</b> answers 401<br/><b>Next.js server</b> · login returns { failed: true }"]
    Y["Y · <b>Browser</b><br/>the form stays (the message is ZEY-29)"]

    A --> B --> C
    C -- right --> D --> E --> F --> G --> H --> I
    C -- wrong --> X --> Y
```

## Preconditions and postconditions

**Before:** `ADMIN_USERNAME` and `ADMIN_PASSWORD_HASH` are set where the backend runs.

**After a right login:** the browser holds `zeydem_admin`; the backend holds one session for it;
`/yonetim/siparisler` opens on every reload until the session ends (8 hours without requests, or a
backend restart).

**After a wrong login:** no cookie in the browser, no session in the backend.

## Invariants

- The password and the hash never appear in an answer, a log line or a file in git. The test
  account's hash is the only hash in git, and it is not the real account's.
- No JavaScript in the browser can read the session id (HttpOnly).
- The browser never calls the backend: `BACKEND_URL` and `JSESSIONID` stay on the Next.js server.
- The shop pages, `/orders` and `/payments` work without a session, as before.

## Failure modes

- **Wrong username or password:** 401, the same answer for both; the form stays.
- **A blank field:** the browser stops it (`required`); if it is sent anyway, 400 naming the field.
- **The backend does not answer** (down, or asleep if the scheduler of decision 009 stopped):
  after `BACKEND_TIMEOUT_MS`, `{ failed: true }`; the form stays.
- **The session has ended** (8 hours without requests, or a backend restart): `/admin/me`
  answers 401 and the orders page shows only its heading, until ZEY-30.
- **An environment variable is missing:** the backend does not start; Render shows the error in
  the deploy log.

## Checks

One row is one test. The number goes into the test's name, so the spec and the test file can be
read side by side.

**Backend, `AdminControllerTest`** (a real server on a free port, called with Java's `HttpClient`;
the test account; a session is got by logging in through `POST /admin/login`). Not MockMvc:
the session cookie is made by the server (Tomcat), and MockMvc has none, so only a real HTTP
answer shows `Set-Cookie` as the Next.js server will receive it.

| # | Given | When | Then |
|---|---|---|---|
| B1 | right username and password | `POST /admin/login` | 204; a `JSESSIONID` cookie, HttpOnly |
| B2 | the session from B1 | `GET /admin/me` | 200; exactly `{ "username": … }` |
| B3 | wrong password | `POST /admin/login` | 401 ProblemDetail with `title` and `status`, no `detail`; no `JSESSIONID` |
| B4 | unknown username | `POST /admin/login` | the same answer as B3 |
| B5 | empty password | `POST /admin/login` | 400; `errors: [{ field: "password" }]` |
| B6 | wrong password | `POST /admin/login` | the log output does not contain it (`OutputCaptureExtension`) |
| B7 | no session | `GET /admin/me` | 401 ProblemDetail |
| B8 | no session | `GET /products` | 200, as before |
| B9 | no session | `GET /health` | 200; the scheduler of decision 009 keeps working |

Also: the existing order and payment tests pass without a CSRF token, and `LayerRulesTest` fails
if another layer uses `config`.

**Frontend, `app/yonetim/giris/actions.test.ts`** (`fetch` and `next/headers` mocked; `login` runs
with "uretici" and "sifre"):

| # | Given | When | Then |
|---|---|---|---|
| F1 | the backend answers 204 with `Set-Cookie: JSESSIONID=abc; Path=/; HttpOnly` | `login` | it posted `{ username, password }` as JSON to `BACKEND_URL/admin/login` |
| F2 | as F1 | `login` | cookie `zeydem_admin=abc`: httpOnly, secure, sameSite lax, path `/yonetim` |
| F3 | as F1 | `login` | redirect to `/yonetim/siparisler` |
| F4 | the backend answers 401 | `login` | no cookie, no redirect; returns `{ failed: true }` |
| F5 | the request fails (no answer) | `login` | as F4 |

**Frontend, pages:**

| # | Given | When | Then |
|---|---|---|---|
| F6 | – | `/yonetim/giris` renders | "Zeydem · Yönetim", heading "Üretici girişi", fields Kullanıcı adı and Şifre (by label; Şifre of type password), button "Giriş yap" |
| F7 | – | `/yonetim/giris` renders | no shop header (no "Sepet" link) |
| F8 | cookie `zeydem_admin=abc`; `/admin/me` answers `{ "username": "uretici" }` | `/yonetim/siparisler` renders | it called `/admin/me` with `Cookie: JSESSIONID=abc` |
| F9 | as F8 | `/yonetim/siparisler` renders | "uretici" in the header, heading "Siparişler" |

**By hand, live** (ZEY-28's acceptance criteria):

| # | Do | See |
|---|---|---|
| L1 | log in, then reload | still on "Siparişler" |
| L2 | in the developer tools, type `document.cookie` | no `zeydem_admin` |

## Must still work

- Every backend test (products, orders, payments, layers) with security on.
- The shop pages and the checkout, which never send a session.
- `npm test`, `npm run lint` and `npm run build` in `frontend/`; the build lists `/yonetim/giris`
  and `/yonetim/siparisler`.

## Out of scope

The message on a wrong login (ZEY-29); redirecting to the login page without a session (ZEY-30);
logging out (ZEY-31); the order list (ZEY-32); changing the password, a limit on attempts, a
second account; keeping the session across backend restarts (A′ in decision 008).
