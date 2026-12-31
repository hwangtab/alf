# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Art Liberation Front (예술해방전선) is a Next.js-based Korean art activism website. This is a cultural/artistic organization's website featuring galleries, albums, activities, and news content.

## Development Commands

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
- `npm test` - Run unit tests (`src/utils/*.test.ts` + `scripts/lib/*.test.js`, node:test via tsx)
- `npm run analyze` - Analyze bundle size with ANALYZE=true
- `npm run build:prod` - Alias of `next build` (kept for older docs; just use `npm run build`)

Before committing, the useful gate is `npm test && npm run lint && npx tsc --noEmit && npm run build`.

`.npmrc` hardens installs against npm worm attacks: `ignore-scripts=true` (no postinstall/binding.gyp),
`min-release-age=7` (versions younger than 7 days are not resolved), `allow-git=none`. The build and
`sharp` work without install scripts. For an urgent security patch, override per command:
`npm install next@<ver> --min-release-age=0`. Do not remove these settings to make an install "just work".

## Architecture

### Tech Stack
- **Framework**: Next.js 15 with App Router (React 18)
- **Styling**: TailwindCSS 4.x (config lives in `@theme` inside `globals.css`, not a JS config file)
- **Language**: TypeScript with strict mode
- **UI Libraries**: `yet-another-react-lightbox` (gallery), `react-intersection-observer` (infinite scroll)
- **Analytics**: Vercel Analytics (`<Analytics />` in `src/app/layout.tsx`)
- **Email**: Resend (`resend` npm package, `RESEND_API_KEY` in `.env.local`)
- **Scraping/부가**: `cheerio` (newsletter import scripts), `sharp` (image conversion)

There is no Framer Motion, FSLightbox, or React Icons in this project — animations are plain CSS
(`globals.css`) and icons are inline SVG.

### Project Structure
```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes (activities)
│   ├── error.tsx          # Route-level error boundary
│   ├── global-error.tsx   # Root-layout error boundary
│   └── globals.css        # Global styles + Tailwind @theme
├── components/
│   ├── home/              # Homepage components
│   ├── layout/            # Header, Footer, MobileMenu
│   ├── guide/             # Guide table of contents
│   ├── newsletter/        # Newsletter block renderer
│   └── ui/                # Reusable UI components (Card, Button, ...)
├── data/                  # JSON data files + navigation
├── types/                 # Shared types (newsletter)
└── utils/                 # Utility functions (+ colocated *.test.ts)

scripts/
└── lib/                   # Shared script helpers (csv.js + tests)
```

### Key Components
- **Layout**: Header with navigation, Footer. (A `NoiseBackground` overlay used to sit behind the
  content, but `mix-blend-mode: overlay` on a black backdrop always yields black — it was pixel-for-pixel
  invisible and was removed. A visible texture would need a different blend mode; that is a design change.)
- **Home**: HeroSection with Giants-Inline font, LatestActivities
- **Gallery**: `yet-another-react-lightbox` over hundreds of webp images

Navigation is defined once in `src/data/navigation.ts` and consumed by Header, MobileMenu, and Footer.
Do not re-declare link lists inline — that is how `/videos` silently went missing from the footer.

### Fonts & Assets
- `src/fonts/GmarketSansTTFLight.woff2` → body (`--font-sans`), loaded via `next/font/local`
- `src/fonts/SFTTF.woff2` (SF_HambakSnow) → headings (`--font-serif`), via `next/font/local`
- `public/fonts/Giants-Inline.woff2` → hero title, plain `@font-face` in `globals.css`

Only these three font files are kept; unreferenced TTF originals were removed to keep clones and
deployments small. `globals.css` hardcodes next/font's generated class names in `@theme` — if font
loading is changed there, update `--font-sans` / `--font-serif` to match.

- Images: Extensive webp gallery (~1,700 images), converted with Sharp

### Data Management
- Static JSON files in `src/data/` for activities, albums, newsletters, videos
- Gallery alt-texts managed separately in `gallery-alt-texts.json`
- Navigation structure defined in `navigation.ts`

