# HireHub security review

Last reviewed after: Task 41. Every row names the check script that proves it (`npm run check:<name>`).

## Controls in place

| Area | Control | Proof |
|---|---|---|
| Passwords | bcrypt hashes (10 rounds), 8 to 72 characters, never returned by any endpoint | auth, security |
| Login | One generic error for wrong password and unknown email, a dummy hash hides timing, 10 attempts per 15 minutes | auth |
| Sessions | HS256 JWT only. The role in a token is never trusted, the database is asked on every request | access |
| Session ending | Suspension and deletion work immediately. A password change raises `tokenVersion` and ends every older token | access, account, security |
| Authorization | Every route has a role guard. Admin routes share one guard. Owners are part of each query, so someone else's record is "not found" | access, company, jobs, applicants, notifications, adminusers |
| Input | Zod validates every body, query and parameter. Unknown fields are ignored. Bodies are limited to 10 KB (64 KB for text-heavy pages) | foundation, all feature checks |
| Uploads | The real file type is read from the first bytes. Images 2 MB, PDFs 5 MB. Files stay in memory. Own rate limit | uploads, seekerfiles |
| Race conditions | Unique rules, row locks and guarded updates, so simultaneous clicks cannot create duplicates or double moves | database, apply, applicants, admincontent |
| Headers and CORS | Helmet headers, only the frontend address allowed, no framework banner | foundation, security |
| Errors | One JSON shape, no stack traces or file paths | foundation, security |
| Private data | Recruiter notes never reach seekers. Withdrawn candidates' contact details are hidden. Statistics carry no names or emails | applications, applicants, analytics |
| Moderation | Removing a job needs a written reason and tells the recruiters. Everything is reversible except deletion | admincontent |
| Search | Trigram indexes on the searched text columns | security |
| Production | Test routes and the demo-data script switch off when `NODE_ENV=production` | access |

## Known limits (accepted for now)

- **The token lives in the browser's localStorage.** A script injected into the page could read it. HireHub renders no raw HTML from users, which is the main protection.
- **CV and photo addresses are public to anyone who has the link.** The names are random (96 bits), so they cannot be guessed. Signed, expiring links would need Cloudinary "authenticated" delivery and is a possible later upgrade.
- **Rate limits are kept in server memory.** With several backend containers each counts alone. A shared store would fix it if traffic grows.
- **Notifications are never deleted automatically.**
- **No email.** There is no password reset by email and no email verification yet.

## Before going live

- Use a long random `JWT_SECRET`, set `NODE_ENV=production`, leave the rate-limit variables unset.
- Set `CLIENT_URL` to the real frontend address only.
- Never commit `.env` files. Rotate any secret that was ever pasted into a chat or an issue.