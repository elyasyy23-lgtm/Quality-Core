# Quality-Core

Reusable GitHub Actions workflows for centralized code intelligence and regression checks across the `elyasyy23-lgtm` repositories.

This repository contains **orchestration, configuration templates and documentation only**. It deliberately contains no application source code, no API keys, no tokens, no signing credentials and no private project data.

## What is here

| Path | Purpose |
|---|---|
| `.github/workflows/gitnexus-quality.yml` | Reusable `workflow_call` workflow: GitNexus index + status + change map + repo tests + optional Playwright/Repomix |
| `.github/workflows/selftest.yml` | Manual dispatch that calls the reusable workflow from a separate caller file |
| `templates/caller-workflow.yml` | Thin caller template to copy into each application repo as a NEW file |
| `templates/.repomixignore.example` | Secret/signing-material exclusion template for Repomix |
| `.repomixignore` | Applied when the self-test runs Repomix on this repo |
| `docs/USAGE.md` | Integration guide for all 12 audited repositories |
| `docs/SECURITY.md` | Security model, pinned dependencies and least-privilege settings |
| `checks/persian-qa/` | Reusable Persian semantic, cultural and typography checker with tests and glossary |
| `skills/persian-semantic-qa/SKILL.md` | Reusable reviewer skill for Persian UI copy and approval records |

## Security in one paragraph

All external GitHub Actions are pinned to full commit SHAs. The job runs with `contents: read` only. GitNexus is installed as a pinned npm package and runs with `--index-only --skip-agents-md --skip-skills`, so it never edits `AGENTS.md`, `CLAUDE.md`, hooks or skill files in a caller repo. `GITNEXUS_CONTENT_RETENTION=none` keeps the structural graph without source body text, remote embedding URLs and LLM keys are unset, and no `gitnexus wiki` or `gitnexus publish` command is used.

## Call syntax

```yaml
jobs:
  quality:
    uses: elyasyy23-lgtm/Quality-Core/.github/workflows/gitnexus-quality.yml@main
    with:
      node-version: '24'
      content-retention: 'none'
      setup-command: 'npm ci --legacy-peer-deps'
      test-command: 'npm test --if-present'
```

`setup-command` and `test-command` are trusted literals written in the caller workflow file. Never construct them from PR text, issue text or commit messages.

## Results

The workflow uploads a `quality-report` artifact containing `status.json`, `detect-changes.txt`, optional Playwright output and an optional Repomix summary. ZYVO downloads this artifact through the GitHub API; GitHub Actions does **not** automatically provide MCP connectivity.

## Status

PHASE 2 created this repository. The reusable workflow is self-tested here before any application repo is modified. No application repository has been changed by this project.
