# 008 · The producer's login is a server session kept in the backend's memory

**Status:** Accepted

**Context:** F4 puts the orders behind a login (ZEY-28). There is one producer account. The
browser never talks to the backend: the Next.js server receives the login form (Server Action),
calls the backend, and keeps what it gets in an HttpOnly cookie on the site's domain. On every
later request it reads that cookie and passes it on to the backend. The backend must decide
whether such a request comes from someone who logged in, without the password being sent again.
Until go-live the backend runs on Render's free plan, which stops it after about 15 minutes
without requests; after go-live it runs on a server that does not sleep (ZEY-38), but it still
restarts on every deploy, that is, every merge to `main`.

**Options:**
- **A. Server session in memory:** on login the backend makes a random session id and keeps
  "this id belongs to the producer" in its memory (Spring Security, `HttpSession`). The cookie
  carries only the id.
- **A′. Server session in the database:** as A, but the session is stored in PostgreSQL
  (Spring Session JDBC).
- **B. Signed token (JWT):** the backend signs "user: producer, valid until …" with a secret key
  and puts it in the cookie; it keeps nothing and checks the signature on every request.

**Criteria:** does the login survive a restart or sleep; does logging out (ZEY-31) really end
the session; how expiry works; how many new dependencies and secrets; how CSRF is prevented.

| | A | A′ | B |
|---|---|---|---|
| Restart or sleep | logged out | stays | stays |
| Logging out | the server deletes the session | same | the cookie is deleted; a copied token works until it expires |
| Expiry | session timeout | same | `exp` inside the token |
| New dependencies | `spring-boot-starter-security` | + `spring-session-jdbc` | + a JWT library, + a signing key |

CSRF is the same for all three: the backend's cookie never reaches a browser, so a forged form
on another site cannot send it to the backend. On the site, the Next.js Server Action checks the
request's origin and the cookie is SameSite=Lax.

**Decision:** A. A server session in the backend's memory. It ends after 8 hours without
requests (`server.servlet.session.timeout=8h`): the producer checks the orders a few times a
day, and Spring's default of 30 minutes would ask for the password at almost every visit. The
device is the family's own, not a shared one, so a working day is short enough.

**Why this option:**
- **The fewest parts:** one dependency, no secret key, no table.
- **Logging out is real:** the server forgets the session, so the id is useless from then on.
- **Losing the session costs little.** One producer logs in again: on the free plan after the
  backend sleeps, after go-live only after a deploy.
- **The way out is cheap.** Moving to A′ changes only the backend's configuration; the contract
  and the frontend stay the same.

**Evidence:** the frontend already calls the backend only from the Next.js server, through
`BACKEND_URL`, which never reaches the browser (`frontend/CLAUDE.md`). Payment already works the
same way: the secret key stays on the server (ZEY-41).

**Trade-off accepted:**
- Until go-live, the producer logs in again after every pause of about 15 minutes.
- After go-live, every deploy logs the producer out.
- The sessions live in one process, so the backend cannot run on two machines at once without
  a change.

**Revisit when:** the backend runs on more than one machine (more traffic, or a second machine
to stay up when one fails); or logging in again after deploys becomes a nuisance. Then A′.
If the producer starts using a shared device, the timeout gets shorter.
