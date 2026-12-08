# HireHub Dockerization notes

This file records everything needed to containerize HireHub later without rediscovering the
architecture. Real values (passwords, secrets, tokens) are never written here.

Last updated after: Task 1

## A. Project structure

See PROJECT_STATUS.md. Services: `backend/` (Express API) and `frontend/` (React and Vite).

## B. Versions

To be recorded from real command output (Tasks 2 and 3). Do not guess.

| Item | Version |
|---|---|
| Node.js | to be recorded |
| npm | to be recorded |
| React, Vite, Tailwind | to be recorded |
| Express | to be recorded |
| Prisma | 6.x, exact version to be recorded |
| PostgreSQL | to be decided (local and container) |

## C. Environment variables

Backend (read by the server, never exposed to the browser). Planned:

| Variable | Purpose | Introduced |
|---|---|---|
| NODE_ENV | development or production | Task 2 |
| PORT | port the API listens on | Task 2 |
| CLIENT_URL | the one frontend address allowed by CORS | Task 2 |
| DATABASE_URL | PostgreSQL connection string | Task 5 |
| JWT_SECRET, JWT_EXPIRES_IN | token signing | Task 7 |
| CLOUDINARY_* | file storage credentials | Task 13 |

Frontend (public by design, baked into the build by Vite):

| Variable | Purpose | Introduced |
|---|---|---|
| VITE_API_URL | address of the backend API | Task 2 |

## D. Database

To be completed in Task 5 (database name, schema, migrations, seed, persistence volume).

## E. Communication

| Part | Port (development) |
|---|---|
| Frontend (Vite dev server) | 5173 |
| Backend | 5000 |
| PostgreSQL | to be decided |

- The frontend calls the backend at the address in `VITE_API_URL`.
- The backend allows only the address in `CLIENT_URL` (CORS).
- No `localhost` address is hardcoded in source code, only in example environment files.

## F. Commands

To be completed as each part is built (install, dev, build, start, Prisma migrate and seed).

## G. Docker preparation checklist

- [ ] Backend reads PORT from the environment (Task 2)
- [ ] Frontend reads VITE_API_URL from the environment (Task 2)
- [ ] Vite dev server listens on all addresses (Task 2)
- [ ] Health endpoint for container health checks (Task 2)
- [ ] Graceful shutdown on SIGTERM (Task 2)
- [ ] `.env.example` files committed, real `.env` files ignored (Tasks 2 and 3)