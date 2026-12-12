# HireHub project status

Last updated after: Task 21

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup | T1 Structure, T2 Environment, T3 Git | Done |
| 1 Foundation | 2 Backend core | T4 Errors and validation, T5 Database, T6 Seed and versions | Done |
| 2 Auth and frontend base | 3 Auth API | T7 Register and login, T8 Authenticate and roles, T9 Profile and account status | Done |
| 2 Auth and frontend base | 4 Frontend base | T10 Design system, T11 API layer and route guards, T12 Login and register pages | Done |
| 3 Companies and jobs | 5 API | T13 File upload service, T14 Company and recruiter profile, T15 Job CRUD for recruiters | Done |
| 3 Companies and jobs | 6 Search and pages | T16 Public job search API, T17 Saved jobs and similar jobs API, T18 Job listing page | Done |
| 3 Companies and jobs | 6 Search and pages | T19 Job details and saved jobs pages, T20 Recruiter job pages, T21 Company pages | Done |
| 4 Seekers and applications | 7 Seeker API | T22 Seeker profile, education, experience, skills | Next |
| 4 Seekers and applications | 7 Seeker API | T23 Photo and CV upload | Next |
| 4 Seekers and applications | 7 Seeker API | T24 Apply with duplicate protection, and withdraw | Next |

## Remaining roadmap

- Stage 4: T25 application tracking API; T26 profile builder pages; T27 apply and tracking pages (including the Apply button on the job page).
- Stage 5, recruiter pipeline: T28 applicant list and status pipeline API; T29 notifications API; T30 recruiter analytics API; T31 recruiter dashboard; T32 applicants and candidate pages; T33 notifications UI.
- Stage 6, admin and recommendations: T34 admin users and companies API; T35 admin jobs, categories and statistics API; T36 job recommendations API; T37 admin pages; T38 recommendations UI and polish; T39 empty, error and loading states review.
- Stage 7, quality: T40 automatic API checks and Postman collection; T41 security review; T42 responsive and accessibility pass.
- Stage 8, Docker: T43 backend Dockerfile; T44 frontend Dockerfile with Nginx; T45 Docker Compose with PostgreSQL, volume and health checks.
- Stage 9, delivery: T46 Docker verification and docs; T47 production configuration; T48 deployment; T49 README and screenshots; T50 presentation, LinkedIn and Upwork text.

## Current folder structure

    hirehub/
      backend/
        prisma/ schema.prisma  seed.js  migrations/
        scripts/ setupEnv.js
        src/
          config/ env.js  prisma.js
          controllers/ auth account recruiter company job referenceController publicJob savedJob
          services/ auth account storage company job publicJob savedJob relatedJob
          routes/ auth admin recruiter company job savedJob reference
                  roleCheckRoutes + uploadCheckRoutes (development only)
          middleware/ errorHandler validate rateLimiters authenticate optionalAuthenticate requireRole upload
          validators/ common auth company job jobSearch
          utils/ AppError pagination token publicUser slug fileSignature
          tests/ helpers + checkFoundation checkDatabase checkAuth checkAccess checkAccount
                 checkUploads checkCompany checkJobs checkJobSearch checkSavedJobs
          app.js  server.js
        .env.example  package.json
      frontend/
        src/
          components/ Alert Badge Button ButtonLink CompanyCard CompanyForm CompanyLogo CompanyName ConfirmDialog
                      CopyLinkButton EmptyState ErrorState Footer GuestRoute Input JobCard JobFilters JobForm Logo
                      LogoUploader Navbar PageLoader Pagination ProtectedRoute RecruiterProfileForm SaveJobButton
                      ScrollToTop Select SkillsInput Spinner Textarea
          layouts/ MainLayout AuthLayout
          pages/ Home Jobs JobDetails Companies CompanyDetails SavedJobs RecruiterJobs RecruiterJobNew
                 RecruiterJobEdit RecruiterCompany Login Register NotFound DashboardPlaceholder DesignPreview (dev only)
          context/ authContext AuthProvider   hooks/ useAuth usePageTitle useFetch
          services/ api auth jobs companies recruiter skills   schemas/ auth job company
          utils/ cx buttonClasses tokenStorage roles errors jobLabels format jobStatus formErrors navLinks
          App.jsx  main.jsx  index.css
      docs/ GIT_WORKFLOW.md  VERSIONS.md
      scripts/ recordVersions.js
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Backend layers: routes, then validation (Zod), then controllers, then services, then Prisma.
- Every error answers in one shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless JWT (HS256 only). The database decides who a user is on every request.
- `optionalAuthenticate` is used on public pages. A missing or bad token, or a suspended account, means "visitor".
- Files are stored on Cloudinary. Uploads stay in memory and the real file type is read from the first bytes.
- Recruiters reach "my company" through addresses with no id. A recruiter has at most one company.
- Jobs: DRAFT to OPEN to CLOSED, and CLOSED back to OPEN. REMOVED is set only by an administrator.
- Public means open: the public list shows only OPEN jobs whose deadline has not passed. A CLOSED or expired
  job can still be opened by its address and says `acceptingApplications: false`. DRAFT and REMOVED give 404.
- Search runs inside PostgreSQL. Every search word must match title, description, location, company, category or skill.
- Saved jobs are idempotent and race-safe through a database unique rule.
- Frontend: the address bar holds the search state (`/jobs?type=FULL_TIME&sort=salary&page=2`).
- The save heart is shown to seekers only. A visitor who clicks it is sent to log in.
- Frontend forms use React Hook Form with Zod for instant feedback. The server checks everything again, and
  server field errors are attached to the right input (`utils/formErrors.js`).
- Confirmation windows use the native `<dialog>` element (`ConfirmDialog`).
- Navbar links come from one file, `utils/navLinks.js`. Company names link through `CompanyName.jsx`.
- The job page has no Apply button yet. It arrives in Task 27, after the application API (Task 24).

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
| GET | `/api/jobs`, `/api/jobs/:id`, `/api/jobs/:id/related` | public | search, details, similar jobs |
| GET | `/api/saved-jobs` | SEEKER | my saved jobs |
| PUT, DELETE | `/api/saved-jobs/:id` | SEEKER | save or unsave a job |

Development-only: `/api/_check/*` (role and upload test routes), not mounted in production.

## Frontend routes

`/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:slug`, `/login`, `/register` (guests only),
`/seeker`, `/seeker/saved`, `/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`,
`/recruiter/jobs/:id/edit`, `/admin` (dashboards are placeholders), `/design` (development only).

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database, check:auth,
check:access, check:account, check:uploads, check:company, check:jobs, check:jobsearch, check:savedjobs

## Known limits

- An old token keeps working after a password change until it expires (7 days). A token version column
  could close this in the security review (Task 41).
- The token lives in localStorage, so a script injected into the page could read it.

## Outstanding issues

None.

## Next three tasks

T22 Seeker profile API, T23 Photo and CV upload, T24 Apply and withdraw.