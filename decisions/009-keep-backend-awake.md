# 009 · An outside scheduler keeps the free backend awake through `GET /health`

**Status:** Accepted

**Context:** The backend runs on Render's free plan, which puts it to sleep after about 15
minutes without requests; the first request after that waits 30–70 seconds. The product pages
are rendered on the server, so the first visitor after a quiet spell looks at a blank screen.
The site's link is now shared outside the project, so that first visitor is the one who matters.
Decision 007 assumed going live would need the paid plan.

A first try pinged the backend's root (`/`) every 10 minutes from cron-job.org. The root has no
handler and answers `404` without touching the database, which kept the backend awake, but
cron-job.org counts every non-2xx answer as a failure and disables a job after too many of them.

**Options:**
- **A. Render's paid plan:** the instance never sleeps.
- **B. A scheduler pings `GET /products`:** an endpoint that exists and answers `200`.
- **C. A scheduler pings a new `GET /health`:** it answers `200` and never touches the database.
- **D. A scheduled GitHub Actions workflow** sends the ping instead of an outside service.

**Decision:** C. cron-job.org sends `GET /health` every 10 minutes. The endpoint answers
`200` with `{"status":"ok"}`, reads nothing and needs no login: when the producer login (ZEY-28)
adds Spring Security, `/health` stays open.

**Why this option:**
- **No cost** while the shop has no real customers and takes no real payments.
- **The database still sleeps.** `/products` would wake Neon every 10 minutes and spend its
  free compute time; if that runs out, the whole site is down, which is worse than a slow first
  visit. `/health` keeps only the backend awake.
- **The scheduler sees a success.** A `200` keeps cron-job.org from disabling the job, as it did
  with the root's `404`.
- **No new dependency.** Spring Boot Actuator offers a health endpoint, but it is a new package
  and its default check reports the database too; one small controller is enough.
- **Timing:** GitHub's scheduled workflows may start late or be skipped when GitHub is busy, so
  D does not promise a ping inside the 15 minutes.

**Evidence:** on 23 December the root answered `404` in 0.2–0.3 s from the live backend, and
cron-job.org reported the job as failing. The Render project holds one service.

**Trade-off accepted:**
- Render's free hours are counted per month for the whole workspace; one service awake all
  month uses almost all of them (about 744 hours). A second free service would run out early.
- Render may still restart a free instance now and then: the first request after a restart
  waits, and the producer's session in memory (decision 008) ends.
- The ping lives in an outside account, not in the repo. If the job stops, nothing in the code
  shows it; cron-job.org e-mails when it disables a job.
- The free plan is meant for hobby projects; keeping it awake leans on that.

**Revisit when:** the shop takes real orders or real payments, the free hours run out, Render's
terms rule out keeping a free instance awake, or a second backend service is needed. Then A.
