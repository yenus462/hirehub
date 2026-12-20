# HireHub project status

Last updated after: Task 48

## Progress

| Stage | Tasks | State |
|---|---|---|
| 1 Foundation | T1 to T6 | Done |
| 2 Auth and frontend base | T7 to T12 | Done |
| 3 Companies and jobs | T13 to T21 | Done |
| 4 Seekers and applications | T22 to T27 | Done |
| 5 Recruiter pipeline | T28 to T33 | Done |
| 6 Admin and recommendations | T34 to T39 | Done |
| 7 Quality | T40 check runner and Postman, T41 security review, T42 accessibility pass | Done (accessibility fixes continue when the auditor report arrives) |
| 8 Docker | T43 backend image, T44 frontend image with Nginx, T45 Docker Compose | Done |
| 9 Delivery | T46 Docker verification and docs, T47 production configuration, T48 deployment | Done |
| 9 Delivery | T49 README and screenshots, T50 presentation, LinkedIn and Upwork text | Next |

## Architectural decisions

- Backend layers: routes, validation (Zod), controllers, services, Prisma. One error shape `{ "error": { "message", "details?" } }`.
- Authentication: stateless HS256 JWT. The database decides who a user is on every request. A password change raises
  `User.tokenVersion`, ending every older token. Suspension answers 403 before the version is compared.
- Files on Cloudinary. Uploads stay in memory, real type read from the first bytes. Cloudinary refuses requests when the
  computer clock is more than 1 hour off (`npm run check:clock`). File addresses are public to anyone with the link.
- Correctness lives in the database: unique rules, row locks, guarded updates. Owners are part of every query.
- Search: PostgreSQL `pg_trgm` GIN indexes. Recommendations are explainable (skills 55, type 15, place 15 or remote 10, salary 10, fresh 5).
- Frontend: sidebar dashboards for all roles, dark mode (class on `<html>` and a reversed slate scale), toasts, skeleton loaders,
  error boundary, offline banner, route announcer, development-only axe-core auditor.
- Check scripts create their own data and clean up. `npm run check:all` runs all of them (22 scripts, over 1,100 assertions).
  `node scripts/checkDocker.js` runs them against the containers. `npm run smoke -- <api> <site>` tests a live deployment.
- Docker: multi-stage images, non-root users, health checks, the backend image is built once and reused by `migrate` and `seed`.
  The compose project has no fixed name, so each folder gets its own volume (a copy in another folder can never reuse this
  database and its password). Only one copy can run at a time (fixed ports).
- Production: the server refuses a missing `CLIENT_URL` or an example `JWT_SECRET`. `prisma/seedProduction.js` creates only the
  admin, categories and skills. Nginx and Vercel send a Content-Security-Policy that allows only own scripts, Cloudinary images
  and the own API (the API address is written into `nginx.conf` at build time from `VITE_API_URL`).
- Deployment: Neon (PostgreSQL), Render (API), Vercel (website), Cloudinary (files). Free tiers sleep, so the first request after a
  quiet period is slow.

## Database

PostgreSQL `hirehub`, 14 tables. Migrations: `init`, `security_and_search`. Local seed: 3 users, 11 categories, 30 skills,
1 company, 5 jobs. Production seed: admin, categories, skills only.

## Demo accounts (local and Docker seed only; production has none)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | the ADMIN_PASSWORD you chose |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Seeker | seeker@example.com | Seeker1234 |

## Environment variables

Backend: NODE_ENV, PORT, CLIENT_URL (required in production), DATABASE_URL, JWT_SECRET (required), JWT_EXPIRES_IN, ADMIN_PASSWORD
(seed only), CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET (optional), API_RATE_LIMIT, AUTH_RATE_LIMIT, UPLOAD_RATE_LIMIT.
Frontend: VITE_API_URL (build time). Docker root `.env`: POSTGRES_PASSWORD, JWT_SECRET, ADMIN_PASSWORD, CLOUDINARY_*, CLIENT_URL, VITE_API_URL.

## Known limits

- Token in localStorage; CV and photo addresses public to anyone with the link; rate limits kept in server memory;
  notifications never deleted automatically; no email (no password reset by email, no email verification).
- Suspending a recruiter does not hide their jobs (an administrator removes jobs through moderation).

## Outstanding issues

Accessibility fixes from the auditor report (waiting for the console output).

## Next

T49 README and screenshots, T50 presentation, LinkedIn and Upwork text.