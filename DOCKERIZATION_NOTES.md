# HireHub Dockerization notes

Everything needed to containerize HireHub. Real values (passwords, secrets, tokens) are never written here.

Last updated after: Task 42 (Stage 8 results are recorded after Task 45)

## A. Services

`backend/` (Express API), `frontend/` (React and Vite, served as static files), PostgreSQL from an official image. Files live on
Cloudinary (no upload volume). Search, recommendations and statistics run in PostgreSQL and the backend. Notifications are polled
by the browser (no broker).

## B. Versions

Run `node scripts/recordVersions.js` and read `docs/VERSIONS.md`. Node 24 and PostgreSQL 17 are used locally.

## C. Environment variables

Backend (never exposed to the browser): NODE_ENV, PORT, CLIENT_URL (must equal the public frontend address), DATABASE_URL
(host is the database service name), JWT_SECRET (required, 32+ characters), JWT_EXPIRES_IN, ADMIN_PASSWORD (seed only),
CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET (optional, uploads answer 503 without them), API_RATE_LIMIT, AUTH_RATE_LIMIT,
UPLOAD_RATE_LIMIT (leave unset in production).
Frontend (public, baked into the build): VITE_API_URL, a Docker build argument.

## D. Database

- Migrations in `backend/prisma/migrations` (`init`, `security_and_search`). Containers and servers use `prisma migrate deploy`.
- `security_and_search` runs `CREATE EXTENSION pg_trgm`. It is a trusted extension in PostgreSQL 13+, and the official image and
  Neon both allow it.
- A new database MUST be seeded (`node prisma/seed.js`), or the job form has no categories. `npm run db:demo` is development only
  and refuses to run when NODE_ENV is production.
- Persistence: a named volume on PostgreSQL's data folder. The backend starts after the database is healthy (`pg_isready`).
- Correctness rules live in the database, so several backend containers stay correct. Statistics use UTC in code.

## E. Communication

Frontend 5173 (dev), backend 5000, PostgreSQL 5432 (publish on another host port such as 5433 if the host runs PostgreSQL).
The browser calls the API at `VITE_API_URL`. The backend allows only `CLIENT_URL` through CORS. The backend reaches PostgreSQL by
service name and Cloudinary over the internet (outbound HTTPS). **The container clock must be correct** (Cloudinary refuses
requests more than 1 hour off). Logos and photos load in the browser from `https://res.cloudinary.com`, so a proxy
Content-Security-Policy must allow that host in `img-src`. Authentication is stateless.

## F. Commands

Install `npm install`; start `npm start` (backend) and `npm run dev` (frontend); build `npm run build`; Prisma client
`npx prisma generate`; migrations `npm run db:deploy`; seed `npm run db:seed`; checks `npm run check:<name>` or
`npm run check:all` (the server must run, except `check:database` and `check:clock`).

## G. Backend container notes

- Uploads stay in memory, so the container disk is never written to. Limits: 10 KB JSON (64 KB for recruiter, seeker and
  application routes), 2 MB images, 5 MB PDFs. A proxy in front of the API needs `client_max_body_size` of at least 6 MB.
- Generate the Prisma client during the image build (validators read the enums at startup).

## H. Frontend container notes

- Static files from `npm run build`. The final image needs only Nginx.
- Single-page app: unknown paths must go to `index.html` (`try_files $uri /index.html`).
- The chart library and the dashboards are separate JavaScript files loaded on demand (plain static files).
- Dark mode is a class on `<html>` and a localStorage value. `axe-core` is a devDependency and is not in the production build.
- `/design` and the accessibility auditor exist only in development.

## I. Docker checklist

- [x] PORT and CLIENT_URL from the environment; VITE_API_URL at build time; health endpoints; graceful shutdown on SIGTERM
- [x] `.env.example` committed, real `.env` ignored; database host only from DATABASE_URL; stateless authentication
- [x] Development-only routes and the demo script switch off in production; files never touch the container disk
- [ ] Production start without dev tools, `.dockerignore` files, non-root users, Nginx fallback (Tasks 43 to 45)