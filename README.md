# HireHub

A full-stack recruitment platform where job seekers find and track jobs, recruiters run a hiring pipeline, and administrators
moderate the platform. Built as a production-style project: tested, containerised, secured and deployed.
**Live Demo:** https://hirehub-omega-beige.vercel.app

**API Health:** https://hirehub-api-193a.onrender.com/api/health

> The free hosting sleeps when idle, so the first request after a quiet period can take up to a minute.
> The live site has no demo accounts: register as a seeker or a recruiter to try it.

![Home page](docs/screenshots/home.png)

## Features

**Job seekers**
- Search jobs by words, category, type, level, work mode, location, salary and date, with shareable filter links
- Save jobs, apply with a cover letter, withdraw, and follow every application from Applied to Hired
- Profile builder with photo, CV (PDF), experience, education, skills and a live profile-strength score
- Job recommendations ranked by skills, preferences and location, each with the reasons it matches
- Notifications for every status change

**Recruiters**
- Company profile with logo, and full job management (draft, publish, close, reopen, delete)
- Hiring pipeline: Applied, Shortlisted, Interview, Selected, Hired, or Not selected, with private notes and skill matching
- Dashboard with application trends, a daily chart, top jobs and items that need attention
- Candidates are notified on every move

**Administrators**
- User management (suspend and reactivate), company logo moderation
- Job moderation: remove a job with a written reason (recruiters are told) or restore it
- Category management and platform statistics

**Everywhere:** light and dark mode, responsive from phone to desktop, loading skeletons, toasts, keyboard and screen-reader support.

| | |
|---|---|
| ![Jobs](docs/screenshots/jobs.png) | ![Job details](docs/screenshots/job-details.png) |
| ![Seeker dashboard](docs/screenshots/seeker-dashboard.png) | ![Recruiter dashboard](docs/screenshots/recruiter-dashboard.png) |
| ![Pipeline](docs/screenshots/pipeline.png) | ![Admin overview](docs/screenshots/admin-overview.png) |
| ![Dark mode](docs/screenshots/dark-mode.png) | ![Mobile](docs/screenshots/mobile.png) |

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS v4, React Router, Axios, React Hook Form, Zod, Recharts |
| Backend | Node.js, Express, Prisma 6, Zod, JWT, bcrypt, Multer, Helmet, express-rate-limit |
| Database | PostgreSQL 17 (14 tables, trigram search indexes) |
| Files | Cloudinary |
| DevOps | Docker, Docker Compose, Nginx, Neon, Render, Vercel |
| Testing | 22 API check scripts (over 1,100 assertions), a generated Postman collection, a live smoke test, axe-core accessibility audit |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|HTML, JS, CSS| W[Website: Vercel or Nginx]
  B -->|REST + JWT| A[Express API]
  A --> D[(PostgreSQL)]
  A -->|uploads| C[Cloudinary]
  B -->|images| C
```

The API is layered: routes, validation (Zod), controllers, services, Prisma. Every error has one JSON shape.

## Engineering highlights

- **Race-safe by design.** Duplicate applications, double status moves, simultaneous publishes and removals are decided by the
  database (unique rules, row locks, guarded updates). The check scripts fire simultaneous requests to prove it.
- **Authorization on the server.** The role inside a token is never trusted: the database is asked on every request. Owners are
  part of every query, so someone else's record is simply "not found". Admin routes share one guard.
- **Sessions that can end.** A password change raises a token version and ends every older session.
- **Secure uploads.** The real file type is read from the first bytes, size limits apply, files stay in memory and go to Cloudinary.
- **Explainable recommendations.** A transparent 0 to 100 score with plain-English reasons, no black box.
- **Fast search.** PostgreSQL trigram indexes on the searched text columns.
- **Production hardening.** Content-Security-Policy, security headers, strict CORS, rate limits, non-root containers,
  health checks, and a server that refuses unsafe production settings. See [docs/SECURITY.md](docs/SECURITY.md).

## Run it locally

Requirements: Node.js 24, PostgreSQL 17.

```bash
git clone https://github.com/yenus462/hirehub.git
cd hirehub/backend
npm install
node scripts/setupEnv.js
npx prisma migrate dev
npm run db:seed
npm start
```

In a second terminal:

```bash
cd hirehub/frontend
npm install
npm run dev
```

Open http://localhost:5173. Demo logins (local seed only):

| Role | Email | Password |
|---|---|---|
| Seeker | seeker@example.com | Seeker1234 |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Admin | admin@hirehub.com | the password you chose in setup |

## Run it with Docker

```bash
node scripts/setupDockerEnv.js
docker compose up -d --build
docker compose --profile tools run --rm seed
```

Open http://localhost:8080. Full guide, troubleshooting and verification: [docs/DOCKER.md](docs/DOCKER.md).

## Testing

With the backend running:

```bash
cd backend
npm run check:all          # every check script
npm run check:all -- jobs  # only one
npm run docs:postman       # writes docs/postman/HireHub.postman_collection.json
```

`node scripts/checkDocker.js` runs the same suite against the containers. `npm run smoke -- <api> <site>` tests a live deployment.

## Deployment

Neon (database), Render (API), Vercel (website), Cloudinary (files). The production seed creates only the administrator,
categories and skills: `npm run db:seed:prod`.

## Project structure

```
hirehub/
  backend/     Express API, Prisma schema and migrations, check scripts, Dockerfile
  frontend/    React app, Nginx config, Dockerfile
  docs/        SECURITY.md, DOCKER.md, VERSIONS.md, Postman collection, screenshots
  scripts/     setup and verification helpers
  docker-compose.yml
```

## Known limits

The token is kept in the browser's localStorage, CV and photo links are public to anyone who has them (random names),
there is no email (no password reset by email), and rate limits are kept in server memory. Details in [docs/SECURITY.md](docs/SECURITY.md).

## Author

Yenus Bahta Abdela, computer science student. GitHub: [yenus462](https://github.com/yenus462)