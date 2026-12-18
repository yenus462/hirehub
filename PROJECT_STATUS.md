# HireHub project status

Last updated after: Task 42

## Progress

| Stage | Tasks | State |
|---|---|---|
| 1 Foundation | T1 to T6 | Done |
| 2 Auth and frontend base | T7 to T12 | Done |
| 3 Companies and jobs | T13 to T21 | Done |
| 4 Seekers and applications | T22 to T27 | Done |
| 5 Recruiter pipeline | T28 to T33 | Done |
| 6 Admin and recommendations | T34 to T39 (admin API, recommendations API, admin pages, dark mode, home page, toasts, skeletons) | Done |
| 7 Quality | T40 check runner and Postman, T41 security review and search indexes, T42 accessibility pass | Done (accessibility fixes continue when the auditor report arrives) |
| 8 Docker | T43 backend image, T44 frontend image with Nginx, T45 Docker Compose | Next |

## Remaining roadmap (the original 50 tasks, unchanged)

- Stage 9, delivery: T46 Docker verification and docs; T47 production configuration; T48 deployment (Neon, Render, Vercel); T49 README and screenshots; T50 presentation, LinkedIn and Upwork text.

## Architectural decisions

- Backend layers: routes, validation (Zod), controllers, services, Prisma. One error shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless HS256 JWT. The database decides who a user is on every request. A password change raises
  `User.tokenVersion`, which ends every older token (tokens carry it as `tv`; a missing `tv` counts as 0). Suspension answers
  403 before the version is compared.
- Files live on Cloudinary. Uploads stay in memory and the real type is read from the first bytes. Cloudinary rejects a
  request when the computer clock is more than 1 hour off (`npm run check:clock`). CV and photo addresses are public to anyone
  with the link (random 96-bit names). Signed links are a possible later upgrade.
- Owners are part of every query, so someone else's record is "not found". Correctness lives in the database: unique rules,
  row locks and guarded updates.
- Hiring pipeline in `utils/pipeline.js`. Notifications belong to their owner and are polled about once a minute.
- Admin: one guard for `/api/admin`. Removing a job needs a reason and notifies the recruiters. Recommendations are explainable
  (skills 55, type 15, place 15 or remote 10, salary 10, fresh 5, minimum 15).
- Search: PostgreSQL `pg_trgm` GIN indexes on Job title, description and location, Company name, Skill name, User name and email.
- Frontend: sidebar `DashboardLayout` for all three roles. Dark mode is a `dark` class on `<html>` plus a reversed slate scale in
  `styles/theme.css`. The address bar holds list state. Toasts, skeleton loaders, an error boundary and an offline banner exist.
  A route announcer tells screen readers the page title. `axe-core` (dev only) audits pages in development.
- Check scripts create their own data and clean up. They never depend on data edited while using the app.
- `npm run check:all` runs every check. `npm run docs:postman` writes `docs/postman/HireHub.postman_collection.json`.
- `docs/SECURITY.md` is the written security review. `npm run db:demo` adds sample data in development only.

## Database

PostgreSQL `hirehub`, 14 tables. Migrations: `init`, then `security_and_search` (token version and the trigram indexes, with
`CREATE EXTENSION pg_trgm`). Seed: 3 users, 11 categories, 30 skills, 1 company, 5 jobs.

## Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | the ADMIN_PASSWORD in backend/.env |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Seeker | seeker@example.com | Seeker1234 |
| Demo data (db:demo) | demo.recruiter1..4@example.com, demo.seeker1..6@example.com | Demo1234 |

## Environment variables

Backend: NODE_ENV, PORT, CLIENT_URL, DATABASE_URL, JWT_SECRET (required, 32+ characters), JWT_EXPIRES_IN, ADMIN_PASSWORD,
CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (optional), API_RATE_LIMIT, AUTH_RATE_LIMIT,
UPLOAD_RATE_LIMIT. Frontend: VITE_API_URL.

## API (summary)

- Public: health, categories, skills, jobs (list, details, related), companies (list, by slug).
- Any role: register, login, me (get, patch), change password (returns a new token), notifications.
- Seeker: profile, education, experience, skills, photo, CV, applications, saved jobs, recommendations.
- Recruiter: profile, company, logo, jobs, applicants, status moves, private note, analytics.
- Admin: users, companies, jobs (remove with reason, restore), categories, statistics.
- Development only: `/api/_check/*`.

## Frontend routes

Public: `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:slug`. Guests: `/login`, `/register`. Any role: `/notifications`.
Seeker: `/seeker`, `/seeker/recommendations`, `/seeker/profile`, `/seeker/applications`, `/seeker/applications/:id`, `/seeker/saved`.
Recruiter: `/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`,
`/recruiter/jobs/:id/applicants`, `/recruiter/applications/:id`. Admin: `/admin`, `/admin/users`, `/admin/companies`,
`/admin/jobs`, `/admin/categories`. Development only: `/design`.

## Known limits

- The token lives in localStorage. Rate limits are kept in server memory. Notifications are never deleted automatically.
- No email: no password reset by email and no email verification.
- Suspending a recruiter does not hide their jobs (an administrator removes jobs through moderation).

## Outstanding issues

Accessibility fixes from the auditor report (waiting for the developer's console output).

## Next three tasks

T43 Backend Dockerfile, T44 Frontend Dockerfile with Nginx, T45 Docker Compose with PostgreSQL, volume and health checks.