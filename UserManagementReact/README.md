# User Management UI

React frontend for the **User Management API** (`../UserManagement/UserManagement`) — authentication with silent token refresh, role-gated routes, and a searchable, sortable, server-paginated user table.

```
Page → Hook (React Query) → API client (axios) → /api/v1/… → .NET API
```

---

## Quick start

```bash
npm install
cp .env.example .env.development   # already committed as a working default
npm run dev                        # http://localhost:5173
```

Start the API first so the dev proxy has something to talk to:

```bash
cd ../UserManagement/UserManagement/src/UserManagement.Api
dotnet user-secrets set "Jwt:Key" "<64+ character secret>"
dotnet run --launch-profile https   # https://localhost:7080 (and :5080)
```

**No API handy?** Run against mocks instead — same screens, no backend:

```bash
npx msw init public --save         # one-off: writes public/mockServiceWorker.js
VITE_ENABLE_MOCKS=true npm run dev
```

### Why there is no CORS setup

Vite proxies `/api` to `https://localhost:7080` (see `vite.config.ts`), so the browser
only ever sees one origin. That matters because the API's `Cors:AllowedOrigins` lists
`https://localhost:7080` and `http://localhost:5080` — **not** Vite's `5173`. The proxy
sidesteps it entirely.

**Target the HTTPS port, not `http://localhost:5080`.** `Program.cs` calls
`app.UseHttpsRedirection()`, so the plain-HTTP port answers `307 → https://localhost:7080`.
The browser follows that redirect cross-origin, where it fails both CORS and the untrusted
dev certificate — surfacing in the UI as a bare *"Cannot reach the server"*. Proxying
straight to `:7080` means no redirect ever happens. `secure: false` in the proxy config is
what lets Node accept the self-signed ASP.NET dev certificate.

Override the target per machine with `VITE_DEV_PROXY_TARGET` in `.env.development`.

If you would rather call the API directly instead of proxying, add `http://localhost:5173`
to `Cors:AllowedOrigins` in the API's `appsettings.json`, set
`VITE_API_URL=https://localhost:7080/api/v1`, and trust the dev cert with
`dotnet dev-certs https --trust`.

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Vite dev server with the `/api` proxy |
| `npm run build` | Typecheck, then produce `dist/` |
| `npm run preview` | Serve the built bundle |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm test` / `test:watch` / `test:coverage` | Vitest + RTL + MSW |
| `npm run e2e` / `e2e:ui` | Playwright (builds and serves automatically) |

---

## Structure

```
src/
  app/            providers, router, error boundary, 403/404 pages
  features/
    auth/         LoginPage, RegisterPage, AuthProvider, useAuth, authApi
    users/        UsersPage, UserTable, UserFilters, UserFormPage, useUsers, usersApi
    profile/      ProfilePage, useProfile
  components/
    ui/           Button, Input, Select, Table, Modal, Pagination, Toast, States…
    layout/       AppLayout (header, nav, sign-out)
  lib/            apiClient, apiError, tokenStorage, queryClient, validation, env
  hooks/          useDebounce, useUserQueryParams, useApiFormErrors, useToast
  routes/         ProtectedRoute, RoleRoute, PublicOnlyRoute
  types/          api.ts — hand-mirrored from the .NET DTOs
  test/           MSW handlers, fixtures, render helpers
