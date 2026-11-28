# Repository Guidelines

> **이 문서는 개요이고, 상세 규칙의 단일 기준은 `CLAUDE.md`다.** 소식지(`src/data/newsletters/`)
> 발행, 회계 데이터(`src/data/accounting.json`), 메일 발송(`scripts/send-mailing.js`) 작업은
> `CLAUDE.md`의 서식·호칭·배포 순서 규칙을 따르지 않으면 조용히 잘못된 결과가 나간다.
> 아래 본문은 `CLAUDE.md`와 어긋나지 않게 유지하되, 충돌하면 `CLAUDE.md`가 우선한다.
> 회계보고 문장 규칙과 "사실 확인 없이 쓰지 말 것"도 `CLAUDE.md`에 있다 — 소식지 회계 단락을
> 쓰기 전에 반드시 확인한다.

## Project Structure & Module Organization
This Next.js App Router repo keeps route code in `src/app`, where each segment (e.g., `gallery`, `videos`, `news`) holds its `page.tsx`, optional loading/error files, and route-specific styles. Reusable UI lives in `src/components` (including `src/components/newsletter/`, the newsletter block renderer), shared types in `src/types`, helpers in `src/utils`, and data files (activities, albums, videos, accounting, newsletters) in `src/data`. Custom fonts are stored in `src/fonts` with display subsets in `public/fonts`, static media in `public/`, and automation scripts in `scripts/`. Keep additional documentation or research artifacts inside `docs/` so runtime bundles stay lean.

## Build, Test, and Development Commands
`npm run dev` starts the hot-reloading dev server on `http://localhost:3000`. `npm run build` compiles an optimized bundle; run it before every PR. `npm run start` serves the last build for staging-style smoke tests. `npm run lint` applies the `eslint-config-next` rule set and should finish clean. `npm test` runs the unit tests in `src/utils/*.test.ts` and `scripts/lib/*.test.js` with `node:test` via `tsx`. `npm run analyze` visualizes route-level bundle weights (`ANALYZE=true next build`). `npm run build:prod` is an alias of `next build` — there is no static export. `npm run convert:gallery` executes `scripts/convert-gallery.js` to convert `public/images/gallery/*.png` files to `.webp` while removing the originals.

Newsletter and mailing operations have their own scripts: `npm run download:news-images`,
`npm run generate:newsletters`, `npm run send:mailing`, `npm run subset:fonts`. See `CLAUDE.md`
for the full publish → deploy → send order; sending before the deploy ships broken images.

## Coding Style & Naming Conventions
Author components in TypeScript with 2-space indents, preferring functional components and early returns. Use PascalCase filenames for components (`LatestActivities.tsx`), camelCase for hooks/utilities, and kebab-case folders for routes below `src/app`. Keep Tailwind utility classes inline in JSX. Tailwind tokens and the `@theme` block live in `src/app/globals.css`, not a JS config file; the few hand-written utilities there (`btn-revolution`, `text-gradient`, `text-gradient-art`, `body.menu-open`) are referenced by error and layout pages, so do not delete them. Run `npm run lint` (or your editor ESLint integration) before committing so formatting-only diffs stay small.

Fonts: `GmarketSansTTF*` (body) and `SFTTF.subset` (headings) load via `next/font/local` in `src/app/layout.tsx`; `Giants-Inline.subset` loads via plain `@font-face` in `globals.css`. The generated font class names are hardcoded in the `@theme` block — if you change how fonts load, update `--font-sans` / `--font-serif` to match.

## Testing Guidelines
Unit tests use `node:test` with `tsx` (e.g. `src/utils/newsletters.test.ts`), not React Testing Library. Add focused `*.test.ts` files alongside the module under test for pure logic — data transforms, validation, rate limiting. For UI changes there is no automated coverage, so manually verify the main flows (`/gallery`, `/videos`, `/news`, `/news/[id]`, contact forms) with `npm run dev`, covering desktop/tablet/mobile widths and light/dark contrast. Document reproduction steps, datasets, and QA notes in the PR description so reviewers can mirror them quickly.

## Commit & Pull Request Guidelines
Follow the conventional style used in `git log` (`feat:`, `fix:`, `chore:`) with short, imperative subjects; localized summaries are fine. Split unrelated work into separate commits and mention any asset migrations (e.g., gallery conversions) to ease deployment audits. Pull requests must include a concise summary, screenshots for visual changes, linked issues, and the results of `npm test`, `npm run lint`, and `npm run build`; call out TODOs or follow-ups explicitly.
