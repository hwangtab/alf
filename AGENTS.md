# Repository Guidelines

> **이 문서는 개요만 담고 있고 일부 내용이 실제와 다르다. 작업 전에 반드시 `CLAUDE.md`를 읽어라.**
> `CLAUDE.md`가 이 저장소의 단일 기준 문서다. 특히 소식지(`src/data/newsletters/`) 발행,
> 회계 데이터(`src/data/accounting.json`), 메일 발송(`scripts/send-mailing.js`) 작업은
> `CLAUDE.md`의 서식·호칭·배포 순서 규칙을 따르지 않으면 조용히 잘못된 결과가 나간다.
>
> 아래 본문의 다음 서술은 낡았다 — `CLAUDE.md`를 신뢰할 것:
> - "Automated testing is not yet wired in" → `npm test`가 `src/utils/*.test.ts`와
>   `scripts/lib/*.test.js`를 `node:test` + `tsx`로 돌린다. React Testing Library는 쓰지 않는다.
> - "`npm run build:prod` adds `next export`" → 그냥 `next build`다. static export는 없다.
> - "`src/app/globals.css` for tokens or layout resets" → Tailwind `@theme` 블록이 여기 있다.
> - `src/components/newsletter/`(블록 렌더러)와 `src/types/newsletter.ts`가 빠져 있다.

## Project Structure & Module Organization
This Next.js App Router repo keeps route code in `src/app`, where each segment (e.g., `gallery`, `videos`, `news`) holds its `page.tsx`, optional loading/error files, and route-specific styles. Reusable UI lives in `src/components`, helpers in `src/utils`, and data files (timelines, copy decks, metadata) in `src/data`. Custom fonts are stored in `src/fonts`, static media in `public/`, and automation scripts such as `convert-gallery.js` in `scripts/`. Keep any additional documentation or research artifacts inside `docs/` so runtime bundles stay lean.

## Build, Test, and Development Commands
`npm run dev` starts the hot-reloading dev server on `http://localhost:3000`. `npm run build` compiles an optimized bundle; run it before every PR. `npm run start` serves the last build for staging-style smoke tests. `npm run lint` applies the `eslint-config-next` rule set and should finish clean. `npm run analyze` visualizes route-level bundle weights, and `npm run build:prod` adds `next export` for static hosting drops. `npm run convert:gallery` executes `scripts/convert-gallery.js` to convert `public/images/gallery/*.png` files to `.webp` while removing the originals.

## Coding Style & Naming Conventions
Author components in TypeScript with 2-space indents, preferring functional components and early returns. Use PascalCase filenames for components (`LatestActivities.tsx`), camelCase for hooks/utilities, and kebab-case folders for routes below `src/app`. Keep Tailwind utility classes inline in JSX and reserve `src/app/globals.css` for tokens or layout resets. Run `npm run lint` (or your editor ESLint integration) before committing so formatting-only diffs stay small.

## Testing Guidelines
Automated testing is not yet wired in, so add focused React Testing Library specs when introducing nontrivial state (store them alongside the component as `ComponentName.test.tsx`). Regardless of tests, manually verify the main flows (`/gallery`, `/videos`, `/news`, contact forms) while running `npm run dev`, covering desktop/tablet/mobile widths and light/dark contrast. Document reproduction steps, datasets, and QA notes in the PR description so reviewers can mirror them quickly.

## Commit & Pull Request Guidelines
Follow the conventional style used in `git log` (`feat:`, `fix:`, `chore:`) with short, imperative subjects; localized summaries are fine. Split unrelated work into separate commits and mention any asset migrations (e.g., gallery conversions) to ease deployment audits. Pull requests must include a concise summary, screenshots for visual changes, linked issues, and the results of `npm run build` plus `npm run lint`; call out TODOs or follow-ups explicitly.