### Performance Optimizations
- Fonts deliberately **not** preloaded (`preload: false`) — LCP measurements showed preloading the
  body fonts competed with the hero. `Giants-Inline` uses `font-display: optional` for the same reason.
  Re-enabling either has regressed LCP before; measure before changing.
- Image optimization with Sharp, WebP everywhere
- Bundle analysis available (`npm run analyze`)

### Internationalization
- Korean language (ko_KR locale)
- SEO optimized with Korean keywords
- Naver site verification included

## Development Notes

- Path alias `@/*` maps to `./src/*`
- The gallery page reads `public/images/gallery` with `fs.readdirSync` at build time — there is no
  `/api/gallery` route. API routes are only `activities`.
- Deployed on Vercel as a normal server build. There is **no** static export and no custom image
  loader; `next/image` optimization is on.
- Per-route metadata lives in each route's `layout.tsx`. (`activities` is the one exception — it
  re-exports from `activities/metadata.ts`.)
- TailwindCSS custom colors are declared in the `@theme` block of `globals.css`, which generates the
  `text-primary-red` style utilities. A few hand-written utilities (`btn-revolution`, `text-gradient`,
  `text-gradient-art`, `body.menu-open`) also live there — they are referenced from
  `error.tsx`, `not-found.tsx`, `HeroSection`, `Footer`, and `MobileMenu`, so deleting them silently
  breaks those pages' styling rather than raising an error.
- Rate limiting: `src/utils/rate-limit.ts` is an in-memory sliding-window helper (per instance, so a
  deterrent, not a hard guarantee). Any new route that sends mail should use it.

## Email System (Resend)

