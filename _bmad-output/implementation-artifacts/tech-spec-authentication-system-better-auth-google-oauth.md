---
title: 'Authentication System Specification (Better Auth + Google OAuth)'
slug: 'authentication-system-better-auth-google-oauth'
created: '2026-03-21T00:00:00+02:00'
status: 'implementation-complete'
stepsCompleted: [1, 2, 3, 4, 5, 6, 7]
tech_stack:
  - 'Next.js 14 App Router'
  - 'TypeScript'
  - 'Prisma ORM'
  - 'PostgreSQL'
  - 'React 18'
  - 'Redux Toolkit'
  - 'Better Auth'
  - 'Google OAuth'
files_to_modify:
  - 'package.json'
  - 'prisma/schema.prisma'
  - 'prisma/migrations/*'
  - 'lib/auth.ts'
  - 'lib/auth-client.ts'
  - 'app/api/auth/[...all]/route.ts'
  - 'middleware.ts'
  - 'app/admin/page.tsx'
  - 'app/admin/actions.ts'
  - 'app/admin/login/page.tsx'
  - 'app/layout.tsx'
  - 'components/HeaderNav.tsx'
  - 'app/globals.css'
code_patterns:
  - 'App Router server-first rendering with client islands for interactivity'
  - 'Shared shell composed in app/layout.tsx'
  - 'Client-side pathname awareness isolated in HeaderNav'
  - 'Server component admin route with client-side tree manager'
  - 'Server actions colocated under app/admin/actions.ts'
  - 'Prisma singleton in lib/prisma.ts'
  - 'Global CSS design system in app/globals.css'
test_patterns:
  - 'No automated test framework or test files present'
  - 'Validation currently relies on manual testing and typecheck'
---

# Tech-Spec: Authentication System Specification (Better Auth + Google OAuth)

**Created:** 2026-03-21T00:00:00+02:00

## Overview

### Problem Statement

The application currently exposes the admin interface at `/admin` without authentication, and the header links directly to that route through the `Manage Content` action. The new requirement is to introduce a minimal authentication boundary for admin access only, using Better Auth with Google OAuth and a strict server-side `@codeit.pro` email-domain restriction, while leaving all public content routes fully accessible and visually unchanged for unauthenticated users.

### Solution

Integrate Better Auth into the existing Next.js 14 App Router application using the current Prisma and PostgreSQL stack. Add Google OAuth as the only authentication provider, enforce `@codeit.pro` validation before session creation inside Better Auth configuration, expose `/admin/login` as the only public authentication route, and keep all authentication UI on that route. Use middleware only for cookie-presence redirects, validate the session on `/admin` as the source of truth, and keep authenticated header state minimal by passing only email and avatar into the client boundary.

### Scope

**In Scope:**
- Better Auth server and client integration in the existing Next.js App Router codebase.
- Prisma schema updates and Prisma migrations for Better Auth persistence using the existing database.
- Google OAuth configuration using the existing environment variables.
- Dedicated public auth entry page at `/admin/login`.
- Updating `Manage Content` so it links to `/admin/login` instead of `/admin`.
- Cookie-only middleware protection for `/admin`.
- Domain restriction for `@codeit.pro` accounts before session creation.
- Session validation on `/admin`.
- Session validation in admin server actions.
- Header avatar, email, and logout behavior for authenticated users.
- Full logout invalidation with redirect to `/`.

**Out of Scope:**
- Email/password authentication.
- Any OAuth provider other than Google.
- Global authentication requirements outside `/admin`.
- Roles, permissions, profile pages, or a broader user-management system.
- Advanced session management beyond what Better Auth already provides.
- Auth gating for home, category, and document routes.

## Context for Development

### Codebase Patterns

- The application uses Next.js 14 App Router with server components by default and client components for interactive UI.
- `app/layout.tsx` is a server component that renders the shared shell and passes props into `components/HeaderNav.tsx`.
- `components/HeaderNav.tsx` is a client component using `usePathname`, and currently hard-links `Manage Content` directly to `/admin`.
- `/app/admin` has no nested `layout.tsx`; the active route entry is `app/admin/page.tsx`, which is a server component.
- `app/admin/AdminTreeClient.tsx` is the main interactive admin client island.
- `app/admin/actions.ts` contains server actions for admin mutations and currently has no auth checks.
- There is currently no root `middleware.ts`, no `app/api/auth/[...all]/route.ts`, no `lib/auth.ts`, no `lib/auth-client.ts`, and no `app/admin/login/page.tsx`.
- Prisma is the single source of truth for schema and migrations.
- The directory `prisma/migrations/20260321010000_add_better_auth_tables` exists but is empty and should not be treated as a real migration source.
- `app/globals.css` is the current styling surface for the shell and header.
- No `project-context.md` file was found in the repository.

### Files to Reference

