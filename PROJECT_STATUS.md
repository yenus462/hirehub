# HireHub project status

Last updated after: Task 3

## Progress

| Stage | Phase | Tasks | State |
|---|---|---|---|
| 1 Foundation | 1 Setup | T1 Structure and root documents | Done |
| 1 Foundation | 1 Setup | T2 Development environment | Done |
| 1 Foundation | 1 Setup | T3 Git and conventions | Done |
| 1 Foundation | 2 Backend core | T4 Error handling and validation helpers | Not started |
| 1 Foundation | 2 Backend core | T5 Database design and Prisma schema | Not started |
| 1 Foundation | 2 Backend core | T6 Seed data and categories | Not started |

## Current folder structure

    hirehub/
      backend/
        prisma/
        src/ config/ controllers/ routes/ middleware/ services/ validators/ utils/ tests/
        src/app.js  src/server.js  .env.example  package.json
      frontend/
        src/ components/ layouts/ pages/ context/ hooks/ services/ utils/ assets/
        src/App.jsx  src/main.jsx  src/index.css  src/services/api.js
        vite.config.js  index.html  .env.example  package.json
      docs/GIT_WORKFLOW.md
      .gitignore  README.md  PROJECT_STATUS.md  DOCKERIZATION_NOTES.md

## Architectural decisions

- Backend: Node.js and Express (CommonJS). `app.js` builds the app, `server.js` starts it.
- Environment variables are read in one file, `src/config/env.js`.
- Frontend: React, Vite and Tailwind CSS v4 (plugin `@tailwindcss/vite`, `@import "tailwindcss"`).
- The frontend reaches the API through `VITE_API_URL`. No address is hardcoded in components.
- Roles: SEEKER, RECRUITER, ADMIN. The admin account exists only through a seed script.
- Authorization is enforced on the server.

## Dependencies and versions

See DOCKERIZATION_NOTES.md section B, recorded from real `npm ls` output.

## Database changes

None yet.

## Environment variables introduced

Backend: NODE_ENV, PORT, CLIENT_URL. Frontend: VITE_API_URL.

## API endpoints implemented

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | text check |
| GET | `/api/health` | health check |

## Outstanding issues

None.

## Next three tasks

T4 Error handling and validation helpers, T5 Database design and Prisma schema, T6 Seed data and categories.