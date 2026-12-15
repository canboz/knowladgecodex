# Knowledge Base

A Next.js 16 application with React 19, TypeScript, Tailwind CSS, ESLint, and the App Router.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000. Edit `src/app/(marketing)/page.tsx` to update the home page.

Application code lives in `src/`. The `@/*` import alias maps to `src/*`.

## Project structure

```text
src/
  app/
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
layouts later. All pages currently render static placeholders. The workspace
group does not enforce authentication yet; no data access or business operations
are implemented. Empty layer directories contain `.gitkeep` files for version control.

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
