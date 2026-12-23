# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with
code in this repository.

## Commands

Package manager is **Yarn 4** (see `packageManager` in `package.json`). Node 24
(`.nvmrc`).

- `yarn dev` — Next.js dev server on http://localhost:3000
- `yarn build` — Next.js production build (statically exported to `out/` via
  `output: 'export'`)
- `yarn serve` — build then serve `out/` with `serve` (smoke-test the static
  export)
- `yarn start` — Next.js production server (rarely useful given static export)
- `yarn lint` — runs `eslint .`, then `tsc --project tsconfig.json` (`lint:ts`),
  then `stylelint '**/*.css'` (`lint:styles`). Each is also available as its own
  script.
- `yarn lint:ts:watch` — type-check in watch mode
- `yarn format` — Prettier write across `**/*.{css,html,js,md,mjs,ts,tsx}`
- `yarn test` — Vitest single run (jsdom env, globals enabled)
- `yarn test:watch` — Vitest watch
- `yarn test:coverage` — Vitest with Istanbul coverage (HTML/JSON/text
  reporters)
- Run a single test file: `yarn test src/utils/__tests__/utils.test.tsx`
- Run by test name: `yarn test -t 'partial name'`

The Husky pre-commit hook runs `yarn lint-staged`, whose config
(`.lintstagedrc.mjs`) runs `prettier --write` on staged files and then full
`yarn lint` and `yarn test:coverage`. If a hook fails, fix the underlying issue
rather than bypassing it — never use `--no-verify`.

## Architecture

Single-page personal site built as a **Next.js 16 App Router** project compiled
to a **static export**. The interesting bits:

- **Static export.** `next.config.ts` sets `output: 'export'`, so there is no
  Node server at runtime — everything ships as static HTML/CSS/JS in `out/`.
  Don't introduce Server Actions, dynamic API routes, ISR, or middleware; they
  won't work under static export.
- **React Compiler is on** (`reactCompiler: true` +
  `babel-plugin-react-compiler` + `eslint-plugin-react-compiler`). Don't add
  manual `useMemo`/`useCallback` for compiler-eligible code; let the compiler
  handle it. Lint rule `react-compiler/react-compiler` will flag patterns the
  compiler can't optimize.
- **SVG-as-component is wired twice.** Next/Turbopack uses `@svgr/webpack`
  (configured in `next.config.ts`), and Vitest uses `vite-plugin-svgr`
  (configured in `vite.config.mts`). When importing icons
  (`import Icon from 'assets/icons/foo.svg'`), keep the `ref: true` /
  `titleProp: true` SVGR conventions in mind — both pipelines must stay in sync.
- **Path aliases, not `baseUrl`.** `tsconfig.json` defines `paths` for
  `assets/*`, `components`, `constant`, `sanity`, `types`, `utils`. Always
  import as e.g. `from 'components'` or `from 'utils'`, never via deep relative
  paths into `src/`.
- **Barrel exports.** `src/components/index.ts`, `src/utils/index.ts`,
  `src/constant/index.ts`, `src/types/index.ts` are the public surfaces of each
  folder. Add new exports to the barrel (sorted alphabetically —
  `sort-export-all` enforces this).
- **Component layout convention.** Each component lives in
  `src/components/<Name>/` with `index.tsx`, `<Name>.module.css`, and a
  `__tests__/` directory next to it. Tests follow the same pattern in
  `src/app/__tests__/` and `src/utils/__tests__/`.
- **Random background gradient.** `setBackgroundHue` in `src/utils/index.ts`
  writes a single random `--hue-seed` angle on the `main` element via a ref
  callback in `HomePage`. The six gradient stops are derived from it entirely in
  CSS (`hsl(calc(var(--hue) + Ndeg) …)` in `HomePage.module.css`); `globals.css`
  registers `@property --hue` (typed `<angle>` with a pre-JS fallback) and the
  `hue-cycle` keyframes rotate the palette continuously from the seed
  (`seed → seed + 360deg`). A `prefers-reduced-motion` guard freezes the
  animation at the seed palette.
- **Random background.** `Backdrop` (`src/components/Backdrop/`) renders the
  markup for one poster background, `smoke`. An inline script directly after the
  backdrop element runs before first paint. It sets `data-bg` to `smoke` or to
  `current` (the hue gradient above), at random. `?bg=<name>` forces one. CSS
  shows the scene that matches `data-bg`. When `data-bg` is not `current`,
  `HomePage.module.css` turns off the gradient and the `mix-blend-mode` on the
  content. The art must not sit behind the text. The plume rules in
  `Backdrop.module.css` keep it clear of the text block. Each billow has an
  inline `transform` that equals the first pose of its animation
  (`billowMotion.ts`). During page load, Chrome can draw a billow for one or two
  frames without its animation, and that transform makes those frames look the
  same. `billowMotion.ts` holds a copy of the `billow-drift` keyframes. Change
  both together.
