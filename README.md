# Knowledge Base

A Next.js 16 application with React 19, TypeScript, Tailwind CSS, ESLint, and the App Router.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000. Edit `src/app/(marketing)/page.tsx` to update the home page.

Application code lives in `src/`. The `@/*` import alias maps to `src/*`.

## Authentication

Clerk authentication uses `@clerk/nextjs` with the shadcn theme from `@clerk/ui`.
Copy `.env.example` to `.env.local` and set the publishable and secret keys from
the existing Clerk application `app_3NVxBqc07CdbW9r76qATHlSVkrW`. Do not commit
`.env.local` or expose `CLERK_SECRET_KEY` through a `NEXT_PUBLIC_` variable.

The root layout provides Clerk context and account controls. Catch-all pages at
`/sign-in` and `/sign-up` render Clerk components inside Suspense boundaries.
The Next.js 16 proxy at `src/proxy.ts` establishes Clerk authentication context.
Dashboard, knowledge base details, and quiz pages require authentication in their
server-rendered content via `auth.protect()` inside Suspense. Landing, pricing, and
auth pages remain public. After authentication, the fallback destination is `/dashboard`.

Page authentication does not replace resource ownership and subscription checks:
future queries, services, and Server Actions must verify these on the server.
Clerk Billing uses personal Free and Pro plans, with pricing at `/pricing` and
the authenticated subscription overview at `/billing`. Follow the development
setup in [docs/clerk-billing-setup.md](docs/clerk-billing-setup.md) to enable Billing
and create the Dashboard plans/features. `src/services/billing.ts` provides
server-only plan, feature, and subscription helpers. Free users can create up to
three notes total across all knowledge bases. Pro's `unlimited_notes` feature
removes this cap. Creation enforces ownership and quota in a serialized database
transaction; deletion restores Free capacity. Downgrade preserves every note, but
only the three oldest notes across the account can be read, edited, or used in
quizzes. Creation time and UUID break ties consistently. Restricted notes expose
only IDs and creation dates for deletion; no question or answer is sent to the
client. Pro restores full access. AI generation is not connected to the UI yet.

## AI notes service

The official OpenAI SDK powers a server-only educational note generator at
`src/services/ai-notes.ts`. It accepts a title and description and returns exactly
20 validated question-and-answer pairs using Responses API Structured Outputs
and Zod. Set `OPENAI_API_KEY` and `OPENAI_MODEL` in `.env.local` before use.
See [the service guide](docs/ai-notes-service.md) for setup, typed errors, and
authorization requirements. Run `npm run test:ai-notes` for mocked API tests.

## Create a knowledge base

The dashboard provides a responsive shadcn/ui creation dialog with a required
title (1–255 characters after trimming) and optional description (up to 10,000
characters). Client validation provides immediate field feedback; the typed
`createKnowledgeBase` Server Action validates the payload again with Zod and
rejects unknown fields, including caller-supplied owner IDs.

The action checks the active Clerk session and derives `userId` on the server.
Business normalization lives in `src/services/knowledge-bases.ts`; inserts and
owner-filtered dashboard reads live in `src/db/queries/knowledge-bases.ts`.
Empty descriptions are stored as null. Database failures return safe messages
without credentials or driver details.

Successful creation invalidates `/dashboard`, closes and clears the dialog,
shows a success toast, and refreshes the server-rendered list and totals.
Failures retain the form values and show inline errors and a toast. Expired
sessions send the user to `/sign-in`. Submission is disabled while pending.

Each knowledge base card also provides an Edit dialog populated from the latest
server-rendered title and description. Create and Edit share
`src/components/dashboard/knowledge-base-dialog.tsx`. Cancelling discards edits;
failures retain entered values. The typed `updateKnowledgeBase` Server Action
validates the UUID, title, and description and rejects unexpected fields.
Its database update matches both the resource ID and authenticated Clerk user
ID in one statement, so ownership is checked atomically. Missing and unowned
resources return the same response. Only title and description are writable;
`updatedAt` is refreshed by Drizzle, and owner, creation date, and notes are
preserved. Success invalidates both the dashboard and details page, closes the
dialog, displays a toast, and refreshes the UI. No schema migration is required.

