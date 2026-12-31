/**
 * 스튜디오 놀 구독자 목록을 받아 private/members.csv를 갱신한다.
 *
 * 사용법:
 *   npm run sync:supporters            # 반영
 *   npm run sync:supporters -- --dry-run
 *
 * 환경변수 (.env.local):
 *   STUDIO_SYNC_URL    — 스튜디오 놀 조회 API 전체 URL (slug 포함)
 *   STUDIO_SYNC_SECRET — Bearer 토큰
 *
 * 서버·cron에 올리지 않는다. 월 발송 직전에 한 번 손으로 돌리는 용도다.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { parseCsv, toCsvRow } = require('./lib/csv.js');
const { mergeSupporters } = require('./lib/supporter-sync.js');

const ROOT = path.join(__dirname, '..');

function loadEnvLocal() {
  const file = path.join(ROOT, '.env.local');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1');
  }
}

function fail(message) {
  console.error(`오류: ${message}`);
  process.exit(1);
}

async function main() {
  loadEnvLocal();
  const dryRun = process.argv.includes('--dry-run');
  const url = process.env.STUDIO_SYNC_URL;
  const secret = process.env.STUDIO_SYNC_SECRET;
  if (!url || !secret) fail('STUDIO_SYNC_URL과 STUDIO_SYNC_SECRET을 .env.local에 설정하세요.');

  let body;
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${secret}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    body = await res.json();
  } catch (error) {
    fail(`스튜디오 놀에서 구독자 목록을 받지 못했습니다: ${error instanceof Error ? error.message : error}`);
  }
  if (!body || !Array.isArray(body.supporters)) fail('응답에 supporters 배열이 없습니다.');

  const csvPath = path.join(ROOT, 'private', 'members.csv');
  if (!fs.existsSync(csvPath)) fail(`${csvPath} 파일이 없습니다.`);
  const csvRows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
  if (csvRows.length === 0) fail('members.csv가 비어 있습니다.');

  const { rows, stats } = mergeSupporters(csvRows, body.supporters);
  console.log(`\n스튜디오 놀 구독자 ${body.supporters.length}명 조회`);
  console.log(`  추가 ${stats.added} · 갱신 ${stats.updated} · 변화 없음 ${stats.unchanged} · 제외 ${stats.skipped}`);

  if (dryRun) {
    console.log('  [dry-run] members.csv는 쓰지 않았습니다.\n');
    return;
  }
  if (stats.added === 0 && stats.updated === 0) {
    console.log('  바뀐 내용이 없어 파일을 쓰지 않았습니다.\n');
    return;
  }

  fs.writeFileSync(`${csvPath}.bak`, fs.readFileSync(csvPath));
  const out = '\ufeff' + rows.map(toCsvRow).join('\n') + '\n';
  fs.writeFileSync(csvPath, out, 'utf8');
  console.log(`  members.csv 갱신 완료 (이전 파일 → private/members.csv.bak)\n`);
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
