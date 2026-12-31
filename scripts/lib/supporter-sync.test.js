'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');

const { HEADERS, mergeSupporters, normalizeSupporter } = require('./supporter-sync.js');

const headerRow = HEADERS.slice();

function row(overrides = {}) {
  const r = HEADERS.map(() => '');
  for (const [k, v] of Object.entries(overrides)) r[HEADERS.indexOf(k)] = v;
  return r;
}

function supporter(overrides = {}) {
  return {
    customerName: '동지',
    customerEmail: 'a@example.com',
    customerPhone: '010-0000-0000',
    monthlyAmount: 10000,
    status: 'active',
    createdAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

test('normalizeSupporter: pending_card와 잘못된 이메일은 제외한다', () => {
  assert.equal(normalizeSupporter(supporter({ status: 'pending_card' })), null);
  assert.equal(normalizeSupporter(supporter({ customerEmail: 'nope' })), null);
  const ok = normalizeSupporter(supporter({ customerEmail: ' A@Example.com ' }));
  assert.equal(ok.email, 'a@example.com');
  assert.equal(ok.amount, '10000');
  assert.equal(ok.createdDate, '2026-12-01');
  assert.equal(ok.statusLabel, '스튜디오 놀 구독');
});

test('mergeSupporters: 새 구독자는 추가하고 이름·금액·상태·날짜를 채운다', () => {
  const { rows, stats } = mergeSupporters([headerRow], [supporter()]);
  assert.deepEqual(stats, { added: 1, updated: 0, unchanged: 0, skipped: 0 });
  assert.equal(rows.length, 2);
  assert.equal(rows[1][HEADERS.indexOf('이메일')], 'a@example.com');
  assert.equal(rows[1][HEADERS.indexOf('월후원금액')], '10000');
  assert.equal(rows[1][HEADERS.indexOf('CMS등록상태')], '스튜디오 놀 구독');
  assert.equal(rows[1][HEADERS.indexOf('가입일')], '2026-12-01');
});

test('mergeSupporters: 기존 행은 수동 관리 열을 지키고 상태·금액만 갱신한다', () => {
  const existing = row({
    이름: '손입력 이름',
    이메일: 'a@example.com',
    월후원금액: '5000',
    출금일: '15',
    은행: '국민은행',
    계좌번호: '123-456',
    예금주: '동지',
    CMS등록상태: 'CMS 정상',
    비고: '메모',
  });
  const { rows, stats } = mergeSupporters([headerRow, existing], [supporter()]);
  assert.deepEqual(stats, { added: 0, updated: 1, unchanged: 0, skipped: 0 });
  const r = rows[1];
  assert.equal(r[HEADERS.indexOf('이름')], '손입력 이름');
  assert.equal(r[HEADERS.indexOf('월후원금액')], '10000');
  assert.equal(r[HEADERS.indexOf('CMS등록상태')], '스튜디오 놀 구독');
  assert.equal(r[HEADERS.indexOf('출금일')], '15');
  assert.equal(r[HEADERS.indexOf('은행')], '국민은행');
  assert.equal(r[HEADERS.indexOf('비고')], '메모');
});

test('mergeSupporters: 대소문자가 다른 이메일도 같은 회원으로 본다', () => {
  const existing = row({ 이메일: 'A@Example.COM' });
  const { rows } = mergeSupporters([headerRow, existing], [supporter()]);
  assert.equal(rows.length, 2);
  assert.equal(rows[1][HEADERS.indexOf('CMS등록상태')], '스튜디오 놀 구독');
});

test('mergeSupporters: 같은 이메일 구독이 여럿이면 살아 있는 상태를 남긴다', () => {
  const { rows } = mergeSupporters([headerRow], [
    supporter({ status: 'ended' }),
    supporter({ status: 'active', monthlyAmount: 30000 }),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[1][HEADERS.indexOf('CMS등록상태')], '스튜디오 놀 구독');
  assert.equal(rows[1][HEADERS.indexOf('월후원금액')], '30000');
});

test('mergeSupporters: 해지 상태는 해지 라벨로 남는다', () => {
  const { rows } = mergeSupporters([headerRow], [supporter({ status: 'ended' })]);
  assert.equal(rows[1][HEADERS.indexOf('CMS등록상태')], '스튜디오 놀 해지');
});
