# Skill Registry — somme

**Delegator use only.** Any agent that launches sub-agents reads this registry to resolve compact rules, then injects them directly into sub-agent prompts. Sub-agents do NOT read this registry or individual SKILL.md files.

See `_shared/skill-resolver.md` for the full resolution protocol.

## User Skills

| Trigger | Skill | Path |
|---------|-------|------|
| Go tests, Bubbletea TUI testing | go-testing | `~/.config/opencode/skills/go-testing/SKILL.md` |
| Creating GitHub issues, bug reports, features | issue-creation | `~/.config/opencode/skills/issue-creation/SKILL.md` |
| "judgment day", "dual review", "doble review", "juzgar" | judgment-day | `~/.config/opencode/skills/judgment-day/SKILL.md` |
| Create new AI agent skills | skill-creator | `~/.config/opencode/skills/skill-creator/SKILL.md` |

## Project Skills

| Trigger | Skill | Path |
|---------|-------|------|
| Next.js 16, React 19, App Router, RSC boundaries | next-best-practices | `.agents/skills/next-best-practices/SKILL.md` |
| Prisma 6.x queries, migrations, schema design | prisma-expert | `.agents/skills/prisma-expert/SKILL.md` |
| Web automation, Playwright e2e testing | webapp-testing | `.agents/skills/webapp-testing/SKILL.md` |
| UI design, components, color palettes, accessibility | ui-ux-pro-max | `.agents/skills/ui-ux-pro-max/SKILL.md` |
| CAPA investigation, root cause analysis, 5-Why | capa-officer | `.agents/skills/capa-officer/SKILL.md` |
| Mobile/Capacitor app development | capacitor-best-practices | `.agents/skills/capacitor-best-practices/SKILL.md` |
| Next.js 16 caching, PPR, cacheLife, cacheTag | next-cache-components | `.agents/skills/next-cache-components/SKILL.md` |

## Compact Rules

Pre-digested rules per skill. Delegators copy matching blocks into sub-agent prompts as `## Project Standards (auto-resolved)`.

### next-best-practices
- Server Components by default — add `'use client'` only for interactivity, hooks, or browser APIs
- Use App Router file conventions: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`
- Route handlers in `app/api/.../route.ts` — export named HTTP methods (GET, POST, etc.)
- Prefer `fetch` with cache options over manual data fetching — leverage Next.js caching
- Metadata: export `metadata` object or `generateMetadata()` from page/layout — no `<Head>` component
- Error boundaries: use `error.tsx` with `'use client'` and `useEffect` for recovery
- Image optimization: use `next/image` with defined width/height or `fill` + parent container
- Font optimization: use `next/font` — eliminates layout shift, self-hosts automatically

### prisma-expert
- Schema: use `@@map` for table names, `@map` for column names — keep JS naming camelCase
- Relations: always define bidirectional relations with explicit `@relation` names for multiple paths
- Indexes: use `@@index` for compound queries, `@@unique` for natural unique constraints
- Migrations: `prisma migrate dev` for dev, `prisma migrate deploy` for production — never push in prod
- Soft deletes: prefer `status` or `active` boolean fields over `@deleted` — project uses soft deletes
- UUIDs: all models use `@id @default(uuid())` — no auto-increment integers
- JSON fields: use `Json?` type for flexible metadata — query with `path` filters
- Seed data: use `prisma/seed.ts` with `prisma.$transaction` for referential integrity

### webapp-testing
- Use Playwright for e2e — test against running dev server at `http://localhost:8000`
- Configure via `playwright.config.ts` — chromium only for speed, trace on first retry
- Server lifecycle: use `scripts/with_server.py` helper for server management in test scripts
- Always run `--help` on helper scripts first before customizing
- Screenshot on failure, HTML reporter at `playwright-report.html`
- Base URL: `http://localhost:8000` — matches `pnpm dev -p 8000`

### ui-ux-pro-max
- 50+ design styles available: glassmorphism, minimalism, bento grid, dark mode, etc.
- 21 color palettes, 50 font pairings, 20 chart types across 9 stacks
- Supports React, Next.js, Vue, Svelte, TailwindCSS, shadcn/ui
- Apply accessibility guidelines: contrast ratios, focus states, ARIA labels
- Use shadcn/ui patterns — project already uses Radix UI + TailwindCSS + CVA
- Prefer consistent spacing scale (Tailwind default: 0.25rem increments)

### capa-officer
- CAPA workflow: problem identification → root cause analysis → corrective action → effectiveness check
- Root cause tools: 5-Why analysis, fishbone/Ishikawa diagrams, fault tree analysis
- Corrective actions must be SMART: Specific, Measurable, Achievable, Relevant, Time-bound
- Effectiveness verification: define metrics BEFORE implementing corrective action
- Track CAPA lifecycle: open → investigation → action plan → implementation → verification → closure
- Use for quality investigations, nonconformance, recurring bug analysis

### capacitor-best-practices
- Project structure: separate `app/`, `src/`, `plugins/` — keep web and native code isolated
- Plugin usage: prefer official Capacitor plugins, community plugins as fallback
- Performance: lazy-load native features, minimize bridge calls, batch operations
- Security: validate all native-to-web communication, sanitize file paths, use HTTPS
- Deployment: always sync before build (`npx cap sync`), test on real devices not just emulators
- iOS: configure Info.plist permissions, Android: update AndroidManifest.xml

### next-cache-components
- Next.js 16+ Cache Components enable Partial Prerendering (PPR)
- Use `'use cache'` directive at top of file to mark as cacheable component
- `cacheLife()` and `cacheTag()` for fine-grained cache invalidation
- `updateTag()` to invalidate cached content when data changes
- Mix static, cached, and dynamic content in a single route with PPR
- Configure in `next.config.ts` with `experimental: { ppr: true }`

### go-testing
- Table-driven tests: define struct with name, input, expected, wantErr — loop with t.Run()
- Bubbletea TUI: test Model.Update() directly with tea.KeyMsg for state transitions
- Teatest: use `teatest.NewTestModel()` for interactive flow testing with `WaitFinished()`
- Golden files: compare output against saved `.golden` files in `testdata/` — use `-update` flag
- Mock system dependencies via interfaces — never test against real filesystem in unit tests
- Use `t.TempDir()` for file operation tests — auto-cleanup

## Project Conventions

| File | Path | Notes |
|------|------|-------|
| ESLint config | `eslint.config.mjs` | CA dependency rules enforced per layer |
| TypeScript config | `tsconfig.json` | strict mode, path alias `@/*` → root |
| Vitest config | `vitest.config.ts` | jsdom env, test/setup.ts mocks |
| Playwright config | `playwright.config.ts` | chromium, localhost:8000 |
| Next config | `next.config.mjs` | PWA, unoptimized images, compress |
| Prisma schema | `prisma/schema.prisma` | PostgreSQL, 30+ models, UUIDs |
| pnpm workspace | `pnpm-workspace.yaml` | ignored built dependencies |

Read the convention files listed above for project-specific patterns and rules. All referenced paths have been extracted — no need to read index files to discover more.
