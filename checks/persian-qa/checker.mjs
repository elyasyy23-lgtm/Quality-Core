import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const GLOSSARY = JSON.parse(
  fs.readFileSync(new URL('./glossary.json', import.meta.url), 'utf8'),
);

export const DEFAULT_EXCLUDES = [
  '.git',
  '.gitnexus',
  'node_modules',
  'quality-report',
  '.quality-core',
  'checks/persian-qa',
  'skills/persian-semantic-qa',
];

const SCAN_EXTENSIONS = new Set([
  '.txt', '.md', '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx',
  '.json', '.html', '.xml', '.yml', '.yaml', '.css', '.scss',
  '.kt', '.java', '.py', '.rb', '.go', '.swift', '.dart', '.php',
  '.vue', '.svelte',
]);

const MAX_FILE_BYTES = 1024 * 1024;

const CORRECT_SHARE = /(?:اشتراک\s*گذاری|اشتراک\s*گذاشتن|به\s+اشتراک\s+گذاشتن|اشتراکگذاشتن)/u;
const WRONG_SHARE_WORD = /اشتراک(?!\s*گذار|\s+گذاشتن)/u;
const SUBSCRIPTION_CONTEXT = /(?:اشتراک\s+(?:ویژه|ماهانه|سالانه|پولی|رایگان|پریمیوم|تجاری)|تمدید\s+اشتراک|لغو\s+اشتراک|پلن\s+اشتراک)/u;
const FREE_CONTEXT = /رایگان/u;
const LITERAL_KEEPS = /نگاه\s+میدارد/u;
const RELIGIOUS_GUARANTEE = /(?:(?:حتماً|حتما|قطعاً|قطعا|تضمین)[^\n]{0,60}(?:ثواب|پاداش|بهشت|جنت|رستگار|آمرزیده)|(?:ثواب|پاداش|بهشت|جنت|رستگار)[^\n]{0,60}(?:حتماً|حتما|قطعاً|قطعا|تضمین))/u;
const RELIGIOUS_TERM = /(?<![\u0600-\u06FF])(?:یاد\s+خدا|خیر(?:ی)?\s+ماندگار|ثواب|پاداش|رستگار|آمرزیده|بهشت|جنت)(?![\u0600-\u06FF])/u;
const ARABIC_YEH = /[\u0600-\u06FF]*\u064A[\u0600-\u06FF]*/u;
const ARABIC_DIGITS = /[\u0660-\u0669]+/u;

function makeFinding(ruleId, severity, message, match, suggestion, file, line, column) {
  return {
    ruleId,
    severity,
    status: 'open',
    message,
    file,
    line,
    column,
    match,
    suggestion,
  };
}

function applyApprovals(finding, approvals) {
  const list = approvals && Array.isArray(approvals.approved) ? approvals.approved : [];
  const fp = fingerprint(finding);
  if (list.some((item) => item && item.fingerprint === fp)) {
    return { ...finding, status: 'approved' };
  }
  return finding;
}

export function fingerprint(finding) {
  const basis = [finding.ruleId, finding.file, finding.line, finding.match].join('|');
  return crypto.createHash('sha256').update(basis).digest('hex');
}

export function checkText(text, filePath = '<text>', options = {}) {
  const findings = [];
  const lines = String(text).split(/\r?\n/u);

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    const push = (ruleId, severity, message, match, suggestion) => {
      const column = line.indexOf(match) + 1;
      findings.push(makeFinding(ruleId, severity, message, match, suggestion, filePath, lineNo, column));
    };

    if (WRONG_SHARE_WORD.test(line) && FREE_CONTEXT.test(line) &&
        !CORRECT_SHARE.test(line) && !SUBSCRIPTION_CONTEXT.test(line)) {
      const match = line.match(WRONG_SHARE_WORD)[0];
      push(
        'share-vs-subscription',
        'critical',
        '「اشتراک」 used where sharing is intended; use sharing wording instead of subscription wording.',
        match,
        GLOSSARY.terms.find((t) => t.id === 'share').preferred,
      );
    }

    if (LITERAL_KEEPS.test(line) && FREE_CONTEXT.test(line)) {
      const match = line.match(LITERAL_KEEPS)[0];
      push(
        'literal-translation',
        'warning',
        'Literal translation of "keeps"; Persian uses "نگه میدارد" or a natural support phrase.',
        match,
        GLOSSARY.terms.find((t) => t.id === 'keeps').preferred,
      );
    }

    const guarantee = line.match(RELIGIOUS_GUARANTEE);
    if (guarantee) {
      push(
        'religious-guarantee',
        'critical',
        'Guaranteed religious reward claim; do not state guaranteed spiritual outcomes.',
        guarantee[0],
        GLOSSARY.terms.find((t) => t.id === 'guarantee').preferred,
      );
    } else if (RELIGIOUS_TERM.test(line)) {
      const match = line.match(RELIGIOUS_TERM)[0];
      push(
        'religious-claim',
        'needs_approval',
        'Context-dependent religious or cultural wording requires recorded human approval.',
        match,
        GLOSSARY.terms.find((t) => t.id === 'religious').preferred,
      );
    }

    const yeh = line.match(ARABIC_YEH);
    if (yeh) {
      push(
        'persian-typography',
        'warning',
        'Arabic yeh (ي) used in Persian text; use Persian yeh (ی).',
        yeh[0],
        yeh[0].replaceAll('\u064A', '\u06CC'),
      );
    }

    const digits = line.match(ARABIC_DIGITS);
    if (digits) {
      push(
        'persian-numerals',
        'warning',
        'Arabic-Indic digits used in Persian text; use Persian digits.',
        digits[0],
        digits[0].replace(/[\u0660-\u0669]/gu, (d) => String.fromCharCode(d.charCodeAt(0) - 0x0660 + 0x06F0)),
      );
    }
  });

  return findings.map((finding) => applyApprovals(finding, options.approvals));
}

function isExcluded(relativePath) {
  const normalized = relativePath.split(path.sep).join('/');
  return DEFAULT_EXCLUDES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`));
}

export function scanTree(root = process.cwd(), options = {}) {
  const base = path.resolve(root);
  const findings = [];
  const scannedFiles = [];
  const skippedFiles = [];

  const walk = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      const absolute = path.join(dir, entry.name);
      const relative = path.relative(base, absolute).split(path.sep).join('/');
      if (isExcluded(relative)) {
        skippedFiles.push(relative);
        continue;
      }
      if (entry.isDirectory()) {
        walk(absolute);
        continue;
      }
      if (!entry.isFile()) continue;
      if (!SCAN_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
        skippedFiles.push(relative);
        continue;
      }
      let stat;
      try {
        stat = fs.statSync(absolute);
      } catch {
        skippedFiles.push(relative);
        continue;
      }
      if (stat.size > MAX_FILE_BYTES) {
        skippedFiles.push(relative);
        continue;
      }
      let content;
      try {
        content = fs.readFileSync(absolute, 'utf8');
      } catch {
        skippedFiles.push(relative);
        continue;
      }
      if (content.includes('\u0000')) {
        skippedFiles.push(relative);
        continue;
      }
      scannedFiles.push(relative);
      findings.push(...checkText(content, relative, options));
    }
  };

  walk(base);
  return { findings, scannedFiles, skippedFiles };
}
