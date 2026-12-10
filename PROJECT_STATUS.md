# HireHub project status

Last updated after: Task 12

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup | T1 Structure, T2 Environment, T3 Git | Done |
| 1 Foundation | 2 Backend core | T4 Errors and validation, T5 Database, T6 Seed and versions | Done |
| 2 Auth and frontend base | 3 Auth API | T7 Register and login, T8 Authenticate and roles, T9 Profile and account status | Done |
| 2 Auth and frontend base | 4 Frontend base | T10 Tailwind design system and layouts | Done |
| 2 Auth and frontend base | 4 Frontend base | T11 API layer, auth context, protected routes | Done |
| 2 Auth and frontend base | 4 Frontend base | T12 Login and register pages | Done |
| 3 Companies and jobs | 5 API | T13 File upload service (Cloudinary) | Next |
| 3 Companies and jobs | 5 API | T14 Company and recruiter profile | Next |
| 3 Companies and jobs | 5 API | T15 Job CRUD for recruiters | Next |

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
      frontend/
        src/
          components/ Alert Badge Button ButtonLink EmptyState Footer GuestRoute Input Logo Navbar PageLoader ProtectedRoute Spinner
          layouts/ MainLayout.jsx  AuthLayout.jsx
          pages/ Home Login Register NotFound DashboardPlaceholder DesignPreview (development only)
          context/ authContext.js  AuthProvider.jsx
          hooks/ useAuth.js  usePageTitle.js
          services/ api.js  auth.js
          schemas/ auth.js
          utils/ cx.js  buttonClasses.js  tokenStorage.js  roles.js  errors.js
          App.jsx  main.jsx  index.css
        vite.config.js  index.html  .env.example  package.json
      docs/ GIT_WORKFLOW.md  VERSIONS.md
      scripts/ recordVersions.js
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Backend layers: routes, then validation (Zod), then controllers, then services, then Prisma.
- Every error answers in one shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless JWT (HS256 only). The role in the token is never trusted:
  `authenticate` loads the user from the database on every request.
- Self-registration allows SEEKER and RECRUITER only. The admin exists only through the seed script.
- Frontend: React, Vite, Tailwind CSS v4. The design tokens (brand colours) live in one `@theme` block.
- Reusable components only. No page repeats long class lists.
- The login token is stored in localStorage. The session is restored from `GET /api/auth/me`.
- `ProtectedRoute` and `GuestRoute` only guide the user. The backend enforces access.
- Login and register use React Hook Form with Zod. Server field errors are attached to the right input.
- Pages under `import.meta.env.DEV` (design preview) do not exist in a production build.
- Role homes: SEEKER `/seeker`, RECRUITER `/recruiter`, ADMIN `/admin`.

## Database

PostgreSQL database `hirehub`, 14 tables. Migration `init` applied.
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
| GET | `/api/health`, `/api/health/db` | public | health checks |
| POST | `/api/auth/register`, `/api/auth/login` | public, rate limited | create account, log in |
| GET, PATCH | `/api/auth/me` | logged in | current user, change name |
| POST | `/api/auth/change-password` | logged in | change password |
| PATCH | `/api/admin/users/:id/status` | ADMIN | suspend or reactivate |

## npm scripts

Backend: start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database,
check:auth, check:access, check:account. Frontend: dev, build, lint, preview.

## Known limits

- An old token keeps working after a password change until it expires (7 days).
  A token version column could close this in the security review (Task 41).
- The token lives in localStorage, so a script injected into the page could read it.

## Outstanding issues

None.

## Next three tasks

T13 File upload service (Cloudinary), T14 Company and recruiter profile, T15 Job CRUD for recruiters.