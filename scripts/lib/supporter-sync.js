/**
 * 스튜디오 놀 구독자 → private/members.csv 병합 로직 (순수 함수).
 *
 * 네트워크·파일 IO는 scripts/sync-supporters.js가 맡고, 여기서는 행 변환만 한다.
 * 손으로 관리하는 열(출금일·은행·계좌번호·예금주·비고)은 절대 덮지 않는다.
 */

'use strict';

const HEADERS = [
  '이름', '이메일', '연락처', '생년월일', '월후원금액', '출금일',
  '은행', '계좌번호', '예금주', 'CMS등록상태', 'CMS등록일', '가입일', '비고',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** members.csv의 CMS등록상태에 적히는 값. */
const STATUS_LABELS = {
  active: '스튜디오 놀 구독',
  past_due: '스튜디오 놀 결제 지연',
  cancelled: '스튜디오 놀 해지 예정',
  paused: '스튜디오 놀 결제 보류',
  ended: '스튜디오 놀 해지',
};

/** 발송 대상에서 빼야 하는 상태. send-mailing.js가 같은 약속을 쓴다. */
const UNSUBSCRIBED_STATUS_LABEL = STATUS_LABELS.ended;

/** 같은 이메일이 여러 구독을 가질 수 있으므로 더 살아 있는 상태를 남긴다. */
const STATUS_PRIORITY = ['active', 'past_due', 'cancelled', 'paused', 'ended'];

function statusPriority(status) {
  const i = STATUS_PRIORITY.indexOf(status);
  return i === -1 ? STATUS_PRIORITY.length : i;
}

/** 스튜디오 놀 응답 항목 → members.csv에 쓸 값. 형식이 깨진 항목은 null. */
function normalizeSupporter(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const email = typeof raw.customerEmail === 'string' ? raw.customerEmail.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email)) return null;

  const status = typeof raw.status === 'string' ? raw.status : '';
  if (!(status in STATUS_LABELS)) return null; // pending_card는 결제 전이라 회원이 아니다

  const amount = Number(raw.monthlyAmount);
  const createdDate = typeof raw.createdAt === 'string' ? raw.createdAt.slice(0, 10) : '';

  return {
    email,
    name: typeof raw.customerName === 'string' ? raw.customerName.trim() : '',
    phone: typeof raw.customerPhone === 'string' ? raw.customerPhone.trim() : '',
    amount: Number.isFinite(amount) && amount > 0 ? String(Math.round(amount)) : '',
    status,
    statusLabel: STATUS_LABELS[status],
    createdDate: /^\d{4}-\d{2}-\d{2}$/.test(createdDate) ? createdDate : '',
  };
}

/**
 * @param {string[][]} csvRows parseCsv 결과 (0행이 헤더)
 * @param {unknown[]} supporters 스튜디오 놀 API의 supporters 배열
 * @returns {{ rows: string[][], stats: { added: number, updated: number, unchanged: number, skipped: number } }}
 */
function mergeSupporters(csvRows, supporters) {
  if (!Array.isArray(csvRows) || csvRows.length === 0) throw new Error('members.csv 헤더가 없습니다');

  const headers = csvRows[0].map((h) => h.trim());
  const col = (name) => {
    const i = headers.indexOf(name);
    if (i < 0) throw new Error(`members.csv에 "${name}" 열이 없습니다`);
    return i;
  };
  const cName = col('이름');
  const cEmail = col('이메일');
  const cPhone = col('연락처');
  const cAmount = col('월후원금액');
  const cStatus = col('CMS등록상태');
  const cCmsDate = col('CMS등록일');
  const cJoinDate = col('가입일');

  const rows = csvRows.map((row) => headers.map((_, i) => row[i] ?? ''));
  const stats = { added: 0, updated: 0, unchanged: 0, skipped: 0 };

  // 이메일(소문자) → 행 인덱스. 헤더는 0행.
  const byEmail = new Map();
  for (let i = 1; i < rows.length; i++) {
    const email = rows[i][cEmail].trim().toLowerCase();
    if (email && !byEmail.has(email)) byEmail.set(email, i);
  }

  // 스튜디오 목록 자체에 같은 이메일이 여러 번 오면 우선순위가 높은 상태만 쓴다.
  const normalized = new Map();
  for (const raw of Array.isArray(supporters) ? supporters : []) {
    const s = normalizeSupporter(raw);
    if (!s) {
      stats.skipped++;
      continue;
    }
    const prev = normalized.get(s.email);
    if (!prev || statusPriority(s.status) < statusPriority(prev.status)) normalized.set(s.email, s);
  }

  for (const s of normalized.values()) {
    const idx = byEmail.get(s.email);
    if (idx === undefined) {
      const row = headers.map(() => '');
      row[cName] = s.name;
      row[cEmail] = s.email;
      row[cPhone] = s.phone;
      row[cAmount] = s.amount;
      row[cStatus] = s.statusLabel;
      row[cCmsDate] = s.createdDate;
      row[cJoinDate] = s.createdDate;
      rows.push(row);
      byEmail.set(s.email, rows.length - 1);
      stats.added++;
      continue;
    }

    const row = rows[idx];
    let changed = false;
    const set = (i, value, overwrite = true) => {
      if (!value || i < 0) return;
      if (row[i] === value) return;
      if (!overwrite && row[i] !== '') return;
      row[i] = value;
      changed = true;
    };

    set(cAmount, s.amount);
    set(cStatus, s.statusLabel);
    set(cCmsDate, s.createdDate, false);
    set(cJoinDate, s.createdDate, false);
    set(cPhone, s.phone, false);
    set(cName, s.name, false);

    if (changed) stats.updated++;
    else stats.unchanged++;
  }

  return { rows, stats };
}

module.exports = { HEADERS, STATUS_LABELS, UNSUBSCRIBED_STATUS_LABEL, normalizeSupporter, mergeSupporters };