Cards provide Delete with a shadcn/ui confirmation dialog naming the collection
and warning that all associated notes will be permanently deleted. Cancel is
the initial focus target and sends no mutation request. The confirmation controls
are disabled while deletion is pending, and failures keep the dialog available
for retry. Success shows a notification and refreshes the dashboard and totals.

The typed `deleteKnowledgeBase` Server Action verifies the Clerk session and
validates a strict UUID-only payload. Its single database delete filters by both
resource ID and authenticated owner ID. PostgreSQL's existing `ON DELETE CASCADE`
foreign key removes child notes atomically. Missing and unowned resources return
the same safe error. The dashboard and deleted details path are invalidated only
after a successful deletion. No migration is required.

The dashboard's async Server Component verifies Clerk authentication before
retrieving knowledge bases inside a page-level Suspense boundary. A single
owner-filtered left join groups notes by base, including zero-note bases, and
orders collections newest first. Card data contains only the display fields
and per-base note count. Cards show title, description (or an empty-description
fallback), note count, UTC creation date, and an explicit Open knowledge base link.
The responsive grid uses one, two, or three columns; owners without collections
see the creation empty state.

All four summary cards derive from the same query result: total knowledge bases,
total notes, bases with notes, and empty bases. Quiz and AI activity are not
displayed as counters because those activities are not persisted yet.

## Knowledge base details

`/knowledge-base/[id]` renders the owner's collection and its notes from a Server
Component inside an explicit page-level Suspense boundary. Authentication runs
before resource retrieval. UUID validation prevents invalid route values from
reaching PostgreSQL; the relational query filters by both resource and Clerk
owner ID before returning the collection and its notes, ordered newest first.
No owner ID is accepted from the client. Malformed, nonexistent, deleted, and
other-owner resources all render the same segment-specific not-found view.
Signed-out visitors are redirected to `/sign-in`.

The details view displays the title, optional description, creation date, note
count, and each question/answer pair, with an empty state for collections without
notes. Add note, Start quiz, and Generate notes with AI buttons are present but
disabled with a Coming soon explanation until those workflows are implemented.
Old `/knowledge-bases/[knowledgeBaseId]` links remain protected and redirect to
the singular canonical route. Cards, navigation, and mutation invalidation use
the new route.

Run `npm run test:knowledge-bases` to test the actual action/service/query
modules against isolated in-memory PostgreSQL with mocked Clerk/cache boundaries.
The tests cover creation, editing, deletion, owner isolation, payload validation,
safe failures, note cascade deletion, preserved unrelated records, updated totals,
timestamps, and cache invalidation. They do not create
Clerk users or write to Neon.

## Project structure

```text
src/
  app/
    (auth)/
      sign-in/[[...sign-in]]/page.tsx        # /sign-in and nested auth steps
      sign-up/[[...sign-up]]/page.tsx        # /sign-up and nested auth steps
    (marketing)/
      page.tsx                              # /
      pricing/page.tsx                      # /pricing
    (workspace)/
      dashboard/page.tsx                    # /dashboard
      knowledge-base/[id]/
        page.tsx                            # /knowledge-base/:id (owner-only details)
        not-found.tsx                       # Invalid, missing, or unowned resources
      knowledge-bases/[knowledgeBaseId]/
        page.tsx                            # Protected redirect to the canonical route
      quiz/page.tsx                         # /quiz
    layout.tsx                              # Root layout and UI providers
    globals.css
  proxy.ts                                  # Clerk authentication context
  actions/                                  # Typed Server Actions for mutations
  components/
    shared/                                 # Reusable application components
    ui/                                     # shadcn/ui primitives
  db/
    config/                                 # Neon connection and Drizzle configuration
    queries/                                # Database retrieval and persistence
    schema/                                 # Drizzle table definitions
  schemas/                                  # Zod input validation schemas
  services/                                 # Business rules and orchestration
  types/                                    # Shared TypeScript types and payloads
  lib/
    utils/                                  # General utilities, including cn
```

Route groups do not appear in URLs and allow separate marketing and workspace
layouts. The dashboard reads the authenticated owner's knowledge bases and note
count from Neon; creation uses a typed Server Action. Details render the owner's
collection and notes. Quiz remains a placeholder. Empty layer directories contain
`.gitkeep` files for version control.

