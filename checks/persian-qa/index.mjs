#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { scanTree } from './checker.mjs';

const USAGE = `Usage: node checks/persian-qa/index.mjs [options]

Options:
  --root <dir>          Directory to scan (default: current directory)
  --report <file>       Write JSON report to this file
  --format json|text    stdout format (default: text)
  --approvals <file>    JSON approvals file (default: <root>/persian-qa-approvals.json)
  --strict-approvals    Fail on unapproved needs_approval findings
  --help                Show this help

Exit codes: 0 = ok, 1 = quality findings, 2 = usage/config error
`;

function parseArgs(argv) {
  const options = {
    root: process.cwd(),
    report: '',
    format: 'text',
    approvals: '',
    strictApprovals: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') return { help: true, options };
    if (arg === '--strict-approvals') {
      options.strictApprovals = true;
      continue;
    }
    const valueArg = ['--root', '--report', '--format', '--approvals'].includes(arg);
    if (!valueArg) throw new Error(`Unknown option: ${arg}`);
    const value = argv[++i];
    if (!value) throw new Error(`Missing value for ${arg}`);
    if (arg === '--root') options.root = value;
    if (arg === '--report') options.report = value;
    if (arg === '--format') options.format = value;
    if (arg === '--approvals') options.approvals = value;
  }
  if (!['json', 'text'].includes(options.format)) {
    throw new Error('--format must be json or text');
  }
  return { help: false, options };
}

function loadApprovals(file) {
  if (!file) return { approved: [] };
  if (!fs.existsSync(file)) return { approved: [] };
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!parsed || !Array.isArray(parsed.approved)) {
    throw new Error(`${file} must contain an "approved" array`);
  }
  return parsed;
}

let parsed;
try {
  parsed = parseArgs(process.argv.slice(2));
} catch (error) {
  process.stderr.write(`${error.message}\n${USAGE}`);
  process.exitCode = 2;
}

if (parsed && !parsed.help) {
  try {
    const { options } = parsed;
    const root = path.resolve(options.root);
    const approvalsPath = options.approvals
      ? path.resolve(options.approvals)
      : path.join(root, 'persian-qa-approvals.json');
    const approvals = loadApprovals(approvalsPath);
    const result = scanTree(root, { approvals });

    const critical = result.findings.filter((f) => f.severity === 'critical').length;
    const needsApprovalOpen = result.findings.filter(
      (f) => f.severity === 'needs_approval' && f.status === 'open',
    ).length;
    const warnings = result.findings.filter((f) => f.severity === 'warning').length;
    const approved = result.findings.filter((f) => f.status === 'approved').length;
    const ok = critical === 0 && (!options.strictApprovals || needsApprovalOpen === 0);

    const report = {
      tool: 'persian-semantic-qa',
      version: 1,
      root,
      approvalsFile: approvalsPath,
      scannedFiles: result.scannedFiles,
      skippedFiles: result.skippedFiles,
      findings: result.findings,
      summary: { critical, needsApprovalOpen, warnings, approved, ok },
    };

    if (options.report) {
      const reportPath = path.resolve(options.report);
      fs.mkdirSync(path.dirname(reportPath), { recursive: true });
      fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    }

    if (options.format === 'json') {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      process.stdout.write(`Persian QA: ${ok ? 'PASS' : 'FAIL'}\n`);
      process.stdout.write(`Files scanned: ${result.scannedFiles.length}\n`);
      process.stdout.write(`critical=${critical} needs_approval_open=${needsApprovalOpen} warnings=${warnings} approved=${approved}\n`);
      for (const finding of result.findings) {
        process.stdout.write(
          `${finding.severity.toUpperCase()} ${finding.ruleId} ${finding.file}:${finding.line}:${finding.column} ` +
          `[${finding.status}] ${finding.match} -> ${finding.suggestion}\n`,
        );
      }
    }

    process.exitCode = ok ? 0 : 1;
  } catch (error) {
    process.stderr.write(`Persian QA error: ${error.message}\n`);
    process.exitCode = 2;
  }
} else if (parsed && parsed.help) {
  process.stdout.write(USAGE);
}