| File | Purpose |
| ---- | ------- |
| `app/layout.tsx` | Shared application shell and header composition. |
| `components/HeaderNav.tsx` | Current client-side header navigation and `Manage Content` entry point. |
| `app/admin/page.tsx` | Protected admin route and source of truth for session validation. |
| `app/admin/actions.ts` | Admin server actions that must validate session before mutations. |
| `app/admin/AdminTreeClient.tsx` | Admin client UI that should remain separate from auth enforcement. |
| `app/globals.css` | Existing shell and header styling surface. |
| `lib/prisma.ts` | Shared Prisma singleton. |
| `prisma/schema.prisma` | Existing Prisma schema to extend with Better Auth models. |
| `prisma/migrations/20260321010000_add_better_auth_tables` | Empty migration directory that should be ignored as a source of truth. |
| `package.json` | Dependency manifest. |
| `middleware.ts` | New file required for early `/admin` redirects. |
| `lib/auth.ts` | New Better Auth server configuration file. |
| `lib/auth-client.ts` | New Better Auth client helper. |
| `app/api/auth/[...all]/route.ts` | New Better Auth route handler mount point. |
| `app/admin/login/page.tsx` | New public login entry page for admin access. |

### Technical Decisions

- Use Better Auth with Google OAuth only.
- Keep authentication scope strictly limited to `/admin`.
- `/admin/login` is the only public auth route, and `/admin` must never render login UI.
- Better Auth should be mounted at `app/api/auth/[...all]/route.ts` using the official Next.js handler shape.
- `lib/auth.ts` should use the Prisma adapter with the existing Prisma client and be the single server auth entry point.
- All auth-related schema must be defined in `prisma/schema.prisma`, and migrations must be generated and applied only through Prisma.
- Middleware should match `/admin/:path*`, exclude `/admin/login`, and only check for the presence of a Better Auth session cookie before redirecting to `/admin/login`.
- Middleware must not validate the session against the database, parse the full session, or perform domain validation.
- Domain restriction should be enforced once inside Better Auth configuration at the callback or provider layer.
- `/admin` is the server-side source of truth for access control. It should validate the session with `auth.api.getSession({ headers: await headers() })` and redirect immediately to `/admin/login` if the session is missing or invalid.
- Server actions under `/admin` should validate the session before executing mutation logic, but should not re-check domain.
- Only minimal user data should cross the server-to-client boundary for header rendering: email and avatar image.
- `Manage Content` currently links directly to `/admin` in `components/HeaderNav.tsx`; this must be changed to `/admin/login`.
- Logout must fully destroy the session and redirect to `/`.
- Keep the implementation minimal: no roles, no permissions layer, no advanced session features, and no unnecessary abstractions.

## Implementation Plan

### Tasks

- [x] Task 1: Set up Better Auth and Prisma auth schema.
  - File: `package.json`
  - File: `prisma/schema.prisma`
  - File: `lib/auth.ts`
  - Action: Add Better Auth and required integration dependencies.
  - Action: Configure Better Auth with the Prisma adapter, Google OAuth provider, and existing environment variables.
  - Action: Define the minimal Better Auth Prisma models required for Google OAuth and database-backed sessions.
  - Action: Implement domain restriction once inside Better Auth configuration so non-`@codeit.pro` users are rejected before session creation.

- [x] Task 2: Generate Prisma migrations for auth tables.
  - File: `prisma/migrations/*`
  - Action: Generate a valid Prisma migration from the final `prisma/schema.prisma` changes.
  - Action: Ignore the empty `20260321010000_add_better_auth_tables` folder as a source of truth and replace it with a valid Prisma-generated migration history.
  - Action: Ensure required indexes and uniqueness constraints for Better Auth tables are emitted by Prisma migrations.

- [x] Task 3: Mount Better Auth and add minimal middleware.
  - File: `app/api/auth/[...all]/route.ts`
  - File: `middleware.ts`
  - Action: Export the Better Auth GET and POST handlers using the official Next.js integration pattern.
  - Action: Add root middleware for `/admin/:path*` that excludes `/admin/login`.
  - Action: Check only for the presence of the Better Auth session cookie and redirect to `/admin/login` when the cookie is absent.

- [x] Task 4: Protect the admin server route and admin server actions.
  - File: `app/admin/page.tsx`
  - File: `app/admin/actions.ts`
  - File: `lib/auth.ts` or a shared server auth helper
  - Action: Validate the session with Better Auth on every `/admin` request before loading admin tree data.
  - Action: Redirect immediately to `/admin/login` if the session is missing or invalid.
  - Action: Add a shared session assertion used at the start of every admin server action.
  - Action: Validate session in server actions before any mutation logic executes.
  - Action: If session validation fails in a server action, throw or reject immediately without executing mutation logic.

