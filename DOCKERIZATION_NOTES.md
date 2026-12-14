# HireHub Dockerization notes

This file records everything needed to containerize HireHub later without rediscovering the
architecture. Real values (passwords, secrets, tokens) are never written here.

Last updated after: Task 33

## A. Project structure

See PROJECT_STATUS.md. Two services: `backend/` (Express API) and `frontend/` (React and Vite).
A third container, PostgreSQL, comes from an official image. Files live on Cloudinary, so no storage
container or upload volume is needed. Search runs inside PostgreSQL, so no search container is needed.
Notifications are polled by the browser, so no message broker or websocket service is needed.

## B. Versions

Real versions are generated, not typed: run `node scripts/recordVersions.js` and read
`docs/VERSIONS.md`. Use those exact versions when choosing Docker base images. PostgreSQL in the
container should match the major version of the local psql reported there.

## C. Environment variables

Backend (read by the server, never exposed to the browser):

| Variable | Purpose | Notes for Docker |
|---|---|---|
| NODE_ENV | development or production | set to production in the image; this also removes the `/api/_check` test routes |
| PORT | port the API listens on (default 5000) | publish this port |
| CLIENT_URL | the one frontend address allowed by CORS | must equal the public frontend address |
| DATABASE_URL | PostgreSQL connection string | host will be the database service name, not 127.0.0.1 |
| JWT_SECRET | token signing, 32+ random characters | REQUIRED: the server will not start without it. Secret, supplied at run time |
| JWT_EXPIRES_IN | token lifetime, for example 7d | |
| ADMIN_PASSWORD | used only by the seed script | secret |
| CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET | file storage | optional: without them uploads answer 503. API key and secret are secrets |
| API_RATE_LIMIT, AUTH_RATE_LIMIT, UPLOAD_RATE_LIMIT | optional limits | leave unset in production (defaults 300, 10 and 20 per 15 minutes) |

Frontend (public by design, baked into the build by Vite):

| Variable | Purpose | Notes for Docker |
|---|---|---|
| VITE_API_URL | address of the backend API | a build argument, because Vite reads it at build time |

## D. Database

- Database name: `hirehub`. PostgreSQL with Prisma 6.
- Schema: `backend/prisma/schema.prisma` (14 tables). Migrations: `backend/prisma/migrations`.
- Local development: `npm run db:migrate`. Containers and servers: `npm run db:deploy`
  (applies existing migrations only).
- Seed: `npm run db:seed` (safe to run twice; needs ADMIN_PASSWORD). It creates the job categories and
  skills the job form needs, so a brand-new containerized database MUST be seeded.
- Persistence: the database container needs a named volume on PostgreSQL's data folder.
- Connection needs: DATABASE_URL reachable from the backend container, and the database healthy
  before the backend starts (health check with `pg_isready`).
- Correctness rules live in the database, so several backend containers stay correct: unique rules for
  applications and saved jobs, row locks (`SELECT ... FOR UPDATE` on SeekerProfile) for profile limits, and
  guarded updates (`WHERE status = ...`) for the hiring pipeline, withdrawals and job publishing.
- Dates for statistics are computed in UTC inside the code, so the container's time zone does not matter.
- Indexes exist on Job (status, createdAt) and on Application (seekerId) and (jobId, status).

## E. Communication

| Part | Port (development) | Notes |
|---|---|---|
| Frontend (Vite dev server) | 5173 | `host: true` is set so a container can expose it |
| Backend | 5000 | from PORT |
| PostgreSQL | 5432 | publish on another host port (for example 5433) if the host already runs PostgreSQL |

- The browser calls the backend at the address in `VITE_API_URL` (a public address, since the
  browser runs outside Docker).
- The backend allows only `CLIENT_URL` through CORS.
- The backend reaches PostgreSQL by the service name through the Compose network.
- The backend reaches Cloudinary over the internet, so the container needs outbound HTTPS.
- Logos and profile photos are loaded by the visitor's browser straight from `https://res.cloudinary.com`.
  If a proxy ever adds a Content-Security-Policy, `img-src` must allow that host.
- Authentication is stateless (JWT), so several backend containers can share one database.
- No `localhost` address is hardcoded in source code, only in example environment files.

## F. Commands

| Purpose | Command | Folder |
|---|---|---|
| Install | `npm install` | backend and frontend |
| Backend dev / start | `npm run dev` / `npm start` | backend |
| Frontend dev | `npm run dev` | frontend |
| Frontend production build | `npm run build` (output in `dist`) | frontend |
| Generate Prisma client | `npx prisma generate` | backend |
| Apply migrations (production) | `npm run db:deploy` | backend |
| Seed | `npm run db:seed` | backend |
| API checks (server must run, except check:database) | `npm run check:foundation`, `check:database`, `check:auth`, `check:access`, `check:account`, `check:uploads`, `check:company`, `check:jobs`, `check:jobsearch`, `check:savedjobs`, `check:seekerprofile`, `check:seekerfiles`, `check:apply`, `check:applications`, `check:applicants`, `check:notifications`, `check:analytics` | backend |

## G. Backend container notes

- Uploads stay in memory and go straight to Cloudinary, so the container disk is never written to.
- Request size limits live in the app: 10 KB JSON (64 KB for `/api/recruiter`, `/api/seeker` and
  `/api/applications`), 2 MB images, 5 MB PDFs.
- If Nginx or another proxy ever sits in front of the API, set `client_max_body_size` to at least 6 MB.
  Its default of 1 MB would block logo, photo and CV uploads.
- The Prisma client must be generated during the image build (`npx prisma generate`), and before the server
  starts, because several validators read the Prisma enums at startup.
- The unread-count endpoint is called about once a minute per open browser tab, so it is not rate-limit heavy.

## H. Frontend container notes

- The production frontend is static files from `npm run build` (folder `dist`). Tailwind is
  compiled at build time, so the final image needs only Nginx, not Node.
- The chart library is a separate JavaScript file (loaded only on the recruiter dashboard). It is a static
  file like the others, so nothing changes for Nginx.
- It is a single-page app: Nginx must send every unknown path to `index.html`
  (`try_files $uri /index.html`), or refreshing `/jobs/12`, `/seeker/applications/5`, `/recruiter/jobs` or
  `/notifications` would give a 404.
- `VITE_API_URL` is read at build time: pass it as a Docker build argument, so a frontend image is built
  once per environment.
- Pages guarded by `import.meta.env.DEV` (for example `/design`) disappear from the production build.
- Login state lives in the browser (localStorage), so the frontend container keeps no state.
- List filters live in the browser address, so no server-side state is needed for them.

## I. Docker preparation checklist

- [x] Backend reads PORT and CLIENT_URL from the environment
- [x] Frontend reads VITE_API_URL from the environment
- [x] Vite dev server listens on all addresses
- [x] Health endpoints for container health checks (`/api/health`, `/api/health/db`)
- [x] Graceful shutdown on SIGTERM, and the database connection is closed
- [x] `.env.example` files committed, real `.env` files ignored
- [x] Database host comes only from DATABASE_URL
- [x] Stateless authentication (no server-side sessions)
- [x] Development-only routes switch off when NODE_ENV is production
- [x] Files never touch the container disk
- [x] Frontend is a static build with no runtime server needs
- [ ] Production start without dev tools (Stage 8)
- [ ] `.dockerignore` files (Stage 8)
- [ ] Non-root container users (Stage 8)
- [ ] Nginx single-page-app fallback (Stage 8)