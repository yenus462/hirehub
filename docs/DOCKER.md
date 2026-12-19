# Running HireHub with Docker

Docker runs the whole platform with one command: PostgreSQL, the API and the website.

## Requirements

Docker Desktop (Windows or Mac) or Docker Engine with the Compose plugin, and Node.js (only for the two helper scripts).

## Quick start

    node scripts/setupDockerEnv.js                 creates the root .env (random secrets, nothing is printed)
    docker compose up -d --build                   builds and starts everything
    docker compose --profile tools run --rm seed   creates categories, skills and demo accounts (once)

Open http://localhost:8080. The API is at http://localhost:5000/api/health.

On a fresh clone there is no `backend/.env`, so add `ADMIN_PASSWORD='your password'` to the root `.env` by hand
(open it with `code .env`) before running the seed. Demo logins (local only): seeker@example.com / Seeker1234 and
recruiter@example.com / Recruiter1234.

The first build downloads and installs a lot and can take several minutes on a slow connection. Later builds reuse
Docker's cache and take seconds.

## What starts

| Service | What it does | Port |
|---|---|---|
| db | PostgreSQL 17, data in a named volume | 127.0.0.1:5433 |
| backend | the Express API (production mode, non-root user, health check) | 5000 |
| migrate | runs the database migrations once, then exits (uses the backend image) | - |
| frontend | the built website served by Nginx (non-root, health check) | 8080 |
| seed | only when asked: `--profile tools` (uses the backend image) | - |

The API waits for a healthy database and a finished migration. The website waits for a healthy API.

## Projects, volumes and your data

Docker names a project after the folder that holds `docker-compose.yml`. The database volume is `<folder>_hirehub-db`.
A second copy of the repository in another folder therefore gets its own empty database. Only one copy can run at a time,
because the ports (5000, 5433, 8080) are fixed. Stop one before starting the other.

PostgreSQL reads `POSTGRES_PASSWORD` only when it creates a NEW volume. If the root `.env` password and the volume's
password ever differ, the migration fails with `P1000 Authentication failed`. Restore the old value in `.env`, or start
fresh with `docker compose down -v` (this deletes all data in that project).

## Everyday commands

    docker compose ps                  status and health
    docker compose logs backend -f     follow the API logs
    docker compose down                stop (the data stays in the volume)
    docker compose down -v             stop AND delete all data of this project
    docker compose build frontend      needed after changing VITE_API_URL (it is baked into the build)

Never paste the output of `docker compose config` anywhere: it prints your secrets.

## Verifying the containers

    docker compose -f docker-compose.yml -f docker-compose.test.yml up -d --build backend
    node scripts/checkDocker.js
    docker compose up -d backend       back to the normal production-mode API

## Troubleshooting

- Port already in use: stop the local `npm start` / `npm run dev`, or the other Compose project that holds the port.
- `P1000 Authentication failed` in the migrate logs: see "Projects, volumes and your data".
- Browser shows a CORS error: `CLIENT_URL` in the root `.env` must be exactly the address in the browser.
- "Network Error" everywhere: `VITE_API_URL` is wrong. Fix it, then `docker compose build frontend`.
- Uploads answer 502 or 503: Cloudinary values are missing, or the computer clock is wrong (Cloudinary refuses requests more than 1 hour off).
- `No such image: hirehub-backend`: run `docker compose up -d --build` once, so the backend image is built.

## Security notes

Containers run as non-root users. Secrets come from the root `.env` (ignored by Git) and are never baked into an image.
The database port is published only on 127.0.0.1.