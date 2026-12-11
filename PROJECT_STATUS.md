# HireHub project status

Last updated after: Task 15

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup | T1 Structure, T2 Environment, T3 Git | Done |
| 1 Foundation | 2 Backend core | T4 Errors and validation, T5 Database, T6 Seed and versions | Done |
| 2 Auth and frontend base | 3 Auth API | T7 Register and login, T8 Authenticate and roles, T9 Profile and account status | Done |
| 2 Auth and frontend base | 4 Frontend base | T10 Design system, T11 API layer and route guards, T12 Login and register pages | Done |
| 3 Companies and jobs | 5 API | T13 File upload service (Cloudinary) | Done |
| 3 Companies and jobs | 5 API | T14 Company and recruiter profile | Done |
| 3 Companies and jobs | 5 API | T15 Job CRUD for recruiters | Done |
| 3 Companies and jobs | 6 Search and pages | T16 Public job search and job details API | Next |
| 3 Companies and jobs | 6 Search and pages | T17 Saved jobs and similar jobs API | Next |
| 3 Companies and jobs | 6 Search and pages | T18 Job listing page | Next |

## Current folder structure

    hirehub/
      backend/
        prisma/ schema.prisma  seed.js  migrations/
        scripts/ setupEnv.js
        src/
          config/ env.js  prisma.js
          controllers/ authController accountController recruiterController companyController jobController referenceController
          services/ authService accountService storageService companyService jobService
          routes/ authRoutes adminRoutes recruiterRoutes companyRoutes referenceRoutes
                  roleCheckRoutes + uploadCheckRoutes (development only)
          middleware/ errorHandler validate rateLimiters authenticate requireRole upload
          validators/ common auth company job
          utils/ AppError pagination token publicUser slug fileSignature
          tests/ helpers + checkFoundation checkDatabase checkAuth checkAccess checkAccount
                 checkUploads checkCompany checkJobs
          app.js  server.js
        .env.example  package.json
      frontend/
        src/
          components/ Alert Badge Button ButtonLink EmptyState Footer GuestRoute Input Logo Navbar PageLoader ProtectedRoute Spinner
          layouts/ MainLayout AuthLayout
          pages/ Home Login Register NotFound DashboardPlaceholder DesignPreview (development only)
          context/ authContext AuthProvider   hooks/ useAuth usePageTitle
          services/ api auth   schemas/ auth   utils/ cx buttonClasses tokenStorage roles errors
      docs/ GIT_WORKFLOW.md  VERSIONS.md
      scripts/ recordVersions.js
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Backend layers: routes, then validation (Zod), then controllers, then services, then Prisma.
- Every error answers in one shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless JWT (HS256 only). The database decides who a user is on every request.
- Files (photos, logos, CVs) are stored on Cloudinary. Multer keeps uploads in memory, and the real file
  type is read from its first bytes. Images allow JPG, PNG and WebP up to 2 MB. PDFs allow up to 5 MB.
- Without Cloudinary settings the server still starts, and uploads answer 503.
- Recruiters reach "my company" through addresses with no id (`/api/recruiter/company`), so nobody can
  point at someone else's company. A recruiter has at most one company.
- Company addresses (slugs) never change after creation, so shared links keep working.
- Jobs belong to a company. Status flow: DRAFT to OPEN to CLOSED, and CLOSED back to OPEN. REMOVED is
  set only by an administrator and cannot be undone by a recruiter.
- Publishing uses a guarded database update, so simultaneous clicks change the status once.
- Jobs with applications cannot be deleted. Skills are matched ignoring capital letters.
- `/api/recruiter/*` accepts JSON up to 64 KB (job text). Everything else accepts up to 10 KB.
- Salaries are whole numbers per month. Deadline "2026-12-31" means the end of that day (UTC).

## Database

PostgreSQL database `hirehub`, 14 tables. Migration `init` applied (no schema change since).
Seed: 3 users, 11 categories, 30 skills, 1 company, 5 jobs.

## Demo accounts (local only)

| Role | Email | Password |
|---|---|---|
| Admin | admin@hirehub.com | the ADMIN_PASSWORD in backend/.env |
| Recruiter | recruiter@example.com | Recruiter1234 |
| Seeker | seeker@example.com | Seeker1234 |

## Environment variables

Backend: NODE_ENV, PORT, CLIENT_URL, DATABASE_URL, JWT_SECRET (required, 32+ characters), JWT_EXPIRES_IN,
ADMIN_PASSWORD, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET (optional),
API_RATE_LIMIT, AUTH_RATE_LIMIT. Frontend: VITE_API_URL.

## API endpoints implemented

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health`, `/api/health/db` | public | health checks |
| POST | `/api/auth/register`, `/api/auth/login` | public, rate limited | create account, log in |
| GET, PATCH | `/api/auth/me` | logged in | current user, change name |
| POST | `/api/auth/change-password` | logged in | change password |
| PATCH | `/api/admin/users/:id/status` | ADMIN | suspend or reactivate |
| GET, PUT | `/api/recruiter/profile` | RECRUITER | recruiter profile |
| POST, PUT | `/api/recruiter/company` | RECRUITER | create or edit my company |
| POST, DELETE | `/api/recruiter/company/logo` | RECRUITER | upload or remove the logo |
| GET, POST | `/api/recruiter/jobs` | RECRUITER | list and create my company's jobs |
| GET, PUT, DELETE | `/api/recruiter/jobs/:id` | RECRUITER | read, edit, delete a job |
| PATCH | `/api/recruiter/jobs/:id/status` | RECRUITER | publish or close |
| GET | `/api/companies`, `/api/companies/:slug` | public | company list and page |
| GET | `/api/categories`, `/api/skills` | public | pickers for forms and filters |
| POST | `/api/_check/upload/*`, GET `/api/_check/*` | development only | test routes, not mounted in production |

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database, check:auth,
check:access, check:account, check:uploads, check:company, check:jobs

## Known limits

- An old token keeps working after a password change until it expires (7 days). A token version column
  could close this in the security review (Task 41).
- The token lives in localStorage, so a script injected into the page could read it.

## Outstanding issues

None.

## Next three tasks

T16 Public job search and job details API, T17 Saved jobs and similar jobs API, T18 Job listing page.