- [x] Task 5: Build the public admin login entry page.
  - File: `app/admin/login/page.tsx`
  - File: `lib/auth-client.ts`
  - Action: Build the public login page with the access explanation and `Login with Google` action.
  - Action: Trigger Google sign-in through the Better Auth client helper.
  - Action: Render the inline access-denied message when redirected back with an auth error or denial indicator.
  - Action: If the user already has a valid session, redirect from `/admin/login` to `/admin`.

- [x] Task 6: Update the header for admin entry and authenticated identity.
  - File: `app/layout.tsx`
  - File: `components/HeaderNav.tsx`
  - File: `app/globals.css`
  - Action: Fetch session state server-side in the layout alongside root categories.
  - Action: Pass only minimal identity data to the client boundary: email and avatar image.
  - Action: Change `Manage Content` to link to `/admin/login`.
  - Action: Render avatar, email, and logout access in the header for authenticated users.

- [x] Task 7: Implement logout behavior.
  - File: `lib/auth-client.ts`
  - File: `components/HeaderNav.tsx` or the header identity component
  - Action: Create the Better Auth client wrapper used for `signIn.social` and `signOut`.
  - Action: Wire `Logout` so it fully destroys the session and redirects the user to `/`.

- [x] Task 8: Validate the MVP auth flow end to end.
  - File: auth configuration plus affected route and UI files
  - Action: Verify session persistence across navigation.
  - Action: Verify expired or invalid sessions redirect back to `/admin/login`.
  - Action: Verify invalid-domain sign-in does not create a usable session.
  - Action: Run Prisma generation, Prisma migration flow, and project typecheck.

### Acceptance Criteria

- [ ] AC 1: Given an unauthenticated user is on `/`, when they view the header, then the UI remains unchanged except that `Manage Content` links to `/admin/login`.
- [ ] AC 2: Given an unauthenticated user visits `/admin/login`, when the page renders, then it explains that admin access requires authentication and an email ending in `@codeit.pro`, and it shows a `Login with Google` button.
- [ ] AC 3: Given an unauthenticated user tries to access `/admin` directly, when the request reaches middleware, then the user is redirected early to `/admin/login` if no session cookie is present.
- [ ] AC 4: Given a user authenticates with a Google account ending in `@codeit.pro`, when authentication completes, then a session is created and the user is redirected to `/admin`.
- [ ] AC 5: Given a user authenticates with a Google account not ending in `@codeit.pro`, when the callback is processed, then the user is redirected to `/admin/login` with the inline message `Access denied. Use your @codeit.pro account.` and no usable admin session is established.
- [ ] AC 6: Given `/admin` is requested with a session cookie, when the server route validates the session, then access is granted only if the session is valid and was created through allowed domain authentication.
- [ ] AC 7: Given an authenticated user is browsing the application, when the header renders, then their email and avatar are shown in the header and logout is available.
- [ ] AC 8: Given an authenticated user clicks logout, when logout completes, then the session is invalidated and the user is redirected to `/`.
- [ ] AC 9: Given a public user accesses home, categories, or document routes, when those pages render, then no authentication is required and public access remains intact.
- [ ] AC 10: Given a user already has a valid authenticated session, when they navigate to `/admin/login`, then they are redirected to `/admin`.
- [ ] AC 11: Given an admin server action is invoked without a valid session, when the action begins execution, then it throws or rejects immediately without executing mutation logic.

## Additional Context

### Dependencies

- `better-auth`
- Better Auth Next.js integration support
- Prisma adapter support required by Better Auth
- Existing `@prisma/client` and `prisma`
- Existing Next.js App Router runtime and route-handler support
- Existing Google OAuth environment variables already present in `.env`
- Shared Prisma client from `lib/prisma.ts`

### Testing Strategy

- Run `prisma generate` after schema changes and apply the auth migration through the normal Prisma workflow.
- Run project typecheck with `tsc --noEmit`.
- Manually verify unauthenticated navigation from the header goes to `/admin/login`.
- Manually verify direct navigation to `/admin` without a session cookie redirects at middleware.
- Manually verify a valid `@codeit.pro` Google sign-in reaches `/admin`.
- Manually verify a non-`@codeit.pro` Google sign-in returns to `/admin/login` with the required inline denial message and no usable admin session.
- Manually verify the authenticated header shows avatar and email in the header and that logout returns the user to `/`.
- Manually verify admin server actions fail when triggered without a valid session.
- Manually verify home, category, and document routes remain fully public.

### Notes

- The repository does not contain a usable Better Auth SQL migration file today. The `20260321010000_add_better_auth_tables` directory exists but is empty and should be ignored as a source of truth.
- All auth-related schema must be defined in `prisma/schema.prisma`, and migrations must be generated and applied only through Prisma.
- The final decision for admin access must remain on the server route and server actions.
- Keep the domain rule readable and centralized in Better Auth configuration so future maintainers do not have to debug implicit behavior spread across multiple layers.
- The existing implementation artifact `tech-spec-codeit-ai-protocol-simplified-architecture.md` explicitly listed admin as open to all; this auth spec overrides only that part of the prior architecture.