- **Dot effect (`DotName`).** `src/components/DotName/` draws text and icons as
  particles on a canvas. `dotType.ts` holds the renderer. The `block` variant
  draws the name as block letters from the glyph map in `ansiShadow.ts`, and it
  is always drawn on the canvas. The block name fades in with the smoke plume.
  The renderer draws that fade with `globalAlpha`. Do not use a CSS opacity
  animation on the canvas: on iOS the letters are soft during the animation and
  then move. The default `dots` variant plays a fly-in, and then it shows the
  real text or icon again. During the fly-in, each dot that reaches home changes
  into its piece of the real text. The canvas then shows the same picture as the
  real text, so the change to the real text is not visible. The renderer draws
  that copy of the text on a canvas inside the document, because a canvas
  outside the document ignores `-webkit-font-smoothing` and draws heavier text.
  It reads the baseline from the page, not from font metrics, and it draws each
  line of text in one call. All the dots that are home are one path, filled once
  with that copy as a pattern. Do not draw one image for each dot: on an iPhone
  that fell to one frame per second. Near the pointer, it cuts a hole in the
  real text with a CSS mask and draws dots only inside that hole. The real text,
  heading and links always stay in the DOM. Do not move them into the canvas.
- **No text flash on load.** The inline script in `Backdrop` also sets `data-js`
  on the backdrop element. While `data-js` is present and a `DotName` is not
  mounted, its plain text is hidden. If the renderer does not mount, the text
  shows after 4 seconds. With JavaScript off, the text shows at once. If you
  move or remove that script, make sure that both behaviors still work.
- **Sanity CMS (build-time only).** Site content (name, title, description,
  social links) lives in a `siteSettings` singleton in Sanity. `src/sanity/`
  holds a read-only `@sanity/client` and `getSiteContent()`, which `page.tsx`
  (async Server Component) and `layout.tsx` (`generateMetadata`) await at
  **build time** — the result is baked into the static export. When the
  `NEXT_PUBLIC_SANITY_PROJECT_ID` / `NEXT_PUBLIC_SANITY_DATASET` env vars are
  absent (or the fetch fails), `getSiteContent()` falls back to
  `FALLBACK_CONTENT` in `src/constant/index.ts`, so the build always works
  offline. Icons stay in code: each link's `platform` enum
  (`github`/`linkedin`/`email`) maps to a local SVG via `SOCIAL_ICONS`.
  **Editing content requires a rebuild/redeploy** — there is no ISR/live update
  under static export. Copy `.env.example` to `.env.local` for live content.
- **Sanity Studio.** The editing UI is a standalone package in `studio/` (its
  own `package.json`, npm-managed, excluded from root eslint/tsc/prettier). Run
  `npm --prefix studio run dev` for the local Studio, or
  `npm --prefix studio run deploy` to publish to
  `https://charlesxmorrissey-site.sanity.studio/`. The Next app never imports
  from `studio/`; it only reads published content over the API.

## Conventions enforced by lint

The ESLint config (`eslint.config.ts`) is opinionated and many rules are
`error`. Notable ones to write code against from the start:

- `sort-keys`, `sort-destructure-keys`, `react/jsx-sort-props`,
  `sort-export-all` — keys, destructured names, JSX props, and barrel exports
  must be alphabetical.
- `prefer-arrow/prefer-arrow-functions` (warn) and `arrow-body-style: as-needed`
  — components and helpers are written as arrow functions with implicit returns
  where possible (see `src/app/page.tsx`).
- `padding-line-between-statements` — blank line required after a block of
  `const`/`let`/`var` declarations before any other statement.
- `no-console` allows only `warn` and `error`.
- `unused-imports/no-unused-imports` and `@typescript-eslint/no-unused-vars` are
  `error` — leftover imports/vars will fail lint.
- Prettier config (`.prettierrc.mjs`): no semicolons, single quotes,
  single-quote JSX, sorted imports via `@ianvs/prettier-plugin-sort-imports`
  (react → builtins → third-party → blank → types → blank → relative).

## Testing notes

- Vitest runs in `jsdom` with `globals: true`, so `describe`/`it`/`expect`/`vi`
  are global — no imports needed. `@testing-library/jest-dom/vitest` matchers
  and `cleanup()` after each test are wired in `vitest-setup.ts`.
- `next/font/google`'s `Inter` is mocked globally in `vitest-setup.ts` to avoid
  network/font work in tests.
- Coverage is tracked via Istanbul over `src/**/*.ts?(x)`; the pre-commit hook
  runs the coverage variant, so test failures or coverage regressions block
  commits.