e2e/              Playwright specs with a network-level API stub
```

**Rule:** a feature owns its API calls and hooks; `components/ui` stays dumb and reusable.

---

## Routes

| Path | Access | Screen |
|---|---|---|
| `/login`, `/register` | Anonymous only | Auth forms |
| `/users` | Admin | Table: search, role/status filter, sort, pagination |
| `/users/new`, `/users/:id` | Admin | Create / edit |
| `/profile` | Any signed-in user | View and edit own profile |
| `/403` | Signed in | Wrong role |
| `*` | — | 404 |

Anonymous visitors are sent to `/login` with their destination remembered. A signed-in
non-admin hitting `/users` lands on `/403`. Every route is lazily loaded.

Role gating here is **cosmetic**. `UsersController` carries `[Authorize(Roles = "Admin")]`
and rejects the call regardless of what the client renders.

---

## Auth

**Access token — memory only.** A module-scoped variable in `lib/tokenStorage.ts`. It is
unreachable from stored XSS that runs after load, and it dies with the tab.

**Refresh token — `localStorage`, with a documented tradeoff.** The API returns it in the
`AuthResponse` body (`AuthController.Login`) rather than an httpOnly cookie, so the browser
cannot keep it out of JavaScript's reach. Without persisting it, every hard refresh would
sign the user out. If the API is changed to set an httpOnly + SameSite cookie, delete the
`localStorage` half of `tokenStorage.ts` and set `withCredentials: true` on the refresh call.

**The refresh dance** (`lib/apiClient.ts`):

1. A request interceptor attaches `Authorization: Bearer <token>`.
2. On `401`, the response interceptor calls `/auth/refresh-token` **once** and replays the
   original request with the new token.
3. Concurrent 401s share that single in-flight promise. This matters: the API *rotates*
   refresh tokens and records `ReplacedByToken` to detect reuse, so five parallel refreshes
   would look like an attack and hard-fail four of them.
4. If the refresh fails, tokens are cleared and the app returns to `/login`.
5. `/auth/login`, `/auth/register` and `/auth/refresh-token` are exempt — a rejected sign-in
   is a wrong password, not an expired session.

On a cold load, `AuthProvider` trades any stored refresh token for a new pair and fetches
`/users/me` **before** rendering a route, so refreshing on `/users` doesn't bounce through
the login screen.

Roles come from `AuthResponse.user.roles` rather than by decoding the JWT — the API already
tells us, and it avoids depending on the `ClaimTypes.Role` URI in the token.

---

## Cross-cutting decisions

**URL as state.** Search, role, status, page, page size and sort all live in the query
string (`hooks/useUserQueryParams.ts`). Views are shareable and refresh-safe. The only
mirrored value is the search box's own text, so typing stays responsive; the settled value
is debounced back into the URL.

**Server state stays in React Query.** Nothing from the API is copied into `useState`.
Status toggles apply optimistically with a snapshot rollback; creates, edits and deletes
invalidate the list.

**Errors.** `lib/apiError.ts` turns anything axios throws into an `ApiError` carrying the
status, the ProblemDetails `detail`/`title`, and the `errors` map. `useApiFormErrors`
re-keys `"FirstName"` → `firstName` and `"Roles[0]"` → `roles` onto react-hook-form fields;
anything unmatched becomes a form-level banner rather than being silently dropped. Mutations
raise a toast; each route sits behind its own error boundary.

**Validation.** Zod schemas in `lib/validation.ts` mirror the server's FluentValidation
rules — including the exact password policy from `PasswordRules.cs` — for instant feedback.
The API stays the authority.

**Accessibility.** Labelled inputs wired to their errors via `aria-describedby`, sortable
headers exposing `aria-sort`, a focus-trapping modal that restores focus on close, an
`aria-live` toast region, a skip link, and visible focus rings throughout.

---

## Testing

**Unit and component** — Vitest + Testing Library, with MSW standing in for the API.
`src/test/handlers.ts` implements a working in-memory version of `/api/v1` (paging,
filtering, sorting and mutations) so tests exercise real round-trips.

Covered: the refresh interceptor (replay, coalescing, give-up, login exemption), error
normalisation and ProblemDetails field mapping, URL parameter round-tripping, route guards,
the login flow, and the user list end to end (paging, sorting, debounced search, status
toggle, delete confirmation, empty and error states).

```bash
npm test
```

**E2E** — Playwright drives the built bundle with the API stubbed at the network layer
(`e2e/fixtures/api-mock.ts`), so the suite is hermetic. To run against a real deployment,
set `E2E_BASE_URL` and drop the `installApiMocks` call.

```bash
npx playwright install chromium   # first run only
npm run e2e
```

---

## Docker

```bash
docker build -f docker/Dockerfile -t user-management-ui .
docker run -p 8080:8080 user-management-ui       # http://localhost:8080
```

Multi-stage: Node builds, nginx serves. The image runs as the unprivileged `nginx` user and
exposes `/healthz`. `docker/nginx.conf` sets security headers and a CSP, caches
fingerprinted assets immutably while keeping `index.html` uncached, falls back to
`index.html` for client-side routes, and proxies `/api/` to the `api` service — so the
browser sees a single origin in production too.

`docker-compose.yml` brings up the UI alongside the .NET API; supply `JWT_KEY` and
`CONNECTION_STRING` in a `.env` file.

`VITE_API_URL` is baked in at **build** time, not read at runtime:

```bash
docker build -f docker/Dockerfile --build-arg VITE_API_URL=/api/v1 -t user-management-ui .
```

---

## CI/CD

`.github/workflows/ci.yml` — Prettier, ESLint, TypeScript, unit tests with coverage, a
production build, the Playwright suite, then a Docker build with a `/healthz` smoke test.

`.github/workflows/cd.yml` — on `main` and `v*` tags, builds and pushes to GHCR. The final
deploy step is a placeholder; point it at your target (`kubectl set image`, `az webapp
config container set`, `aws ecs update-service`, `helm upgrade`).

---

## Conventions

**Branches:** `main` → `develop` → `feature/<name>`
**Commits:** `feat: add login page`, `fix: refresh token race`, `test: add user table tests`

---

## Checklist

- [x] No secrets in the bundle — only `VITE_*` values
- [x] Token never logged and never in a query string
- [x] 401 refresh with request coalescing; 403 page
- [x] Loading, empty and error state on every fetch
- [x] Forms disabled while submitting — no double submit
- [x] Debounced search
- [x] Server-side pagination, never client-side slicing
- [x] Code-split, lazily loaded routes
- [x] Strict TypeScript, zero `any` in the API types
- [x] Docker image runs and answers `/healthz`
- [ ] Lighthouse pass — run against a deployment
