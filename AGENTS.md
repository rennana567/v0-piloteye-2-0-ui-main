# Repository Guidelines

## Project Structure & Module Organization
This frontend is a Next.js 16 App Router app with React 19 and TypeScript. Route entry points live in `app/`, including dashboard flows under `app/dashboard/**` and module pages under `app/apps/**`. Shared UI primitives are in `components/ui/`; feature code lives in `components/modules/`, `components/landing/`, and `components/visuals/`. Keep reusable hooks in `hooks/`, API and domain utilities in `lib/`, tests in `tests/`, and assets in `public/`. Use the `@/*` import alias from `tsconfig.json`.

## Build, Test, and Development Commands
Run everything from `frontend/`. Install dependencies with `pnpm install`. Start local development with `pnpm dev`, lint with `pnpm lint`, run unit tests with `pnpm test`, build with `pnpm build`, and serve the production build with `pnpm start`. For local API integration, set `NEXT_PUBLIC_COPILOT_API_BASE=http://127.0.0.1:8000` in `.env.local`.

## Coding Style & Naming Conventions
TypeScript runs in `strict` mode; keep component props, API payloads, and helper return types explicit. Follow the existing 2-space indentation and mostly kebab-case filenames such as `session-list-item.tsx`. Export components in `PascalCase`, prefix hooks with `use`, and prefer shared logic from `lib/` before adding new helpers. Use Tailwind utilities and the existing `components/ui` patterns instead of custom one-off styling.

## Testing Guidelines
Vitest is configured in `vitest.config.ts` with a `jsdom` environment. Put tests in `tests/` using `*.test.ts` or `*.test.tsx`, mirroring the source area when practical, for example `tests/app/dashboard/_components/session-list-item.test.tsx`. Extend coverage when changing dashboard state, frontend API clients, or Uni-ELF payload builders.

## Commit & Pull Request Guidelines
Use concise, imperative commit messages with an optional scope, such as `fix(tasks): preserve selected tab` or `feat(uni-elf): add payload validation`. Pull requests should summarize user-visible behavior, link the related task, include screenshots for UI changes, and list the checks you ran, typically `pnpm lint`, `pnpm test`, and `pnpm build`.

## Security & Configuration Tips
Keep secrets in `frontend/.env.local` and only expose values prefixed with `NEXT_PUBLIC_`. Preview-only bypass flags belong in non-production environments; never enable them for production deployments.
