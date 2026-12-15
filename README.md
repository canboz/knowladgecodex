# Knowledge Base

A Next.js 16 application with React 19, TypeScript, Tailwind CSS, ESLint, and the App Router.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:3000. Edit `src/app/page.tsx` to update the home page.

Application code lives in `src/`. The `@/*` import alias maps to `src/*`.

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
