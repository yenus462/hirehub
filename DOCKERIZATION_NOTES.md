# HireHub Dockerization notes

Everything needed to containerize HireHub later. Real values (passwords, secrets, tokens) are never written here.

Last updated after: Task 36

## A. Services

`backend/` (Express API) and `frontend/` (React and Vite), plus PostgreSQL from an official image. Files live on Cloudinary
(no storage container, no upload volume). Search, recommendations and statistics run inside PostgreSQL and the backend
(no search engine, no cache). Notifications are polled by the browser (no broker, no websockets).

## B. Versions

Run `node scripts/recordVersions.js` and read `docs/VERSIONS.md`. Use those exact versions for the base images. PostgreSQL in the
container should match the major version of the local psql.

## C. Environment variables

Backend (never exposed to the browser):

| Variable | Purpose | Notes for Docker |
|---|---|---|
| NODE_ENV | development or production | production in the image. This also removes `/api/_check` routes, and the demo script refuses to run |
| PORT | API port (default 5000) | publish it |
| CLIENT_URL | the one frontend address allowed by CORS | must equal the public frontend address |
| DATABASE_URL | PostgreSQL connection string | host is the database service name, not 127.0.0.1 |
| JWT_SECRET | 32+ random characters | REQUIRED, secret, supplied at run time |
| JWT_EXPIRES_IN | token lifetime, for example 7d | |
| ADMIN_PASSWORD | used only by the seed script | secret |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | file storage | optional (uploads answer 503 without them). Key and secret are secrets |
| API_RATE_LIMIT, AUTH_RATE_LIMIT, UPLOAD_RATE_LIMIT | optional limits | leave unset in production (300, 10 and 20 per 15 minutes) |

Frontend (public, baked into the build): `VITE_API_URL`, the API address. Pass it as a Docker build argument.

## D. Database

- Name `hirehub`, PostgreSQL with Prisma 6. Schema in `backend/prisma/schema.prisma` (14 tables), migrations in `backend/prisma/migrations`.
- Development: `npm run db:migrate`. Containers and servers: `npm run db:deploy` (applies existing migrations only).
- Seed: `npm run db:seed` (safe to run twice, needs ADMIN_PASSWORD). It creates the categories and skills the job form needs, so a
  new database MUST be seeded.
- Demo data (Task 38): `npm run db:demo` adds sample companies, jobs, seekers and applications for screenshots. It refuses to run
  when NODE_ENV is production and is never part of an image.
- Persistence: a named volume on PostgreSQL's data folder. The backend starts after the database is healthy (`pg_isready`).
- Correctness rules live in the database (unique rules, row locks, guarded updates), so several backend containers stay correct.
- Statistics are computed in UTC inside the code, so the container's time zone does not matter.

## E. Communication

| Part | Port (development) | Notes |
|---|---|---|
| Frontend (Vite) | 5173 | `host: true` is set |
| Backend | 5000 | from PORT |
| PostgreSQL | 5432 | publish on another host port (for example 5433) if the host already runs PostgreSQL |

- The browser calls the API at `VITE_API_URL` (a public address). The backend allows only `CLIENT_URL` through CORS.
- The backend reaches PostgreSQL by service name, and Cloudinary over the internet (it needs outbound HTTPS).
- **The container clock must be correct.** Cloudinary refuses requests when the time is more than 1 hour off. Docker containers
  use the host clock, so a wrong host clock breaks uploads (`npm run check:clock`).
- Logos and photos load in the browser from `https://res.cloudinary.com`. A proxy Content-Security-Policy must allow that host in `img-src`.
- Authentication is stateless, so several backend containers can share one database.

## F. Commands

| Purpose | Command | Folder |
|---|---|---|
| Install | `npm install` | backend, frontend |
| Start | `npm start` (backend), `npm run dev` (frontend) | |
| Production build | `npm run build` (folder `dist`) | frontend |
| Prisma client | `npx prisma generate` | backend |
| Migrations, seed | `npm run db:deploy`, `npm run db:seed` | backend |
| Checks | `npm run check:<name>` (server must run, except `check:database` and `check:clock`) | backend |

## G. Backend container notes

- Uploads stay in memory, so the container disk is never written to.
- Limits live in the app: 10 KB JSON (64 KB for `/api/recruiter`, `/api/seeker`, `/api/applications`), 2 MB images, 5 MB PDFs.
  A proxy in front of the API needs `client_max_body_size` of at least 6 MB (its default of 1 MB blocks uploads).
- Generate the Prisma client during the image build and before the server starts (validators read the enums at startup).
- The unread-count endpoint is called about once a minute per open tab.

## H. Frontend container notes

- Static files from `npm run build`. Tailwind is compiled at build time, so the final image needs only Nginx.
- Single-page app: Nginx must send unknown paths to `index.html` (`try_files $uri /index.html`), or refreshing `/jobs/12`,
  `/admin/users` or `/seeker/applications/5` gives a 404.
- Dashboard pages and the chart library are separate JavaScript files loaded on demand. They are plain static files.
- Dark mode is a CSS class on `<html>` and a value in the browser's localStorage. It needs nothing from the server.
- Pages guarded by `import.meta.env.DEV` (such as `/design`) are not in a production build.

## I. Docker checklist

- [x] PORT and CLIENT_URL read from the environment; VITE_API_URL read at build time
- [x] Vite listens on all addresses; health endpoints `/api/health` and `/api/health/db`
- [x] Graceful shutdown on SIGTERM; `.env.example` committed, real `.env` ignored
- [x] Database host only from DATABASE_URL; stateless authentication
- [x] Development-only routes and the demo script switch off in production
- [x] Files never touch the container disk; the frontend is a static build
- [ ] Production start without dev tools, `.dockerignore` files, non-root users, Nginx fallback (Stage 8)