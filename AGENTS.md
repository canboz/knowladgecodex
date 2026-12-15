# Project Instructions

- Use Next.js 16, React 19, and TypeScript.
- Use Tailwind CSS and shadcn/ui for all UI components.
- Use Server Components by default.
- Use Server Components for data retrieval.
- Use Server Actions for create, update, and delete operations.
- Use Client Components only when interactivity is required.
- Use Clerk for authentication and subscription management.
- Use Neon PostgreSQL and Drizzle ORM for database operations.
- Validate all server-side inputs using Zod.
- Use strongly typed payloads for Server Actions instead of FormData.
- Verify authentication, resource ownership, and subscription permissions on the server.
- Keep database queries, business logic, and UI components separated.
- Never expose API keys or sensitive environment variables to the client.
- Create reusable components and maintain a clean project structure.
- Follow these instructions throughout the development process.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
