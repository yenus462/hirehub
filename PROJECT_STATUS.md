# HireHub project status

Last updated after: Task 6

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup | T1 Structure and root documents | Done |
| 1 Foundation | 1 Setup | T2 Development environment | Done |
| 1 Foundation | 1 Setup | T3 Git and conventions | Done |
| 1 Foundation | 2 Backend core | T4 Error handling, validation, rate limits, pagination | Done |
| 1 Foundation | 2 Backend core | T5 Database design and Prisma schema | Done |
| 1 Foundation | 2 Backend core | T6 Seed data, database checks, version record | Done |
| 2 Auth and frontend base | 3 Auth API | T7 Register and login | Next |
| 2 Auth and frontend base | 3 Auth API | T8 Authenticate and role middleware | Next |
| 2 Auth and frontend base | 3 Auth API | T9 Profile and account status endpoints | Next |

## Current folder structure

    hirehub/
      backend/
        prisma/ schema.prisma  seed.js  migrations/
        scripts/ setupEnv.js
        src/
          config/ env.js  prisma.js
          controllers/  routes/  services/            (empty until Task 7)
          middleware/ errorHandler.js  validate.js  rateLimiters.js
          validators/ common.js
          utils/ AppError.js  pagination.js
          tests/ checkFoundation.js  checkDatabase.js
          app.js  server.js
        .env.example  package.json
      frontend/ (React, Vite, Tailwind; health check page only)
      docs/ GIT_WORKFLOW.md  VERSIONS.md
      scripts/ recordVersions.js
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Backend: Node.js and Express (CommonJS). Routes call controllers; controllers will call services.
- Every error answers in one shape: `{ "error": { "message", "details?" } }`.
- Input is validated with Zod before controllers run; clean values are in `req.validated`.
- Duplicate applications and duplicate saved jobs are blocked by database unique rules.
- Jobs with applications and companies with jobs cannot be deleted (restricted relations).
- Salaries are whole numbers per month. The minimum-not-above-maximum rule is checked in code.
- The database host comes only from `DATABASE_URL`, so Docker can change it.
- Roles: SEEKER, RECRUITER, ADMIN. The admin exists only through the seed script.

## Database

PostgreSQL database `hirehub`, 14 tables: User, SeekerProfile, Education, Experience, Skill,
ProfileSkill, Company, RecruiterProfile, JobCategory, Job, JobSkill, Application, SavedJob,
Notification. Migration `init` applied. Seed: 3 users, 11 categories, 30 skills, 1 company, 5 jobs.

## Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | the ADMIN_PASSWORD in backend/.env |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Seeker | seeker@example.com | Seeker1234 |

## Environment variables introduced

Backend: NODE_ENV, PORT, CLIENT_URL, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, ADMIN_PASSWORD,
API_RATE_LIMIT, AUTH_RATE_LIMIT. Frontend: VITE_API_URL.

## API endpoints implemented

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | text check |
| GET | `/api/health` | health check (no database) |
| GET | `/api/health/db` | database connection check |

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database

## Outstanding issues

None.

## Next three tasks

T7 Register and login, T8 Authenticate and role middleware, T9 Profile and account status endpoints.