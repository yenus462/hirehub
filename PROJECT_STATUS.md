# HireHub project status

Last updated after: Task 33

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup, 2 Backend core | T1 to T6 | Done |
| 2 Auth and frontend base | 3 Auth API, 4 Frontend base | T7 to T12 | Done |
| 3 Companies and jobs | 5 API, 6 Search and pages | T13 to T21 | Done |
| 4 Seekers and applications | 7 Seeker API, 8 Tracking and pages | T22 to T27 | Done |
| 5 Recruiter pipeline | 9 Pipeline API | T28 to T30 | Done |
| 5 Recruiter pipeline | 10 Pipeline pages | T31 Recruiter dashboard, T32 Applicants and candidate pages, T33 Notifications UI | Done |
| 6 Admin and recommendations | 11 API | T34 Admin users and companies API | Next |
| 6 Admin and recommendations | 11 API | T35 Admin jobs, categories and statistics API | Next |
| 6 Admin and recommendations | 11 API | T36 Job recommendations API | Next |

## Remaining roadmap (the original 50 tasks, unchanged)

- Stage 6: T37 admin pages; T38 recommendations UI and polish; T39 empty, error and loading states review.
- Stage 7, quality: T40 automatic API checks and Postman collection; T41 security review; T42 responsive and accessibility pass.
- Stage 8, Docker: T43 backend Dockerfile; T44 frontend Dockerfile with Nginx; T45 Docker Compose with PostgreSQL, volume and health checks.
- Stage 9, delivery: T46 Docker verification and docs; T47 production configuration; T48 deployment; T49 README and screenshots; T50 presentation, LinkedIn and Upwork text.

## Quality and design plan (agreed)

The goal is a premium, modern recruitment product with its own HireHub identity. Every frontend task includes its
complete visual implementation (Tailwind classes, a CSS file only where truly needed), all states, and mobile.

| Upgrade | Task |
|---|---|
| `Icon` component (inline SVG, no new package) and a `DashboardLayout` with a sidebar (drawer on phones), first used by the admin pages | T37 |
| Dark mode through semantic colour tokens (surface, text, border), the dashboards of all three roles moved to `DashboardLayout`, a richer home page (illustration, live counts from existing endpoints, category grid, featured companies), an optional demo-data script that never runs in production | T38 |
| Skeleton loaders, toast messages, motion that respects `prefers-reduced-motion`, final review of every empty, error and loading state | T39 |
| Responsive and accessibility pass, including dark-mode contrast | T42 |
| Search performance (`pg_trgm` indexes), signed CV links, token version after password change | T41 |

After each frontend batch the developer sends screenshots of 3 or 4 pages for a visual review.

## Current folder structure

    hirehub/
      backend/
        prisma/ schema.prisma  seed.js  migrations/
        scripts/ setupEnv.js
        src/
          config/ env.js  prisma.js
          controllers/ auth account recruiter company job referenceController publicJob savedJob
                       seeker seekerFile application applicant notification recruiterAnalytics
          services/ auth account storage company job skill publicJob savedJob relatedJob
                    seekerProfile seekerFile application applicant notification recruiterAnalytics
          routes/ auth admin recruiter seeker application notification company job savedJob reference
                  roleCheckRoutes + uploadCheckRoutes (development only)
          middleware/ errorHandler validate rateLimiters authenticate optionalAuthenticate requireRole upload
          validators/ common auth company job jobSearch skill seeker application applicant notification analytics
          utils/ AppError pagination token publicUser slug fileSignature fileName profileCompleteness
                 pipeline skillMatch dateRange
          tests/ helpers + checkFoundation checkDatabase checkAuth checkAccess checkAccount checkUploads
                 checkCompany checkJobs checkJobSearch checkSavedJobs checkSeekerProfile checkSeekerFiles
                 checkApply checkApplications checkApplicants checkNotifications checkRecruiterAnalytics
          app.js  server.js
        .env.example  package.json
      frontend/
        src/
          components/ Alert ApplicantCard ApplicationCard ApplicationStatusBadge ApplyButton ApplyDialog Avatar
                      Badge Button ButtonLink CompanyCard CompanyForm CompanyLogo CompanyName CompletenessCard
                      ConfirmDialog CopyLinkButton CvUploader DailyChart EducationSection EmptyState ErrorState
                      ExperienceSection Footer GuestRoute Input JobCard JobFilters JobForm Logo LogoUploader Navbar
                      NoteEditor NotificationBell NotificationItem PageLoader Pagination PhotoUploader PipelineBars
                      PipelineTrack ProfileBasicsForm ProfileSection ProgressBar ProtectedRoute RecruiterProfileForm
                      SaveJobButton ScrollToTop Select SkillsInput SkillsSection Spinner StatTile Textarea
          layouts/ MainLayout AuthLayout
          pages/ Home Jobs JobDetails Companies CompanyDetails Notifications SeekerDashboard SeekerProfile
                 SeekerApplications SeekerApplicationDetails SavedJobs RecruiterDashboard RecruiterJobs
                 RecruiterJobNew RecruiterJobEdit RecruiterApplicants RecruiterApplicantDetails RecruiterCompany
                 Login Register NotFound DashboardPlaceholder (admin only, until T37) DesignPreview (dev only)
          context/ authContext AuthProvider notificationsContext NotificationsProvider
          hooks/ useAuth usePageTitle useFetch useNotifications
          services/ api auth jobs companies recruiter skills seeker applications analytics applicants notifications
          schemas/ auth job company seeker
          utils/ cx buttonClasses tokenStorage roles errors jobLabels format jobStatus formErrors navLinks
                 dates profileRules applicationStatus stats pipeline links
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
  Signed expiring links are planned for the security review (T41).
