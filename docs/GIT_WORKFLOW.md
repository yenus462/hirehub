# HireHub Git workflow

## Branches

- `main` always contains working code.
- Larger features are built on a branch named `feat/short-description`, then merged into `main`.

## Commit messages (Conventional Commits)

Format: `type: short description in lowercase`

| Type | Use for |
|---|---|
| `feat` | a new feature |
| `fix` | a bug fix |
| `chore` | setup and tooling |
| `docs` | documentation only |
| `refactor` | restructuring without changing behaviour |
| `test` | tests and check scripts |

Examples: `feat: implement user authentication`, `fix: prevent duplicate job applications`.

## Rules

1. Check `git status` before every commit.
2. Never commit a real `.env`, a password, a token or a database address.
3. One commit per meaningful feature. Do not mix unrelated changes.
4. Test before committing. Push after each finished group of tasks.
5. Update `PROJECT_STATUS.md` and `DOCKERIZATION_NOTES.md` when architecture, ports,
   environment variables or startup commands change.