# Application reliability and security review

## Changes

- Added root and route-group error boundaries, a global layout error boundary, and a root not-found page. Retry uses the installed Next.js 16 `retry` API. User-facing errors do not render exception messages or database details.
- Added route-specific skeletons for dashboard, details, quizzes, authentication, pricing, and billing. Skeletons are hidden from assistive technology, loading containers announce status, and animation respects reduced-motion preferences.
- Added public-page skip links, improved secondary-text contrast, focused the first invalid form field, and provided a focus destination after collection deletion.
- Server Actions now return safe typed failures when authentication throws, preserving form input for retry. Existing synchronous ref guards and disabled pending controls prevent accidental duplicate submissions.
- AI saves atomically consume a nonexpired reservation, preventing replay and concurrent duplicate saves. Failure of any inserted note rolls back both the insert and reservation consumption. Ownership and Pro entitlement are still checked before generation and rechecked before persistence.
- Collection and note mutations now refresh the quiz library, quiz questions, and affected subscription usage pages.
- Self-hosted existing Geist fonts with their license so production builds no longer request Google Fonts.
- Removed internal development billing setup instructions from the pricing UI; setup documentation remains under `docs/`.

## Reviewed controls

All exported mutation actions authenticate the session, validate runtime payloads with strict Zod schemas, and derive user identity on the server. Unknown payload fields (including forged owners) are rejected. Queries parameterize SQL and scope reads and mutations to the resource owner. Restricted note text is not selected or serialized. Billing checks use personal `user:` entitlements rather than organization grants or client-writable metadata. Auth failures do not grant access.

Free note creation counts notes across all owned collections and uses a per-user transaction advisory lock with a fresh READ COMMITTED snapshot. Deleting notes frees quota; downgrades preserve content while restricting reads and edits. Paid generation uses a durable database cooldown and rechecks subscription access after the external request. React escapes user content; application code does not use raw HTML rendering. Secret configuration stays in server-only modules, and environment files are ignored except the placeholder `.env.example`.

## Verification

ESLint, TypeScript, production build, and 64 tests pass. Tests execute actual actions and queries against isolated migrated PGlite PostgreSQL, with Clerk, AI transport, and Next cache boundaries mocked. Coverage includes forged IDs and owners, malformed payloads, concurrent Free creation, downgrade restrictions, auth outages, safe database errors, AI cooldown, expired and replayed reservations, entitlement revocation, and atomic rollback.

The isolated test adapter serializes Neon batches; it verifies application SQL behavior but does not replace a multi-connection Neon concurrency test. No connected database records or subscription settings were modified. Signed-in browser workflows require a real Clerk session; access-control cases are exercised by the isolated tests.

Production browser smoke checks confirmed the custom 404 response and `noindex`, keyboard access to the public skip link, local font rendering, and signed-out dashboard redirection with no workspace data displayed. A scan of production client assets found no matches for the configured Clerk secret, OpenAI key, or database URL.
