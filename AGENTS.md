# Repository Guidelines

## Project Structure & Module Organization
This repository is a Next.js App Router project written in TypeScript.
- `app/`: route tree, layouts, and page entry points (`app/page.tsx`, `app/dashboard/**`, `app/apps/**`).
- `components/`: shared UI and feature components.
  - `components/ui/`: reusable primitive UI components.
  - `components/modules/`, `components/landing/`, `components/visuals/`: domain/feature sections.
- `hooks/`: custom React hooks (`use-mobile.ts`, `use-toast.ts`).
- `lib/`: utility functions (`lib/utils.ts`).
- `public/`: static assets and images.

Use the `@/*` alias from `tsconfig.json` for imports (example: `@/components/ui/button`).

## Build, Test, and Development Commands
- `npm install`: install dependencies.
- `npm run dev`: start local dev server (Next.js).
- `npm run build`: production build.
- `npm run start`: run the built app.
- `npm run lint`: run ESLint across the project.

There is currently no dedicated test script in `package.json`.

## Coding Style & Naming Conventions
- TypeScript is `strict`; prefer explicit types for public props and function return values where useful.
- Use 2-space indentation and keep files formatted consistently.
- React components: `PascalCase` exported names; hook names must start with `use`.
- Match existing file naming: mostly kebab-case filenames (example: `module-task-details.tsx`).
- Keep styling in `app/globals.css` and component-level class usage; follow existing Tailwind/shadcn patterns.

## Testing Guidelines
No test framework is configured yet. When adding tests:
- Prefer colocated test files: `*.test.ts` / `*.test.tsx` near the unit under test.
- Prioritize critical paths in `app/dashboard/**` and `components/modules/**`.
- Add a `test` script in `package.json` with the chosen framework and document usage in this file.

## Commit & Pull Request Guidelines
Git history is minimal (`git init：from ruihui`), so no strong commit convention is established yet. Use clear, imperative commit messages (example: `Add task results panel loading state`).

For PRs:
- Describe scope and user-visible behavior changes.
- Link related issue/ticket.
- Include screenshots or short recordings for UI changes.
- Confirm `npm run lint` and `npm run build` pass before requesting review.