Keep route files focused on Server Component composition and server-side data
retrieval through the query/service layers. Use services for business rules and
`db/queries` for database access; UI components must not contain database queries.
Put create, update, and delete entry points in `actions` with `"use server"`,
strongly typed payloads, Zod validation, and server-side checks for authentication,
ownership, and subscription permissions. Future database and service modules
should use `import "server-only"` to enforce the server boundary. Keep secrets
in server-side environment variables. Refer to `AGENTS.md` for all project rules.

## Database setup

Drizzle ORM uses `@neondatabase/serverless` with the `neon-http` adapter. Add the
connection string for your **Neon development branch** to `DATABASE_URL` in
`.env.local`, including `sslmode=require`. Keep the value private; never prefix
it with `NEXT_PUBLIC_`. Do not use an existing production database for development.

The app and Drizzle Kit use Next.js environment loading, including `.env.local`
and environment-specific files. Existing process environment variables take
precedence. The URL is validated with Zod without printing credentials.

`src/db/index.ts` exports the server-only `getDb()` function. It initializes a
shared Drizzle client on first use. Import it only from Server Components,
queries, services, or Server Actions; authenticate and check ownership and
subscription permissions before accessing user data. Public pages do not
require database credentials until database access is used.

Table exports live in `src/db/schema/index.ts`. `knowledge_bases` stores the
authenticated owner's Clerk user ID as text; `notes.knowledge_base_id` references
its UUID primary key with `ON DELETE CASCADE`. Both tables generate UUID IDs and
timezone-aware creation/update timestamps. The description is optional; title,
owner, question, and answer are required and cannot contain only whitespace.
Titles are limited to 255 characters. Composite indexes support owner/knowledge-base
lookups ordered by creation time. Drizzle relations expose a base's `notes` and
a note's `knowledgeBase`; select and insert types are exported with the tables.

`updatedAt` is refreshed by Drizzle's `$onUpdate` callback when updates omit it.
Direct SQL updates must set `updated_at` explicitly; there is no database trigger.
Ownership and subscription checks still belong in server queries/actions; the
owner column alone does not enforce authorization.

`drizzle.config.ts` configures PostgreSQL and writes generated migration files
to `drizzle/`. Generating a migration does not apply it to Neon.

```bash
npm run db:check     # Read-only SELECT 1 through the application's database module
npm run db:verify    # Read-only live catalog and applied migration verification
npm run db:generate  # Generate SQL files after defining tables; does not apply them
npm run db:migrate   # Apply reviewed migration files to DATABASE_URL
npm run db:studio    # Open the local Drizzle database browser
npm run test:db-schema # Test migrations and constraints in in-memory PostgreSQL
```

The connection check uses Node's `react-server` condition to run the same
`server-only` module from a local TypeScript script. Its output omits the URL,
password, and raw driver errors. It verifies connectivity, not which Neon branch
the URL belongs to; select the development branch in Neon before copying it.
Database creation and migrations are never run automatically during build or startup.
Schema tests use an isolated PGlite database and do not read `DATABASE_URL` or
connect to Neon. They cover required fields, UUID defaults, ownership storage,
relations, indexes, update timestamps, orphan prevention, and cascade deletion.
Live verification compares columns against the application schema and checks
primary keys, nonblank constraints, indexes, the cascade foreign key, and the
applied migration hashes against local files. It prints catalog definitions,
not credentials or application records. See `docs/database-migration-report.md`
for the development database migration result.

## UI components

shadcn/ui is configured in `components.json` with Tailwind CSS variables and Lucide icons.
Components live in `src/components/ui`; import them using `@/components/ui/<component>`.
Buttons, cards, dialogs, forms, inputs, textareas, dropdown menus, badges, tooltips,
skeletons, and Sonner toast notifications are installed.

The root layout provides tooltips and the toast renderer. In Client Components,
use `import { toast } from "sonner"` to show notifications, and import individual
icons such as `import { Search } from "lucide-react"`.

Forms use React Hook Form with `@hookform/resolvers` and Zod. Pass typed objects
to Server Actions and validate them again on the server, as required by `AGENTS.md`.
Pages and layouts remain Server Components by default.

## Checks and production

```bash
npm run lint
npm run build
npm start
```
