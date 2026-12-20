# HireHub Dockerization notes

Everything about running HireHub in containers. Real values (passwords, secrets, tokens) are never written here.

Last updated after: Task 48. The step-by-step guide for users is `docs/DOCKER.md`.

## Services (docker-compose.yml)

| Service | Image | Notes |
|---|---|---|
| db | postgres:17-alpine | named volume, `pg_isready` health check, published on 127.0.0.1:5433 only |
| backend | built from `backend/Dockerfile`, tagged `hirehub-backend` | production mode, user `node`, health check on `/api/health` |
| migrate | `hirehub-backend` (no second build) | `prisma migrate deploy`, runs once, `restart: "no"` |
| frontend | built from `frontend/Dockerfile`, tagged `hirehub-frontend` | Nginx (unprivileged, user `nginx`, port 8080), health check on `/healthz` |
| seed | `hirehub-backend`, profile `tools` | only runs when asked |

Start order: db healthy, then migrate completed, then backend healthy, then frontend.

## Images

- Backend: multi-stage, `node:24-bookworm-slim` plus OpenSSL (Prisma needs it), `npm ci --omit=dev`, Prisma client generated
  at build time, secrets never baked in. `.dockerignore` leaves out `.env`, tests, scripts and `node_modules`.
- Frontend: Node builds the site, Nginx serves `dist`. `VITE_API_URL` is a build argument. The Content-Security-Policy API
  address is written into `nginx.conf` during the build from the same argument. `try_files $uri /index.html` for the single-page
  app; `/assets/` cached for a year; `index.html` never cached. Do not exclude `nginx.conf` in `.dockerignore`.

## Environment

Root `.env` (created by `node scripts/setupDockerEnv.js`, ignored by Git): POSTGRES_PASSWORD, JWT_SECRET, ADMIN_PASSWORD,
CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET, CLIENT_URL, VITE_API_URL. `ADMIN_PASSWORD` is not copied on
a fresh clone and must be added by hand.

## Lessons recorded

- PostgreSQL reads `POSTGRES_PASSWORD` only when it creates a volume. A different password with an old volume gives `P1000`.
- A fixed `name:` in the Compose file made a clone in another folder share the volume. The project is now named by the folder.
- `docker compose down -v` deletes the volume of that project. Check `docker volume ls` first.
- `docker compose config` prints secrets. Never paste its output.
- Building the same image for several services multiplies export time. Build once and reuse the tag.
- The container clock must be correct for Cloudinary. The Docker Desktop disk can make the first build very slow.
- The check suite needs development mode and high limits, so it runs through `docker-compose.test.yml` and
  `node scripts/checkDocker.js`, then the production-mode API is restored.

## Production configuration

`NODE_ENV=production` removes `/api/_check/*`, and the server refuses to start without `CLIENT_URL` or with an example
`JWT_SECRET`. Production seed: `npm run db:seed:prod` (inside the image: `node prisma/seedProduction.js`). Deployed on Neon, Render
and Vercel (`frontend/vercel.json` carries the rewrite and the Content-Security-Policy).

## Checklist

- [x] Non-root users, health checks, `.dockerignore` files, SPA fallback, no secrets in images
- [x] Compose with a named volume, ordered start-up, migration job, optional seed job
- [x] Verified with the full check suite against the containers
- [x] Production seed, Content-Security-Policy, deployed