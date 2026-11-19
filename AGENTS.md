# Boot Next.js

Next.js 16 starter template (App Router, React 19) with TypeScript, Tailwind CSS 4, shadcn/ui and next-intl.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Commands

- `pnpm dev` starts the dev server with Turbopack on <http://localhost:3000>.
- `pnpm lint` checks code, CSS and Markdown; `pnpm lint:fix` also formats them. ESLint does all formatting, there is no Prettier.
- `pnpm typecheck` (TypeScript 7) and `pnpm typecheck:ts6` (TypeScript 6) must both pass.
- `pnpm test --run` runs Vitest once. Tests sit next to the code in `__tests__/*.test.ts`.
- `pnpm build` runs `pnpm lint:fix` first, so it can rewrite files.
- Before you finish a change, run `pnpm lint`, `pnpm typecheck`, `pnpm typecheck:ts6` and `pnpm test --run`.
- Manage dependencies with pnpm only (`pnpm add`, `pnpm add -D`).

## Code

- Import from `src` through the `~/` alias (`~/components/ui/button`), not `@/`.
- Name new files and folders in kebab-case (`pricing-card.tsx`).
- Use named exports. Default exports are only for files Next.js loads by convention (`page.tsx`, `layout.tsx`, `sitemap.ts`, ...).
- TypeScript is limited to erasable syntax: no `enum`, `namespace` or constructor parameter properties (ESLint enforces it). Use `as const` objects instead of enums.
- Validate untrusted input such as request bodies with zod 4 ([docs](https://zod.dev/llms.txt)).

## UI

- Build screens from `src/components/ui` (shadcn/ui in the `radix-vega` style, Radix primitives, lucide icons). Add a component with `pnpm ui <name>` and update one with `pnpm ui <name> --overwrite`, then run `pnpm lint:fix` and fix the remaining errors by hand ([docs](https://ui.shadcn.com/llms.txt)).
- Tailwind CSS 4 is configured in CSS: design tokens in `src/styles/theme.css`, base styles and shortcuts in `src/styles/global.css`. There is no `tailwind.config` file.
- Use the theme tokens (`bg-background`, `text-muted-foreground`, `border-border`, ...) instead of fixed colors so both light and dark mode work.
- Add shortcuts with `@utility` in `global.css`. A plain class written outside a layer overrides every Tailwind utility that sets the same property, whatever the order.

## Routing, i18n and SEO

- Pages live in `src/app/[locale]/`. Locales are `en` and `zh`; `localePrefix` in `src/lib/i18n/navigation.ts` decides whether URLs carry a locale prefix.
- Every user-facing string comes from next-intl messages. Add each key to both `src/locales/en.json` and `src/locales/zh.json` ([docs](https://next-intl.dev/docs)).
- Import `Link`, `redirect`, `useRouter`, `usePathname` and `getPathname` from `~/lib/i18n/navigation` instead of `next/link` or `next/navigation`, and pass paths without a locale prefix. Other `next/navigation` exports such as `notFound` and `useSearchParams` stay as they are.
- Give every page `alternates: createAlternates("/its-path", locale)` (from `~/lib/utils`) in its metadata. Without it the page inherits the home page canonical URL from the locale layout.
- Add new public pages to `publicRoutes` in `src/app/sitemap.ts`. Add new private pages to `privatePages` in `src/app/robots.ts` and give them `robots: { index: false, follow: false }`.

## Environment variables

- Server variables are validated in `src/config/server.ts`, browser variables (`NEXT_PUBLIC_*`) in `src/config/client.ts`. Register new ones there and add them to `.env.example`.
- Secrets live only in `.env`, which git ignores. `.env.example` holds placeholders.

## Auth and database

- `db` (Drizzle on PostgreSQL, `src/lib/db/index.ts`) and `auth` (better-auth, `src/lib/auth/server.ts`) are `null` when `DATABASE_URL` is not set. Check them before use and respond with 503, like the routes in `src/app/api/`.
- `src/proxy.ts` only checks that a session cookie exists. Authorize in server code with `await auth.api.getSession({ headers: await headers() })`.
- After changing `src/lib/db/schema.ts`, run `pnpm exec drizzle-kit generate`, review the new SQL in `src/lib/db/migrations/`, then run `pnpm db:migrate`. Never edit a migration that has already been applied.
- When a better-auth plugin needs new tables or columns, add them to `schema.ts` (new tables also go into the `drizzleAdapter` schema in `src/lib/auth/server.ts`) and generate a migration. If the schema does not match, `/api/auth/*` responds with 500.
- `pnpm db:up` starts PostgreSQL in Docker; `pnpm db:studio` opens Drizzle Studio.
- Docs: [better-auth](https://better-auth.com/llms.txt), [Drizzle](https://orm.drizzle.team/llms.txt).

## Payments

- Stripe runs through the `@better-auth/stripe` plugin. Plan metadata is in `src/lib/stripe/plans.ts`, price IDs from env in `src/lib/stripe/plans.server.ts`, one-time products in `src/lib/stripe/products.ts`.
- `src/lib/stripe/server.ts` pins `apiVersion`. After upgrading the `stripe` package, set it to the version the new types require.
- `pnpm stripe:seed` creates the products, prices and Billing Portal configuration; `pnpm stripe:listen` forwards webhooks to `/api/auth/stripe/webhook`.
- Docs: [Stripe](https://docs.stripe.com/llms.txt).

## AI components

- `src/components/ai-elements` holds chat and agent interface components built on `~/components/ui` ([shadcn AI Elements](https://ui.shadcn.com/docs/ai-elements)). Reuse them for AI features.
- Message text is rendered by Streamdown. Every Streamdown package needs an `@source` line in `src/styles/global.css`, and components that use the math plugin import `katex/dist/katex.min.css`.
- The AI SDK docs for the installed version are in `node_modules/ai/docs/`.

## AI chat

- The dashboard chat (`src/app/[locale]/dashboard/chat`, `src/components/dashboard/chat-panel.tsx`) uses `useChat` from `@ai-sdk/react` with the AI Elements components.
- `POST /api/chat` runs a Pi agent (`@earendil-works/pi-agent-core`) and `src/lib/ai/chat.ts` turns its events into an AI SDK UI message stream. `src/lib/ai/messages.ts` converts the history the browser sends back into the agent's transcript.
- `AI_MODEL` is `<provider>/<model>` from the pi-ai catalog, and pi-ai reads each provider's key from its usual variable (`DEEPSEEK_API_KEY`, `OPENAI_API_KEY`, ...). With `AI_BASE_URL`, `AI_MODEL` names a model on that OpenAI-compatible server instead (Ollama, LM Studio, vLLM). Without `AI_MODEL` the route responds with 503.
- Add tools to `src/lib/ai/tools.ts` as `AgentTool`s with pi-schema parameters. A tool that fails throws; the agent reports the error to the model.
- Keep the Pi packages in `serverExternalPackages` in `next.config.mjs`: they load provider code through imports a bundler cannot follow.
- Docs for the installed versions: `node_modules/@earendil-works/pi-ai/README.md` and `node_modules/@earendil-works/pi-agent-core/README.md`.

## Trimming the template

- `pnpm trim --remove <features> --yes` removes features (`ai`, `chat`, `payments`, `app`, comma-separated) with their code, dependencies, env variables, translations and docs; `pnpm trim --preset landing --yes` keeps only the marketing site. Preview with `--dry-run`. It needs a clean git tree and deletes itself when done.

## Git

- Write commit messages in English as Conventional Commits: `type(scope): summary`, one line, imperative mood, e.g. `feat(auth): add passkey sign-in`.
