# Charles X. Morrissey

This repository holds a personal site. The site is a single-page
[Next.js 16](https://nextjs.org/) app compiled to a static export
(`output: 'export'`). [Sanity](https://www.sanity.io/) holds the content. The
build fetches the content and writes it into static HTML. There is no server at
runtime.

- Live site: https://charles-x.com
- Content Studio: https://charlesxmorrissey-site.sanity.studio/

## Requirements

- Node 24. Run `nvm use` to select the version pinned in `.nvmrc`.
- Yarn 4. Corepack installs the version named in `packageManager` in
  `package.json`.

The Sanity Studio in `studio/` is a separate package that uses npm.

## Getting started

```bash
nvm use        # Node 24
yarn           # install dependencies
yarn dev       # dev server on http://localhost:3000
```

### Environment

The build reads content from Sanity with two public variables:

```bash
NEXT_PUBLIC_SANITY_PROJECT_ID=g1wgihy2
NEXT_PUBLIC_SANITY_DATASET=production
```

Copy `.env.example` to `.env.local` and fill in these variables. If the Vercel
CLI is linked to the project, you can run `vercel env pull .env.local` instead.
If the variables are absent, the site uses the content in
`src/constant/index.ts`, and it still builds and runs offline.

## How content works

Site content (name, title, description, social links) is in a `siteSettings`
document in Sanity. The content is not in the code. To change the content, do
these steps:

1. Edit the content in the Studio. Use the hosted URL above, or run the Studio
   locally.
2. Click Publish. The site reads only published content.
3. Redeploy the site. A static export has no live updates, and thus an edit
   appears only after a new build.

Icons and layout stay in code. The CMS holds only the text and the links. See
`.claude/CLAUDE.md` for the full architecture.

## Running the Studio locally

The Studio is a standalone package in `studio/`. It has its own dependencies,
and you deploy it separately from the site.

```bash
npm --prefix studio install      # first time only
npm --prefix studio run dev      # Studio on http://localhost:3333
npm --prefix studio run deploy   # publish to charlesxmorrissey-site.sanity.studio
```

## Scripts

| Command              | What it does                                             |
| -------------------- | -------------------------------------------------------- |
| `yarn dev`           | Next.js dev server (http://localhost:3000)               |
| `yarn build`         | Production build → static export in `out/`               |
| `yarn serve`         | Build, then serve `out/` to smoke-test the static export |
| `yarn lint`          | ESLint + `tsc` type-check + Stylelint                    |
| `yarn format`        | Prettier write                                           |
| `yarn test`          | Vitest (single run)                                      |
| `yarn test:coverage` | Vitest with coverage (run by the pre-commit hook)        |

The Husky pre-commit hook runs `yarn format && yarn lint && yarn test:coverage`.
Fix failures rather than bypassing the hook.

## Deployment

[Vercel](https://vercel.com) hosts the site. The production branch is `main`. A
merge to `main` deploys https://charles-x.com. Every other branch builds a
preview deployment. The Vercel project sets the `NEXT_PUBLIC_SANITY_*` variables
for all environments.
