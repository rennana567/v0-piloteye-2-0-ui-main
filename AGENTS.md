# Repository Guidelines

## Project Structure & Module Organization
This is a Next.js App Router project using TypeScript.
- `app/`: route tree, layouts, and page entry points (for example `app/page.tsx`, `app/dashboard/**`, `app/apps/**`).
- `components/`: shared and feature UI.
  - `components/ui/`: reusable primitives.
  - `components/modules/`, `components/landing/`, `components/visuals/`: domain-specific sections.
- `hooks/`: custom React hooks such as `use-mobile.ts` and `use-toast.ts`.
- `lib/`: utilities (for example `lib/utils.ts`).
- `public/`: static assets.

Use the `@/*` import alias from `tsconfig.json` (example: `@/components/ui/button`).

## Build, Test, and Development Commands
- `npm install`: install dependencies.
- `npm run dev`: start the local Next.js dev server.
- `npm run build`: create a production build.
- `npm run start`: run the production build.
- `npm run lint`: run ESLint across the project.

Note: there is currently no `test` script in `package.json`.

## Coding Style & Naming Conventions
- TypeScript runs in `strict` mode; keep component props and function contracts typed.
- Use 2-space indentation and keep formatting consistent with existing files.
- Components use `PascalCase` exports; hooks must start with `use`.
- Follow existing file naming patterns (mostly kebab-case, e.g. `module-task-details.tsx`).
- Prefer Tailwind utility classes and existing shadcn-style patterns.

## Testing Guidelines
A test framework is not configured yet. When adding tests:
- Place tests near source files using `*.test.ts` or `*.test.tsx`.
- Prioritize critical paths under `app/dashboard/**` and `components/modules/**`.
- Add a `test` script in `package.json` and document how to run it here.

## Commit & Pull Request Guidelines
Git history is minimal, so use clear imperative commit messages (example: `Add loading state for task results panel`).

For pull requests:
- Describe scope and user-visible behavior changes.
- Link related issue/ticket.
- Include screenshots or short recordings for UI updates.
- Confirm `npm run lint` and `npm run build` pass before requesting review.
