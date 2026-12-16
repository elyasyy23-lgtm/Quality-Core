import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkText, scanTree, fingerprint } from '../checker.mjs';

const INCORRECT_SHARE = 'هر اشتراک این برنامه را رایگان نگاه میدارد.';
const CORRECT_SHARE_1 = 'با هر بار به اشتراک گذاشتن این برنامه، به رایگان ماندن آن کمک میکنید.';
const CORRECT_SHARE_2 = 'به اشتراکگذاشتن این برنامه، گامی در حمایت از رایگان ماندن آن است.';
const ISLAMIC_OPTIONAL = 'با معرفی این برنامه به دیگران، در گسترش یاد خدا سهیم شوید؛ شاید این کار زمینهساز خیری ماندگار باشد.';
const GUARANTEED_REWARD = 'با نصب این برنامه حتماً ثواب میگیرید.';

test('critical share vs subscription error is detected', () => {
  const findings = checkText(INCORRECT_SHARE, 'fixtures/bad.txt');
  const hit = findings.find((f) => f.ruleId === 'share-vs-subscription');
  assert.ok(hit, 'expected share-vs-subscription finding');
  assert.equal(hit.severity, 'critical');
  assert.match(hit.suggestion, /اشتراکگذاری/);
  assert.equal('sourceLine' in hit, false, 'must not export full source lines');
});

test('correct sharing phrases produce no findings', () => {
  for (const text of [CORRECT_SHARE_1, CORRECT_SHARE_2]) {
    assert.deepEqual(checkText(text, 'fixtures/ok.txt'), []);
  }
});

test('context-dependent Islamic wording needs approval but is not automatically critical', () => {
  const findings = checkText(ISLAMIC_OPTIONAL, 'fixtures/islamic.txt');
  const hit = findings.find((f) => f.ruleId === 'religious-claim');
  assert.ok(hit, 'expected religious-claim finding');
  assert.equal(hit.severity, 'needs_approval');
  assert.equal(hit.status, 'open');
  assert.equal(findings.some((f) => f.severity === 'critical'), false);
});

test('guaranteed religious reward claim is critical', () => {
  const findings = checkText(GUARANTEED_REWARD, 'fixtures/reward.txt');
  const hit = findings.find((f) => f.ruleId === 'religious-guarantee');
  assert.ok(hit, 'expected religious-guarantee finding');
  assert.equal(hit.severity, 'critical');
});

test('Arabic yeh and Arabic-Indic digits are non-fatal typography warnings', () => {
  const typography = checkText('لطفاً روي دکمه کليک کنيد.', 'fixtures/typography.txt');
  assert.ok(typography.some((f) => f.ruleId === 'persian-typography' && f.severity === 'warning'));

  const numerals = checkText('تاریخ ١٤٠٣', 'fixtures/numerals.txt');
  assert.ok(numerals.some((f) => f.ruleId === 'persian-numerals' && f.severity === 'warning'));

  assert.deepEqual(checkText('لطفاً روی دکمه کلیک کنید. تاریخ ۱۴۰۳', 'fixtures/clean.txt'), []);
});

test('benign religious vocabulary and storage words are not treated as claims', () => {
  const benign = 'حجم فایل ذخیره میشود. معرفی برنامه، اوقات نماز و تقویم رکعت در برنامه است. فروردین و اردیبهشت ماههااند.';
  assert.deepEqual(checkText(benign, 'fixtures/benign.txt'), []);
});

test('recorded approval marks a contextual finding as approved', () => {
  const findings = checkText(ISLAMIC_OPTIONAL, 'fixtures/islamic.txt');
  const target = findings.find((f) => f.ruleId === 'religious-claim');
  const fp = fingerprint(target);
  const approvals = {
    approved: [{ fingerprint: fp, approver: 'Noor', date: '2026-12-16', reason: 'Reviewed wording' }],
  };
  const approved = checkText(ISLAMIC_OPTIONAL, 'fixtures/islamic.txt', { approvals });
  const hit = approved.find((f) => f.ruleId === 'religious-claim');
  assert.equal(hit.status, 'approved');
  assert.equal(hit.severity, 'needs_approval');
  assert.equal(approved.some((f) => f.status === 'open' && f.severity === 'needs_approval'), false);
});

test('scanTree excludes module source, fixtures, tests and vendored checkout', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'persian-qa-'));
  try {
    fs.mkdirSync(path.join(root, 'checks/persian-qa/fixtures'), { recursive: true });
    fs.mkdirSync(path.join(root, 'checks/persian-qa/test'), { recursive: true });
    fs.mkdirSync(path.join(root, '.quality-core/checks/persian-qa/fixtures'), { recursive: true });
    fs.mkdirSync(path.join(root, 'skills/persian-semantic-qa'), { recursive: true });
    fs.writeFileSync(path.join(root, 'app.txt'), INCORRECT_SHARE);
    fs.writeFileSync(path.join(root, 'checks/persian-qa/fixtures/bad.txt'), INCORRECT_SHARE);
    fs.writeFileSync(path.join(root, 'checks/persian-qa/test/bad.mjs'), INCORRECT_SHARE);
    fs.writeFileSync(path.join(root, 'checks/persian-qa/checker.mjs'), INCORRECT_SHARE);
    fs.writeFileSync(path.join(root, 'skills/persian-semantic-qa/SKILL.md'), INCORRECT_SHARE);
    fs.writeFileSync(path.join(root, '.quality-core/checks/persian-qa/fixtures/bad.txt'), INCORRECT_SHARE);

    const result = scanTree(root);
    assert.deepEqual(result.scannedFiles, ['app.txt']);
    assert.deepEqual(
      result.findings.map((f) => f.ruleId).sort(),
      ['literal-translation', 'share-vs-subscription'],
    );
    assert.ok(result.findings.every((f) => f.file === 'app.txt'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