- Zod 4 rule: an object-level check (`refine`, `superRefine`) still runs when a field refine failed, and a
  failed field can still be plain text. Object-level checks must test each value before using it.
- Recruiters reach "my company" through addresses with no id. Seekers reach their data through addresses with
  no profile id. Entries are found by id AND owner in one query, so someone else's entry is "not found".
- The seeker profile row is locked (`SELECT ... FOR UPDATE`) inside a transaction when adding entries and
  replacing skills, so limits stay exact under simultaneous requests.
- Profile completeness (0 to 100): headline 10, bio 10, location 5, phone 5, photo 15, CV 20, education 10,
  experience 10, at least 3 skills 15. Applying needs at least 30%.
- One application per seeker per job, enforced by a database unique rule. Re-applying after withdrawing
  revives the same row. SELECTED, HIRED and REJECTED applications cannot be withdrawn or re-applied.
- The hiring pipeline lives in `utils/pipeline.js`. Every status move is a guarded update plus a notification in
  one transaction. A recruiter's move and a candidate's withdrawal at the same moment: exactly one wins.
- A recruiter reaches only applications of jobs of their own company. A withdrawn candidate's contact details and
  CV are hidden. The recruiter's private note is never in a seeker response. Applications of a REMOVED job are read-only.
- Notifications belong to their owner (every role has them). The bell polls the count endpoint about once a
  minute and when the tab becomes visible (no websockets). Notification links are used only when they are internal paths.
- Recruiter analytics: UTC days, honest rates from current statuses only, no view counts (HireHub does not track views).
- The chart library (recharts) is loaded only on the recruiter dashboard (`React.lazy`).
- Frontend: the address bar holds the list state. Forms use React Hook Form with Zod for instant feedback; the server
  checks everything again. Native `<dialog>` windows are used for confirmations and the cover letter.
- The data check scripts create their own users and clean up after themselves. They must never count or touch
  data created while using the app.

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
| GET | `/api/recruiter/jobs/:id/applicants` | RECRUITER | applicants of a job |
| GET | `/api/recruiter/applications/:id` | RECRUITER | one application with the full candidate profile |
| PATCH | `/api/recruiter/applications/:id/status` | RECRUITER | move a candidate |
| PUT | `/api/recruiter/applications/:id/note` | RECRUITER | private note |
| GET | `/api/recruiter/analytics` | RECRUITER | dashboard numbers (days 1 to 90) |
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
| GET, POST | `/api/applications` | SEEKER | my applications, apply |
| GET | `/api/applications/:id`, `/api/applications/by-job/:jobId` | SEEKER | one application, my status on a job |
| POST | `/api/applications/:id/withdraw` | SEEKER | withdraw an application |
| GET | `/api/notifications`, `/api/notifications/unread-count` | logged in | my notifications, unread count |
| PATCH | `/api/notifications/:id/read` | logged in | mark one as read |
| POST | `/api/notifications/read-all` | logged in | mark all as read |
| DELETE | `/api/notifications/:id` | logged in | delete one |

Development-only: `/api/_check/*` (role and upload test routes), not mounted in production.

## Frontend routes

`/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:slug`, `/login`, `/register` (guests only), `/notifications`
(any logged-in role), `/seeker`, `/seeker/profile`, `/seeker/applications`, `/seeker/applications/:id`, `/seeker/saved`,
`/recruiter`, `/recruiter/company`, `/recruiter/jobs`, `/recruiter/jobs/new`, `/recruiter/jobs/:id/edit`,
`/recruiter/jobs/:id/applicants`, `/recruiter/applications/:id`, `/admin` (placeholder until T37), `/design` (dev only).

## npm scripts (backend)

start, dev, db:migrate, db:deploy, db:seed, db:studio, check:foundation, check:database (needs no server),
check:auth, check:access, check:account, check:uploads, check:company, check:jobs, check:jobsearch,
check:savedjobs, check:seekerprofile, check:seekerfiles, check:apply, check:applications, check:applicants,
check:notifications, check:analytics

## Known limits

- An old token keeps working after a password change until it expires (7 days). A token version column
  will close this in the security review (T41).
- The token lives in localStorage, so a script injected into the page could read it.
- Notifications are never deleted automatically (users can delete them).
- Search uses case-insensitive `contains`, which cannot use a normal index. `pg_trgm` indexes are planned (T41).
- Suspending a recruiter does not hide their jobs. An administrator removes a job through job moderation (T35).

## Outstanding issues

None.

## Next three tasks

T34 Admin users and companies API, T35 Admin jobs, categories and statistics API, T36 Job recommendations API.