- `dotType.test.ts` uses a fake canvas context, a fake `ResizeObserver`, and
  fake animation frames. It tests the `data-dots` states (`on`, `hole`, `rest`),
  not the pixels. Look at visual changes in a browser.
- The `Backdrop` pick script runs in the jsdom page realm, so a test cannot mock
  `Math.random` for it. The tests run the script many times and examine the
  results.
- Browser test tools that write files into the repo (for example
  `.playwright-mcp/`) make `next dev` reload the page during a test. Run browser
  checks against a static build (`yarn build`, then serve `out/`).

## Agent skills

### Issue tracker

Issues live as local markdown files under `.scratch/<feature>/` in this repo.
See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary — needs-triage, needs-info, ready-for-agent, ready-for-human,
wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `CONTEXT.md` + `docs/adr/` at the repo root. See
`docs/agents/domain.md`.

## Resume extras

The `/resume` command runs these steps at the start of a session.

1. Count the open Dependabot alerts on this repo:
   `gh api "repos/{owner}/{repo}/dependabot/alerts?state=open&per_page=100"`. In
   the report, give the count. For each alert, name the package, the lockfile
   (`yarn.lock` or `studio/package-lock.json`) and the fix version. If the count
   is 0, say so in one line. If the call fails, say that in the report and
   continue.
2. If the fix version is inside the range that the lockfile already uses, offer
   to fix the alert with `yarn up -R <pkg>` (in `studio/`:
   `npm --prefix studio update <pkg>`). Add a `resolutions` or `overrides` pin
   only when the fix version is outside that range.

## Learned rules

Repo-local patterns graduated from the knowledge base. Entries carry provenance.

- A lockfile-only commit (package.json + yarn.lock) matches none of
  lint-staged's file globs, so the pre-commit hook silently runs zero checks —
  run the full lint/test commands manually before pushing dependency-only
  commits
  <!-- akt: lint-staged-lockfile-only-commit-skips-checks | 5 hits | charlesxmorrissey.vercel/2026-08-14-dependabot-51-alert-sweep-stale-resolutions-pins-were-downgrading-direct-deps, charlesxmorrissey.vercel/2026-10-04-dependabot-25-alert-sweep-undici-ip-address-markdown-it-dompurify-pins-refreshed, charlesxmorrissey.vercel/2026-10-10-in-range-dep-bump-to-next-16-4-merged-then-five-new-dependabot-alerts-pinned-in-a-second-pr -->
- After bumping a direct dep in a repo with a resolutions/overrides block, grep
  that block for the same package and verify with yarn why/npm ls — a stale pin
  silently wins over package.json, so the bump changes nothing at install time
  <!-- akt: resolutions-pin-shadows-direct-dep-bump | 9 hits | charlesxmorrissey.vercel/2026-08-14-dependabot-51-alert-sweep-stale-resolutions-pins-were-downgrading-direct-deps, charlesxmorrissey.vercel/2026-10-24-dependabot-8-alert-sweep-vite-8-2-4-root-vite-7-3-7-and-markdown-it-14-3-3-in-studio -->
- A Yarn resolutions key with a range (pkg@^5.0.2) only rewrites dependencies
  declared with exactly that range — other descriptors (^5.0.8) keep their old
  lock entry after install, so a 'bumped' pin can leave the vulnerable copy in
  place; after bumping, grep yarn.lock for every descriptor of the package and
  run yarn dedupe <pkg> to fold stragglers
  <!-- akt: yarn-scoped-resolution-key-misses-other-descriptors | 3 hits | charlesxmorrissey.vercel/2026-10-04-dependabot-25-alert-sweep-undici-ip-address-markdown-it-dompurify-pins-refreshed, charlesxmorrissey.vercel/2026-10-10-in-range-dep-bump-to-next-16-4-merged-then-five-new-dependabot-alerts-pinned-in-a-second-pr, charlesxmorrissey.vercel/2026-11-08-in-range-dep-bump-pr-51-then-minimatch-11-pins-pr-52-vite-pin-shadowed-again-glob-14-pin-pulled-in-a-new-advisory -->
- Before handing the user a gh pr merge line on a branch-protected repo, run gh
  pr checks <n> --watch until mergeStateStatus is CLEAN — a still-pending
  required check (e.g. the Vercel preview) makes the merge fail with 'base
  branch policy prohibits the merge', which reads like a permissions problem
  <!-- akt: wait-for-required-checks-before-handing-over-merge | 3 hits | charlesxmorrissey.vercel/2026-11-08-in-range-dep-bump-pr-51-then-minimatch-11-pins-pr-52-vite-pin-shadowed-again-glob-14-pin-pulled-in-a-new-advisory, charlesxmorrissey.vercel/2026-12-10-in-range-bump-of-five-packages-as-pr-72-vite-pin-shadowed-the-bump-again -->
