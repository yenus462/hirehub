# HireHub project status

Last updated after: Task 27

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup, 2 Backend core | T1 to T6 | Done |
| 2 Auth and frontend base | 3 Auth API, 4 Frontend base | T7 to T12 | Done |
| 3 Companies and jobs | 5 API, 6 Search and pages | T13 to T21 | Done |
| 4 Seekers and applications | 7 Seeker API | T22 Seeker profile API, T23 Photo and CV upload, T24 Apply and withdraw | Done |
| 4 Seekers and applications | 8 Tracking and pages | T25 Application tracking API, T26 Profile builder pages, T27 Apply and tracking pages | Done |
| 5 Recruiter pipeline | 9 Pipeline API | T28 Applicant list and status pipeline API | Next |
| 5 Recruiter pipeline | 9 Pipeline API | T29 Notifications API | Next |
| 5 Recruiter pipeline | 9 Pipeline API | T30 Recruiter analytics API | Next |

## Remaining roadmap

- Stage 5, recruiter pipeline: T31 recruiter dashboard; T32 applicants and candidate pages; T33 notifications UI.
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
                       seeker seekerFile application
          services/ auth account storage company job skill publicJob savedJob relatedJob
                    seekerProfile seekerFile application
          routes/ auth admin recruiter seeker application company job savedJob reference
                  roleCheckRoutes + uploadCheckRoutes (development only)
          middleware/ errorHandler validate rateLimiters authenticate optionalAuthenticate requireRole upload
          validators/ common auth company job jobSearch skill seeker application
          utils/ AppError pagination token publicUser slug fileSignature fileName profileCompleteness
          tests/ helpers + checkFoundation checkDatabase checkAuth checkAccess checkAccount checkUploads
                 checkCompany checkJobs checkJobSearch checkSavedJobs checkSeekerProfile checkSeekerFiles
                 checkApply checkApplications
          app.js  server.js
        .env.example  package.json
      frontend/
        src/
          components/ Alert ApplicationCard ApplicationStatusBadge ApplyButton ApplyDialog Avatar Badge Button
                      ButtonLink CompanyCard CompanyForm CompanyLogo CompanyName CompletenessCard ConfirmDialog
                      CopyLinkButton CvUploader EducationSection EmptyState ErrorState ExperienceSection Footer
                      GuestRoute Input JobCard JobFilters JobForm Logo LogoUploader Navbar PageLoader Pagination
                      PhotoUploader ProfileBasicsForm ProfileSection ProgressBar ProtectedRoute
                      RecruiterProfileForm SaveJobButton ScrollToTop Select SkillsInput SkillsSection Spinner Textarea
          layouts/ MainLayout AuthLayout
          pages/ Home Jobs JobDetails Companies CompanyDetails SeekerDashboard SeekerProfile SeekerApplications
                 SeekerApplicationDetails SavedJobs RecruiterJobs RecruiterJobNew RecruiterJobEdit RecruiterCompany
                 Login Register NotFound DashboardPlaceholder DesignPreview (development only)
          context/ authContext AuthProvider   hooks/ useAuth usePageTitle useFetch
          services/ api auth jobs companies recruiter skills seeker applications
          schemas/ auth job company seeker
          utils/ cx buttonClasses tokenStorage roles errors jobLabels format jobStatus formErrors navLinks
                 dates profileRules applicationStatus
          App.jsx  main.jsx  index.css
      docs/ GIT_WORKFLOW.md  VERSIONS.md
      scripts/ recordVersions.js
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Backend layers: routes, then validation (Zod), then controllers, then services, then Prisma.
- Every error answers in one shape: `{ "error": { "message", "details?" } }`.
- Authentication is a stateless JWT (HS256 only). The database decides who a user is on every request.
- `optionalAuthenticate` is used on public pages. A bad token or a suspended account means "visitor".
- Files are stored on Cloudinary. Uploads stay in memory and the real file type is read from the first bytes.
  Photos: JPG, PNG or WebP up to 2 MB. CVs: PDF up to 5 MB. Uploads have their own stricter rate limit.
- Cloudinary file addresses are public to anyone who has the link (random names, not private).
  Signed expiring links are a possible improvement for the security review (Task 41).
- Zod 4 rule: an object-level check (`refine`, `superRefine`) still runs when a field refine failed, and a
  failed field can still be plain text. Object-level checks must test each value before using it.
- Recruiters reach "my company" through addresses with no id. Seekers reach their data through addresses with
  no profile id. Entries are always found by id AND owner in one query, so someone else's entry is "not found".
- The seeker profile row is locked (`SELECT ... FOR UPDATE`) inside a transaction when adding entries and
  replacing skills, so limits stay exact under simultaneous requests.
- Profile completeness (0 to 100): headline 10, bio 10, location 5, phone 5, photo 15, CV 20, education 10,
  experience 10, at least 3 skills 15. Applying needs at least 30%.
- One application per seeker per job, enforced by a database unique rule. Re-applying after withdrawing
  revives the same row. SELECTED, HIRED and REJECTED applications cannot be withdrawn or re-applied.
- The recruiter's private note is never in a seeker response.
- Jobs: DRAFT to OPEN to CLOSED, and CLOSED back to OPEN. REMOVED is set only by an administrator.
- Frontend: the address bar holds the list state (search, filters, status tab, page). Forms use React Hook Form
  with Zod for instant feedback; the server checks everything again and its field errors are attached to the input.
- The job page shows an apply area that depends on who looks: visitor, seeker (not applied, applied, withdrew),
  closed job, recruiter or admin. The server enforces every rule.
- Native `<dialog>` windows are used for confirmations and the cover letter (`ConfirmDialog`, `ApplyDialog`).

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
API_RATE_LIMIT, AUTH_RATE_LIMIT, UPLOAD_RATE_LIMIT. Frontend: VITE_API_URL.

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
| GET, PUT | `/api/seeker/profile` | SEEKER | my profile with completeness |
| POST | `/api/seeker/education`, `/api/seeker/experience` | SEEKER | add an entry |
| PUT, DELETE | `/api/seeker/education/:id`, `/api/seeker/experience/:id` | SEEKER | edit or delete an entry |
| PUT | `/api/seeker/skills` | SEEKER | replace my skills |
| POST, DELETE | `/api/seeker/photo`, `/api/seeker/cv` | SEEKER | upload, replace or remove a file |
| GET, POST | `/api/applications` | SEEKER | my applications (status counts, filters), apply |
| GET | `/api/applications/:id`, `/api/applications/by-job/:jobId` | SEEKER | one application, my status on a job |
| POST | `/api/applications/:id/withdraw` | SEEKER | withdraw an application |

Development-only: `/api/_check/*` (role and upload test routes), not mounted in production.

## Frontend routes

`/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:slug`, `/login`, `/register` (guests only),
`/seeker`, `/seeker/profile`, `/seeker/applications`, `/seeker/applications/:id`, `/seeker/saved`,
`/recruiter` (placeholder), `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`,
`/recruiter/jobs/:id/edit`, `/admin` (placeholder), `/design` (development only).

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database, check:auth,
check:access, check:account, check:uploads, check:company, check:jobs, check:jobsearch, check:savedjobs,
check:seekerprofile, check:seekerfiles, check:apply, check:applications

## Known limits

- An old token keeps working after a password change until it expires (7 days). A token version column
  could close this in the security review (Task 41).
- The token lives in localStorage, so a script injected into the page could read it.

## Outstanding issues

None.

## Next three tasks

T28 Applicant list and status pipeline API, T29 Notifications API, T30 Recruiter analytics API.