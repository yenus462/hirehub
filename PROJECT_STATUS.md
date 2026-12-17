# HireHub project status

Last updated after: Task 36

## Progress

| Stage | Tasks | State |
|---|---|---|
| 1 Foundation | T1 to T6 | Done |
| 2 Auth and frontend base | T7 to T12 | Done |
| 3 Companies and jobs | T13 to T21 | Done |
| 4 Seekers and applications | T22 to T27 | Done |
| 5 Recruiter pipeline | T28 to T33 | Done |
| 6 Admin and recommendations | T34 Admin users and companies API, T35 Admin jobs, categories and statistics API, T36 Recommendations API | Done |
| 6 Admin and recommendations | T37 Admin pages, T38 Recommendations UI and design upgrade, T39 States, toasts and motion | Next |

## Remaining roadmap (the original 50 tasks, unchanged)

- Stage 7, quality: T40 automatic API checks and Postman collection; T41 security review; T42 responsive and accessibility pass.
- Stage 8, Docker: T43 backend Dockerfile; T44 frontend Dockerfile with Nginx; T45 Docker Compose with PostgreSQL, volume and health checks.
- Stage 9, delivery: T46 Docker verification and docs; T47 production configuration; T48 deployment; T49 README and screenshots; T50 presentation, LinkedIn and Upwork text.

## Quality and design plan (agreed)

A premium, modern recruitment product with its own HireHub identity. Every frontend task includes its complete visual
implementation, all states, and mobile. After each frontend batch the developer sends screenshots for a visual review.

| Upgrade | Task |
|---|---|
| `Icon` component, `DashboardLayout` with sidebar (drawer on phones), admin pages | T37 |
| Dark mode, seeker and recruiter dashboards on `DashboardLayout`, recommendations UI, richer home page, demo data script | T38 |
| Skeleton loaders, toasts, error boundary, offline banner, motion that respects reduced-motion | T39 |
| Search indexes (`pg_trgm`), signed CV links, token version after a password change | T41 |

## Architectural decisions

- Backend layers: routes, validation (Zod), controllers, services, Prisma. One error shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless JWT (HS256 only). The database decides who a user is on every request. `optionalAuthenticate`
  makes a bad token on a public page mean "visitor".
- Files live on Cloudinary. Uploads stay in memory, and the real type is read from the first bytes. Cloudinary rejects a request
  when the computer's clock is more than 1 hour off (`npm run check:clock` tells you).
- Zod 4 rule: object-level checks run even when a field check failed, so they must test each value before using it.
- Owners are part of every query (my company, my profile, my entries, my notifications), so someone else's record is "not found".
- Correctness lives in the database: unique rules (one application per seeker and job, one saved job), row locks on the seeker
  profile, and guarded updates (`WHERE status = ...`) for the hiring pipeline, withdrawals, job publishing, job removal and logo removal.
- The hiring pipeline is in `utils/pipeline.js`. Every status move is a guarded update plus a notification in one transaction.
- Notifications belong to their owner. The bell polls the count about once a minute (no websockets).
- Admin: one guard protects every `/api/admin` route. Removing a job needs a reason, notifies the poster and every recruiter of the
  company, and the job vanishes from public pages. Restoring brings it back as CLOSED. Categories keep their address when renamed.
- Recommendations (`utils/recommend.js`): skills 55, job type 15, place 15 (or remote 10), salary 10, fresh 5. Minimum 15. A seeker with
  no signals gets the newest jobs, marked as not personal.
- Statistics use UTC days and only real, current data. No view counts, because HireHub does not track views.
- Frontend: the address bar holds list state. Forms use React Hook Form with Zod. Native `<dialog>` is used for confirmations.
- The data check scripts create their own users and clean up. They never count or touch data created while using the app.

## Database

PostgreSQL database `hirehub`, 14 tables, migration `init` (no schema change since). Seed: 3 users, 11 categories, 30 skills,
1 company, 5 jobs.

## Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | the ADMIN_PASSWORD in backend/.env |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Seeker | seeker@example.com | Seeker1234 |

## Environment variables

Backend: NODE_ENV, PORT, CLIENT_URL, DATABASE_URL, JWT_SECRET (required, 32+ characters), JWT_EXPIRES_IN, ADMIN_PASSWORD,
CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (optional), API_RATE_LIMIT, AUTH_RATE_LIMIT, UPLOAD_RATE_LIMIT.
Frontend: VITE_API_URL.

## API endpoints (summary)

- Public: health, categories, skills, `/api/jobs` (list, details, related), `/api/companies` (list, by slug).
- Auth: register, login, `me` (get, patch), change password. Every role: `/api/notifications` (list, unread count, read, read-all, delete).
- Seeker: profile, education, experience, skills, photo, CV, applications (list, details, by job, apply, withdraw), saved jobs,
  `GET /api/recommendations?limit=`.
- Recruiter: profile, company (create, edit, logo), jobs (CRUD, status), applicants of a job, application details, status moves,
  private note, `GET /api/recruiter/analytics?days=`.
- Admin: users (list, details, status), companies (list, details, remove logo), jobs (list, details, remove with reason, restore),
  categories (CRUD), `GET /api/admin/stats?days=`.
- Development only: `/api/_check/*`, not mounted in production.

## Frontend routes

Public: `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:slug`. Guests: `/login`, `/register`. Any role: `/notifications`.
Seeker: `/seeker`, `/seeker/profile`, `/seeker/applications`, `/seeker/applications/:id`, `/seeker/saved`.
Recruiter: `/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`,
`/recruiter/jobs/:id/applicants`, `/recruiter/applications/:id`. Admin: `/admin` (placeholder until T37).

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:clock, and one check per feature: foundation, database (needs no
server), auth, access, account, uploads, company, jobs, jobsearch, savedjobs, seekerprofile, seekerfiles, apply, applications,
applicants, notifications, analytics, adminusers, admincontent, recommendations.

## Known limits

- An old token keeps working after a password change until it expires (7 days). A token version closes this in T41.
- The token lives in localStorage. Cloudinary file addresses are public to anyone with the link (random names). T41 adds signed links.
- Search uses case-insensitive `contains`, which cannot use a normal index. `pg_trgm` indexes are planned (T41).
- Suspending a recruiter does not hide their jobs. An administrator removes jobs through moderation.

## Outstanding issues

None.

## Next three tasks

T37 Admin pages, T38 Recommendations UI and design upgrade, T39 States, toasts and motion.