All outbound email uses [Resend](https://resend.com). Requires `RESEND_API_KEY` in `.env.local`. The website has no email-sending API routes; the only sender is `scripts/send-mailing.js` (default sender `예술해방전선 <noreply@alf.seoul.kr>`).

There is no newsletter subscription route. `/api/newsletter` and its `NewsletterSignup` form were both
removed: the form had already been deleted as dead code, leaving an endpoint that anyone could use to
send mail from `noreply@alf.seoul.kr` to arbitrary addresses — a risk to the sending-domain reputation
that the monthly 활동 보고 mailing depends on. To bring subscriptions back, recover the route and the
`welcomeEmail`/`notifyEmail` templates from commit `0996958` and **add a form that actually calls it**.
Note that subscribing never added anyone to `private/members.csv` — it only emailed the org inbox, so
a human still had to copy the address over by hand.

## Supporter Membership System

`/support` page (`src/app/support/page.tsx`) no longer has a form. It explains the monthly subscription and links out to the Studio Nol artist page (`https://studionol.co.kr/ko/artists/art-liberation-front`), where Studio Nol is the seller and collects card billing through Toss Payments. **No payment or personal data touches this site.**

The old CMS signup form, `/api/support`, its email templates, `src/utils/support-validation.ts` and
`src/utils/email-config.ts` were removed when billing moved to Studio Nol. Old news/issues may still
refer to "CMS 정기후원"; those are historical and stay untouched.

### Supporter Sync from Studio Nol

Studio Nol owns the subscription data (name, email, phone, tier amount, status, billing day, signup
date). The Studio repo exposes a read-only, bearer-authenticated API for the `art-liberation-front`
artist; `scripts/sync-supporters.js` pulls it and upserts `private/members.csv` by email. Run it
before the monthly mailing (`npm run sync:supporters`), not on a schedule — there is no polling and no
webhook. Requires `STUDIO_SYNC_URL` and `STUDIO_SYNC_SECRET` in `.env.local`. It only updates
subscription status/amount columns and never overwrites manually managed columns (출금일, 은행, 계좌번호, 예금주).

## Private Member DB & Mailing Tool

⚠️ `private/` is in `.gitignore`. This folder contains PII. **Never commit anything from `private/`.**

- `private/members.csv` — UTF-8 BOM CSV, 13 columns: 이름, 이메일, 연락처, 생년월일, 월후원금액, 출금일, 은행, 계좌번호, 예금주, CMS등록상태, CMS등록일, 가입일, 비고. Managed manually (Excel/Numbers/Google Sheets).
- `scripts/build-members-db.js` — **최초 부트스트랩 전용.** Stibee export (`private/stibee-source.csv`)에서
  이름·이메일만 뽑아 `private/members.csv`를 만든다. 나머지 11열은 빈 칸으로 채우므로, 손으로 입력한
  계좌·CMS 정보가 있으면 전부 사라진다. 그래서 출력 파일이 이미 있으면 실행을 거부한다
  (`--force`를 주면 `.bak` 백업 후 진행). 출력 경로는 `private/` 안으로 제한된다 — 그 밖은 `.gitignore`
  보호를 받지 못해 PII가 저장소에 올라갈 수 있다. 신규 구독자는 손으로 추가하는 편이 안전하다.
- `scripts/lib/csv.js` — `build-members-db.js`와 `send-mailing.js`가 함께 쓰는 CSV 파서. 따옴표 안의
  개행·쉼표를 보존한다. 두 스크립트가 같은 파일을 읽으므로 파서를 각자 두면 "DB엔 있는데 발송에서 빠지는"
  회원이 생긴다. 반드시 여기만 고칠 것.

### Monthly Mailing Workflow

After writing a new 활동 보고 (add `src/data/newsletters/{id}.json` + entry in `src/data/newsletters.json`):

```bash
# 1. Preview (no send) — generates private/preview-{id}.html
node scripts/send-mailing.js <id>

# 2. Test send to yourself
node scripts/send-mailing.js <id> --test you@example.com

# 3. Send to all members (prompts "보내기" confirmation)
node scripts/send-mailing.js <id> --send
# or: npm run send:mailing -- <id> --send
```

`scripts/send-mailing.js` renders all newsletter blocks (heading/paragraph/image/link/ledger/video) as branded HTML email, reads recipients from `private/members.csv`, and sends individually via Resend (600ms throttle between sends). Accounting data for `ledger` blocks comes from `src/data/accounting.json`. Duplicate addresses are dropped case-insensitively.

⚠️ 발송에는 재개(resume) 기록이 없다. 중간에 중단하고 다시 `--send`하면 이미 받은 사람에게 또 간다.
중단됐다면 콘솔의 진행 로그를 보고 남은 대상만 따로 처리할 것.

## Newsletter Data Structure

- `src/data/newsletters.json` — metadata array: `{ id, title, publishDate, summary, link, highlights[], thumbnail }`
- `src/data/newsletters/{id}.json` — block array. Block types:
  - `{ type: 'heading', level: 2|3, text }`
  - `{ type: 'paragraph', text }`
  - `{ type: 'image', src, alt }` — `src` is a relative path like `/images/news/{id}/*.webp`
  - `{ type: 'link', text, href }`
  - `{ type: 'ledger', month }` — month key like `"2024-03"`, looked up in `src/data/accounting.json`
  - `{ type: 'video', url, title }` — YouTube 영상 임베드. `url`은 유튜브 전체 URL 또는 단축 URL(`youtu.be/...`)
- `src/data/newsletterContent.ts` — imports all JSONs, exports `newsletterContent` record and `migratedIds`
- `src/data/accounting.json` — keyed by `"YYYY-MM"`, each entry: `{ income[], expense[], totalIncome, totalExpense, net, prevBalance, currentBalance }`

To add a new newsletter to the site: add `{id}.json`, add entry to `newsletters.json`, add import + entry to `newsletterContent.ts`.

### Newsletter Block JSON 서식 (50호 기준, 반드시 준수)

**구조 순서 및 heading level 규칙 — 어기면 안 됨:**

1. **인사말** — heading 없이 paragraph 블록들로 시작. 첫 블록은 `"존경하는 예술해방전선 회원 및 투쟁동지 여러분께"` 단독 단락. 이후 각 단락은 별도 paragraph 블록 (줄바꿈 `\n` 사용 금지, 단락마다 쪼갤 것).
2. **활동 섹션들** — **`level: 2` heading** → image(들) → paragraph(들) → video(있으면) → link(있으면). 섹션 내 소제목이 있을 경우에만 `level: 3` 사용.
3. **회계보고** — **`level: 2` heading** (`"N월 회계보고"`) → ledger 블록 → (선택) `level: 3` 소제목 → 설명 paragraph 2~3개.

**금지 패턴:**
- 인사말에 heading 붙이는 것
- 여러 단락을 `\n`으로 이어붙여 하나의 paragraph 블록으로 만드는 것
- 활동 섹션에 level 3 heading 사용 (53호는 비표준 예외)
- 회계보고에 ledger만 두고 설명 paragraph 생략
- 활동 섹션을 이미지 없이 시작하는 것, `link` 블록을 섹션 중간에 끼우는 것 (버튼은 섹션 맨 끝에만, 여러 개면 중요한 것부터)
- 문장에서 사람 이름을 "님" 없이 쓰는 것 ("남수가" ✗ → "남수 님이" ✓). 출연자 명단을 쉼표로 나열한 곳과 팀명은 예외로 지내 왔으나, 이름이 주어·목적어로 나오는 문장은 반드시 "님"을 붙인다.

### 회계보고 문장 규칙

회계보고는 **숫자와 감사**만 적는다. 해석·논평·자책을 붙이지 않는다.

**골격 (4단락, 그대로 따른다):**

1. `지난 N월 한 달 동안 동지 여러분께서 보내주신 정기후원은 모두 XX,XXX원이었습니다.`
2. `지출은 [accounting.json에 적힌 항목과 금액]이었습니다.` (수입원·지출 항목과 숫자는 `src/data/accounting.json`이 정본이다.)
3. `N월 한 달 동안 수입 XX,XXX원에서 지출 XX,XXX원을 뺀 XX,XXX원이 더해져, 전월 잔액 XXX,XXX원에서 현재 잔액 XXX,XXX원이 되었습니다.`
4. `N월에도 활동 지출은 없었습니다. 보내주신 마음에 감사드립니다. 늘 함께해 주셔서 고맙습니다.`

수입원이 스튜디오 놀 구독료로 바뀐 뒤에도 정산 비율·플랫폼 수수료 같은 설명은 적지 않는다.
스튜디오 놀은 같은 운영 주체의 사업체이므로, 장부에 실제로 들어온 숫자만 적으면 된다.

**금지 — 실제로 지적받은 것들:**

- 수입이 적다는 사실을 해설하는 것: "10월 수입은 이 정기후원이 전부였습니다", "한 달에 들어오는 돈이 이만큼입니다", "그마저도 늘지 않고 그대로입니다" → 작은 돈을 나무라는 시비로 읽힌다. **숫자만 적으면 된다.**
- 수수료를 비율로 말하는 것: "후원금의 절반을 넘습니다" → 수수료는 정액이거나 정산 방식이 따로 있는 돈이다. 비율로 적으면 수입이 작을 때 수수료가 후원금을 잠식하는 것처럼 읽히게 만든다. 왜곡이다.
- 반복을 미담으로 포장하는 것: "같은 분들이 한 달도 거르지 않고 보내주고 계신다는 뜻입니다" → 사실이 아니다.
- 자책·다짐: "부끄러운 숫자입니다만", "자랑할 일은 아닙니다", "허투루 쓰지 않겠습니다", "최소한의 예의"
- 지출 없는 이유를 변명처럼 붙이는 것: "차비와 밥값은 동지들이 각자 감당했습니다" → "활동 지출은 없었습니다"로 충분하다.

### 사실 확인 없이 쓰지 말 것

구글 독스 원고와 출처 페이지에 없는 **사실**을 문장으로 만들지 않는다.

- **없는 인과**: 앨범과 후원을 연결한 "늘 보내주시는 마음이 있었기에 이 앨범이 나올 수 있었습니다" → 김동산 님과 밴드가 만든 앨범이고 예술해방전선 후원금이 들어간 작업이 아니다.
- **없는 운영 규칙**: "좌석이 넉넉하지 않아 먼저 답을 주신 순서로 자리를 잡겠습니다" → 확인되지 않은 운영 방식. 초대는 감사와 회신 요청만 담는다.

원칙: **일어난 일·일어날 일·조건**을 지어내지 않는다. 반면 장면을 살리는 서술("큰 무대도 조명도 없는 광장에서, 선 사람들끼리 목소리를 맞추는 자리입니다")이나 표현을 다듬는 것("산황산에 사는 김서현 어린이")은 문제가 아니다.

**소식지의 틀은 고정이다.** 새 호는 직전 두세 호의 블록 순서(`I p p … V L` / `G p p p`)를 그대로 따라 만든다.
모든 메일은 **정사각 로고 이미지**(`public/images/gallery/예술해방전선로고정사각.webp`, 스티비 시절부터
이어온 것)로 시작한다. 헤더는 로고를 왼쪽 끝에 붙이고(140px, 여백·둥근 모서리 없음) 로고 오른쪽 변과 같은
빨강(`#d62010`) 띠를 이어 붙인 한 덩어리다. 로고를 따로 띄우면 밋밋해 보이니 그렇게 하지 말 것. 로고는
`send-mailing.js`의 `LOGO_URL`로 넣으며 발송 전 이미지 검사 대상에도 포함된다 — 템플릿을 고칠 때 빠뜨리지 말 것. 이 셸(로고·헤더·본문·푸터)은
요청 없이 바꾸거나 바꾸자고 제안하지 않는다. 틀과 다르게 해야 할 이유가 생기면 고치기 전에 이유와 함께
먼저 묻는다.

**예시 골격:**
```json
[
  { "type": "paragraph", "text": "존경하는 예술해방전선 회원 및 투쟁동지 여러분께" },
  { "type": "paragraph", "text": "계절 인사..." },
  { "type": "paragraph", "text": "활동 예고 및 마무리 인사. 함께 연대하며, 예술해방전선 드림" },

  { "type": "heading", "level": 2, "text": "섹션 제목" },
  { "type": "image", "src": "/images/news/{id}/01.webp", "alt": "설명" },
  { "type": "paragraph", "text": "단락 1" },
  { "type": "paragraph", "text": "단락 2" },
  { "type": "video", "url": "https://youtu.be/...", "title": "영상 제목" },
  { "type": "link", "text": "링크 텍스트", "href": "https://..." },

  { "type": "heading", "level": 2, "text": "N월 회계보고" },
  { "type": "ledger", "month": "YYYY-MM" },
  { "type": "paragraph", "text": "수입 설명..." },
  { "type": "paragraph", "text": "지출 설명..." },
  { "type": "paragraph", "text": "잔액 현황 및 감사 인사." }
]
```

## Full Newsletter Publishing Workflow (Google Docs → Deploy → Mailing)

When the user provides a Google Docs share link for a new 활동 보고:

1. **Read Google Docs** — the doc must be shared as "링크가 있는 모든 사용자 보기" (anyone with the link can view). Export it as docx and extract text + images:
   ```bash
   node scripts/fetch-google-doc.js "<구글 독스 링크 또는 문서 ID>"
   # prints headings/paragraphs/links/images in document order
   # copies embedded images to private/gdoc-import/{docId}/images/ (gitignored)
   ```
   Google Docs has no per-image public URL, so images cannot be downloaded directly like Notion's. If the script gets a Google login page, ask the user to open link sharing (or send a docx export) instead of retrying.
2. **Convert images to WebP** — pass the extracted image paths (or any external image URLs) to the same script:
   ```bash
   node scripts/download-newsletter-images.js <id> "private/gdoc-import/{docId}/images/image1.png" ...
   # saves to public/images/news/{id}/01.webp, 02.webp, ...
   # prints relative paths for use in block JSON
   ```
3. **Build block JSON** — convert the doc content to `src/data/newsletters/{id}.json` block format (heading/paragraph/image/link/ledger). Google Docs inline formatting (bold, color) has no block equivalent and is dropped; only H2 sections, paragraphs, images, and links map over. Enrich text as needed.
4. **Register newsletter** — add entry to `src/data/newsletters.json` (id, title, publishDate, summary, highlights[], thumbnail=first image path). Add import + entry to `src/data/newsletterContent.ts`.
5. **Deploy** — `git add`, commit, push → Vercel deploys automatically.
6. **Send mailing** — `node scripts/send-mailing.js <id> --send`

> 🚨 **5번(배포)을 반드시 6번(발송)보다 먼저 하십시오.** 메일 본문의 `<img>`는
> `https://alf.seoul.kr/images/news/{id}/*.webp` 절대경로를 참조합니다. 배포 전에
> 발송하면 수신자에게 이미지가 깨진 채로 도착합니다(2026-07-27 57호에서 실제 발생 →
> 23명 전원 재발송). 사용자가 "발송해줘"라고 해도 배포 완료 여부를 먼저 확인하세요.
>
> `send-mailing.js`는 `--test`/`--send` 직전에 모든 이미지 URL에 HEAD 요청을 보내
> 200이 아니면 발송을 중단합니다. 이 검사를 우회하지 마십시오.

Image numbering: existing files in `public/images/news/{id}/` are not overwritten; the script continues
from the next number. `--overwrite` **deletes** the existing `NN.webp` files and restarts at 01 — it has
to, otherwise a shorter re-run leaves stale images from the previous run mixed in.

`download-newsletter-images.js` accepts local file paths (e.g. images extracted from Google Docs) as
well as external URLs. Each URL is retried up to 3 times with a 30s timeout, but gives up
immediately on 401/403/404 since an expired signature will not recover. If any image fails, it
prints the failed sources and exits non-zero — do not proceed to step 3 with a partial set.

## Other Scripts

These are one-off or occasional tools, not part of the monthly workflow:

- `scripts/fetch-google-doc.js` — helper for the monthly workflow: exports a link-shared Google Doc
  as docx, prints its content in order, and copies embedded images to `private/gdoc-import/`.
- `scripts/parse-ledger.js` — rebuilt `accounting.json` from `docs/예술해방전선 가계부.xlsx`.
  One-off migration with hardcoded month ranges and manual overrides.
- `scripts/fetch-newsletter.js` — imported old Stibee newsletters (hardcoded to ids 1–47).
  Regenerates `newsletterContent.ts` and `newsletters.json` wholesale on every run.
- `scripts/transform-newsletters.js` — one-off in-place rewrite of newsletter JSONs. **Re-running is
  destructive**; it rewrites every file before its verification pass.
- `scripts/convert-gallery.js` — converts PNG → WebP and **deletes the original**. Since `*.png` is
  gitignored, deleted originals are not recoverable from git.
- `scripts/generate-newsletter-summaries.js` (`npm run generate:newsletters`) — scrapes summaries from
  each entry's `link`. Currently a no-op: every entry has `link: ""`. It preserves existing
  `highlights` and local `/images/...` thumbnails, so it will not clobber curated data.
- `scripts/resize-logo.js` — dead; its output is not referenced anywhere.

## Accounting Data (`src/data/accounting.json`)

Source of truth is `docs/예술해방전선 가계부.xlsx` (one sheet per month, e.g. `2025.11`).
Each entry must satisfy `prevBalance + net === currentBalance`, and consecutive months must chain
(`previous month's currentBalance === this month's prevBalance`).

⚠️ **Known unresolved discrepancy — 2023-09.** August 2023 closed at 127,825원, but September records
`prevBalance: -64,000`, which is August's *net* (`08 차액`), not its closing balance. The Excel has no
`2023.09` sheet, and its `2023.10` sheet already carries the wrong figure forward, so every balance
from 2023-09 on is 191,825원 lower than the arithmetic implies. Resolving this needs the bank
statement: either an unrecorded September outflow exists, or ~34 months of published balances are
understated. **Do not "fix" this by editing numbers** — it changes figures already sent to members.
