# HireHub Dockerization notes

This file records everything needed to containerize HireHub later without rediscovering the
architecture. Real values (passwords, secrets, tokens) are never written here.

Last updated after: Task 12

## A. Project structure

See PROJECT_STATUS.md. Two services: `backend/` (Express API) and `frontend/` (React and Vite).
A third container, PostgreSQL, comes from an official image.

## B. Versions

Real versions are generated, not typed: run `node scripts/recordVersions.js` and read
`docs/VERSIONS.md` (Node.js, npm, psql, and every package installed in backend and frontend).
Use those exact versions when choosing Docker base images. PostgreSQL in the container should match
the major version of the local psql reported there.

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
| API_RATE_LIMIT, AUTH_RATE_LIMIT | optional limits | leave unset in production (defaults 300 and 10) |
| CLOUDINARY_* | file storage credentials | added in Task 13 |

Frontend (public by design, baked into the build by Vite):

| Variable | Purpose | Notes for Docker |
|---|---|---|
| VITE_API_URL | address of the backend API | a build argument, because Vite reads it at build time |

## D. Database

- Database name: `hirehub`. PostgreSQL with Prisma 6.
- Schema: `backend/prisma/schema.prisma` (14 tables). Migrations: `backend/prisma/migrations`.
- Local development: `npm run db:migrate`. Containers and servers: `npm run db:deploy`
  (applies existing migrations only).
- Seed: `npm run db:seed` (safe to run twice; needs ADMIN_PASSWORD).
- Persistence: the database container needs a named volume on PostgreSQL's data folder.
- Connection needs: DATABASE_URL reachable from the backend container, and the database healthy
  before the backend starts (health check with `pg_isready`).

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
| API checks (server must run) | `npm run check:foundation`, `check:database`, `check:auth`, `check:access`, `check:account` | backend |

## G. Frontend container notes

- The production frontend is static files from `npm run build` (folder `dist`). Tailwind is
  compiled at build time, so the final image needs only Nginx, not Node.
- It is a single-page app: Nginx must send every unknown path to `index.html`
  (`try_files $uri /index.html`), or refreshing `/seeker` would give a 404.
- `VITE_API_URL` is read at build time: pass it as a Docker build argument.
- Pages guarded by `import.meta.env.DEV` (for example `/design`) disappear from the production build.
- Login state lives in the browser (localStorage), so the frontend container keeps no state.

## H. Docker preparation checklist

- [x] Backend reads PORT and CLIENT_URL from the environment
- [x] Frontend reads VITE_API_URL from the environment
- [x] Vite dev server listens on all addresses
- [x] Health endpoints for container health checks (`/api/health`, `/api/health/db`)
- [x] Graceful shutdown on SIGTERM, and the database connection is closed
- [x] `.env.example` files committed, real `.env` files ignored
- [x] Database host comes only from DATABASE_URL
- [x] Stateless authentication (no server-side sessions)
- [x] Development-only routes switch off when NODE_ENV is production
- [x] Frontend is a static build with no runtime server needs
- [ ] Production start without dev tools (Stage 8)
- [ ] `.dockerignore` files (Stage 8)
- [ ] Non-root container users (Stage 8)
- [ ] Nginx single-page-app fallback (Stage 8)