# HireHub project status

Last updated after: Task 9

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup | T1 Structure, T2 Environment, T3 Git | Done |
| 1 Foundation | 2 Backend core | T4 Errors and validation, T5 Database, T6 Seed and versions | Done |
| 2 Auth and frontend base | 3 Auth API | T7 Register and login | Done |
| 2 Auth and frontend base | 3 Auth API | T8 Authenticate and role middleware | Done |
| 2 Auth and frontend base | 3 Auth API | T9 Profile, password change, account status | Done |
| 2 Auth and frontend base | 4 Frontend base | T10 Tailwind design system and layouts | Next |
| 2 Auth and frontend base | 4 Frontend base | T11 API layer, auth context, protected routes | Next |
| 2 Auth and frontend base | 4 Frontend base | T12 Login and register pages | Next |

## Current folder structure

    hirehub/
      backend/
        prisma/ schema.prisma  seed.js  migrations/
        scripts/ setupEnv.js
        src/
          config/ env.js  prisma.js
          controllers/ authController.js  accountController.js
          services/ authService.js  accountService.js
          routes/ authRoutes.js  adminRoutes.js  roleCheckRoutes.js (development only)
          middleware/ errorHandler.js  validate.js  rateLimiters.js  authenticate.js  requireRole.js
          validators/ common.js  auth.js
          utils/ AppError.js  pagination.js  token.js  publicUser.js
          tests/ helpers.js  checkFoundation.js  checkDatabase.js  checkAuth.js  checkAccess.js  checkAccount.js
          app.js  server.js
        .env.example  package.json
      frontend/ (React, Vite, Tailwind; health check page only)
      docs/ GIT_WORKFLOW.md  VERSIONS.md
      scripts/ recordVersions.js
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Layers: routes, then validation (Zod), then controllers, then services, then Prisma.
- Every error answers in one shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless JWT (HS256 only). The role in the token is never trusted:
  `authenticate` loads the user from the database on every request, so suspension, deletion and
  role changes apply immediately.
- Self-registration allows SEEKER and RECRUITER only. The admin exists only through the seed script.
- Admins cannot suspend themselves or other admins.
- Suspended accounts cannot log in, and their existing tokens stop working.
- Duplicate applications and saved jobs are blocked by database unique rules.
- `/api/_check/*` routes exist only when NODE_ENV is not production.

## Database

PostgreSQL database `hirehub`, 14 tables (see schema.prisma). Migration `init` applied.
Seed: 3 users, 11 categories, 30 skills, 1 company, 5 jobs.

## Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | the ADMIN_PASSWORD in backend/.env |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Seeker | seeker@example.com | Seeker1234 |

## Environment variables

Backend: NODE_ENV, PORT, CLIENT_URL, DATABASE_URL, JWT_SECRET (required, 32+ characters),
JWT_EXPIRES_IN, ADMIN_PASSWORD, API_RATE_LIMIT, AUTH_RATE_LIMIT. Frontend: VITE_API_URL.

## API endpoints implemented

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/` | public | text check |
| GET | `/api/health` | public | health check (no database) |
| GET | `/api/health/db` | public | database connection check |
| POST | `/api/auth/register` | public, rate limited | create a SEEKER or RECRUITER account |
| POST | `/api/auth/login` | public, rate limited | log in, returns a token |
| GET | `/api/auth/me` | any logged-in user | current user |
| PATCH | `/api/auth/me` | any logged-in user | change name |
| POST | `/api/auth/change-password` | any logged-in user | change password |
| PATCH | `/api/admin/users/:id/status` | ADMIN | suspend or reactivate an account |

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database,
check:auth, check:access, check:account

## Known limits

- An old token keeps working after a password change until it expires (7 days).
  A token version column could close this in the security review (Task 41).

## Outstanding issues

None.

## Next three tasks

T10 Tailwind design system and layouts, T11 API layer, auth context and protected routes,
T12 Login and register pages.