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
No subscription plans or business operations are implemented yet.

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
      knowledge-bases/[knowledgeBaseId]/
        page.tsx                            # /knowledge-bases/:knowledgeBaseId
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
layouts later. Marketing and workspace pages currently render static placeholders.
Workspace page content requires authentication; no data access or business operations are
implemented. Empty layer directories contain `.gitkeep` files for version control.

Keep route files focused on Server Component composition and server-side data
retrieval through the query/service layers. Use services for business rules and
`db/queries` for database access; UI components must not contain database queries.
Put create, update, and delete entry points in `actions` with `"use server"`,
strongly typed payloads, Zod validation, and server-side checks for authentication,
ownership, and subscription permissions. Future database and service modules
should use `import "server-only"` to enforce the server boundary. Keep secrets
in server-side environment variables. Refer to `AGENTS.md` for all project rules.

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
