This file is a merged representation of the entire codebase, combined into a single document by Repomix.

<file_summary>
This section contains a summary of this file.

<purpose>
This file contains a packed representation of the entire repository's contents.
It is designed to be easily consumable by AI systems for analysis, code review,
or other automated processes.
</purpose>

<file_format>
The content is organized as follows:
1. This summary section
2. Repository information
3. Directory structure
4. Repository files (if enabled)
5. Multiple file entries, each consisting of:
  - File path as an attribute
  - Full contents of the file
</file_format>

<usage_guidelines>
- This file should be treated as read-only. Any changes should be made to the
  original repository files, not this packed version.
- When processing this file, use the file path to distinguish
  between different files in the repository.
- Be aware that this file may contain sensitive information. Handle it with
  the same level of security as you would the original repository.
</usage_guidelines>

<notes>
- Some files may have been excluded based on .gitignore rules and Repomix's configuration
- Binary files are not included in this packed representation. Please refer to the Repository Structure section for a complete list of file paths, including binary files
- Files matching patterns in .gitignore are excluded
- Files matching default ignore patterns are excluded
- Files are sorted by Git change count (files with more changes are at the bottom)
</notes>

</file_summary>

<directory_structure>
.github/
  workflows/
    gitnexus-quality.yml
    selftest.yml
docs/
  SECURITY.md
  USAGE.md
templates/
  .repomixignore.example
  caller-workflow.yml
.gitignore
.repomixignore
README.md
</directory_structure>

<files>
This section contains the contents of the repository's files.

<file path=".github/workflows/selftest.yml">
name: Self-test reusable quality workflow

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  selftest:
    name: Call central workflow from a separate caller file
    uses: elyasyy23-lgtm/Quality-Core/.github/workflows/gitnexus-quality.yml@main
    with:
      node-version: '24'
      content-retention: 'none'
      playwright: false
      repomix: true
      setup-command: ''
      test-command: 'node -e "console.log(1+1)"'
</file>

<file path="docs/USAGE.md">
# Integration guide

## Rules

1. Add a **new** file at `<repo>/.github/workflows/quality.yml` from `templates/caller-workflow.yml`.
2. Never overwrite or rename an existing workflow.
3. Never add application source, tokens, keystores or private data to Quality-Core.
4. Keep `content-retention: 'none'` for private repos.
5. Only enable `repomix: true` after copying `templates/.repomixignore.example` to `<repo>/.repomixignore`.
6. Only enable `playwright: true` for repos that have a `test:e2e` npm script.

## Inputs

| Input | Default | Notes |
|---|---|---|
| `test-command` | `''` | Trusted literal; the actual regression gate. Empty means tests are skipped. |
| `setup-command` | `''` | Trusted literal; dependency install before tests. |
| `node-version` | `24` | GitNexus requires >=22.18 on 22.x or >=24.11. Caller builds keep their own Node versions. |
| `content-retention` | `none` | `none` = graph only, `symbol` = snippets, `full` = source text. |
| `playwright` | `false` | Runs `npm run test:e2e` only when that script exists. |
| `repomix` | `false` | Requires `.repomixignore` in the caller repo. |

## Suggested per-repo values (from the PHASE 1 audit)

| Repo | setup-command | test-command | playwright |
|---|---|---|---|
| `elyasyy-apps` | `''` | `''` (static hub; no suite yet) | `true` only after a `test:e2e` script exists |
| `Noor-Times` | `''` | `node --test tests/*.test.mjs` | true (web site) |
| `Tom-Emran-FaceSwap` | `''` | `''` (Python pipeline has no suite) | false |
| `Noor` | `cd worker && npm ci` | `cd worker && npm test` | false |
| `Amir-POS` | `npm ci --legacy-peer-deps` | `npm test --if-present` | false |
| `FocusBlocker` | `npm ci --legacy-peer-deps` | `node --test tests/*.test.mjs` | true (landing pages only) |
| `ChatGPTContextWarn` | `''` | `''` (Gradle; use caller's existing CI) | false |
| `RakaatCounter` | `npm ci --legacy-peer-deps` | `''` | false |
| `ContactsApp` | `npm ci --legacy-peer-deps` | `npm run verify` | false |
| `HayatAlSahabah` | `npm ci --legacy-peer-deps` | `npm run verify:content && npm run verify:reciters && npm run verify:links` | false |
| `elyas-ai-memory` | `''` | `python3 -m unittest discover -s tests -p 'test_*.py'` | false |
| `android-ir-blaster` | `''` | `''` (Flutter; use caller's existing CI until a test command is proven) | false |

These are proposals, not changes. No caller repo is modified until separately approved.

## Reading results from ZYVO

1. `gh api repos/<owner>/<repo>/actions/runs?per_page=5` to find the run.
2. `gh api repos/<owner>/<repo>/actions/runs/<id>/artifacts` to get the `quality-report` artifact id.
3. Download with an authenticated request to `/actions/artifacts/<id>/zip`, then inspect locally.
4. `status.json` reports `index.graphStatus`; `detect-changes.txt` is best-effort and may say it is unavailable for that checkout.
</file>

<file path="templates/.repomixignore.example">
# Copy to <repo>/.repomixignore before enabling repomix: true
.gitnexus/
quality-report/
node_modules/
.git/
*.apk
*.aab
*.jks
*.keystore
*.p12
*.pem
*.key
.env
.env.*
*secret*
*token*
*credential*
*.log
</file>

<file path=".gitignore">
.gitnexus/
quality-report/
node_modules/
*.log
</file>

<file path=".repomixignore">
.gitnexus/
quality-report/
node_modules/
.git/
*.apk
*.aab
*.jks
*.keystore
*.p12
*.pem
*.key
.env
.env.*
*secret*
*token*
*credential*
*.log
</file>

<file path="README.md">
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

## Security in one paragraph

All external GitHub Actions are pinned to full commit SHAs. The job runs with `contents: read` and `pull-requests: read` only. GitNexus is installed as a pinned npm package and runs with `--index-only --skip-agents-md --skip-skills`, so it never edits `AGENTS.md`, `CLAUDE.md`, hooks or skill files in a caller repo. `GITNEXUS_CONTENT_RETENTION=none` keeps the structural graph without source body text, remote embedding URLs and LLM keys are unset, and no `gitnexus wiki` or `gitnexus publish` command is used.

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
</file>

<file path=".github/workflows/gitnexus-quality.yml">
name: Quality Core - GitNexus reusable gate

# Reusable by every repository in the elyasyy23-lgtm account.
# This file contains ORCHESTRATION ONLY - no application source, no secrets,
# no signing material, and no private project data.

on:
  workflow_call:
    inputs:
      test-command:
        description: Trusted literal shell command that runs the caller's regression suite. Must be written in the caller workflow file, never derived from PR text.
        required: false
        type: string
        default: ''
      setup-command:
        description: Trusted literal shell command that installs dependencies before tests.
        required: false
        type: string
        default: ''
      node-version:
        description: Node.js version for the GitNexus job (>=22.18 on 22.x, or >=24.11)
        required: false
        type: string
        default: '24'
      content-retention:
        description: GitNexus source-text retention profile - none | symbol | full
        required: false
        type: string
        default: 'none'
      playwright:
        description: Run optional Playwright smoke when the repo defines a test:e2e script
        required: false
        type: boolean
        default: false
      repomix:
        description: Generate a source-summary artifact using the repository .repomixignore
        required: false
        type: boolean
        default: false

permissions:
  contents: read

concurrency:
  group: quality-${{ github.repository }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    name: GitNexus + regression gate
    runs-on: ubuntu-latest
    timeout-minutes: 25
    permissions:
      contents: read
    steps:
      - name: Checkout caller repository
        uses: actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2
        with:
          fetch-depth: 0
          persist-credentials: false

      - name: Set up Node.js for GitNexus
        uses: actions/setup-node@48b55a011bda9f5d6aeb4c2d9c7362e8dae4041e # v6.4.0
        with:
          node-version: ${{ inputs.node-version }}

      - name: Install pinned GitNexus
        run: npm install --global gitnexus@1.6.12

      - name: Configure local-only privacy-preserving index
        env:
          CONTENT_RETENTION: ${{ inputs.content-retention }}
        run: |
          set -eu
          mkdir -p quality-report
          case "$CONTENT_RETENTION" in
            none|symbol|full) ;;
            *) echo "::error::content-retention must be none, symbol or full"; exit 1 ;;
          esac
          echo "GITNEXUS_CONTENT_RETENTION=$CONTENT_RETENTION" >> "$GITHUB_ENV"
          unset GITNEXUS_EMBEDDING_URL GITNEXUS_LLM_API_KEY GITNEXUS_AUTH_TOKEN || true
          gitnexus --version

      - name: Build graph index without writing repository files
        run: gitnexus analyze --index-only --skip-agents-md --skip-skills

      - name: Capture index status
        run: |
          if gitnexus status --json > quality-report/status.json 2>quality-report/status.err; then
            echo "Index status captured"
          else
            echo "gitnexus status failed; see status.err" >&2
            cat quality-report/status.err >&2
            echo '{"error":"gitnexus status failed"}' > quality-report/status.json
          fi

      - name: Map changed symbols (best effort)
        run: |
          if gitnexus detect-changes > quality-report/detect-changes.txt 2>&1; then
            echo "Change map captured"
          else
            echo "detect-changes unavailable for this checkout (non-blocking)" >> quality-report/detect-changes.txt
          fi

      - name: Prepare test environment
        env:
          SETUP_COMMAND: ${{ inputs.setup-command }}
        run: |
          set -eu
          if [ -n "$SETUP_COMMAND" ]; then
            echo "Running caller-provided setup command"
            bash -c "$SETUP_COMMAND"
          else
            echo "No setup command supplied"
          fi

      - name: Run caller regression suite
        env:
          TEST_COMMAND: ${{ inputs.test-command }}
        run: |
          set -eu
          if [ -n "$TEST_COMMAND" ]; then
            echo "Running caller-provided regression command"
            bash -c "$TEST_COMMAND"
          else
            echo "No test-command supplied; repository tests skipped"
          fi

      - name: Optional Playwright smoke
        if: ${{ inputs.playwright }}
        run: |
          set -eu
          mkdir -p quality-report/playwright
          if [ -f package.json ] && node -e 'const p=require("./package.json"); process.exit(p.scripts && p.scripts["test:e2e"] ? 0 : 1)'; then
            npx --yes playwright install chromium
            npm run test:e2e 2>&1 | tee quality-report/playwright/output.txt
          else
            echo "No test:e2e script in package.json; Playwright skipped (not applicable)" | tee quality-report/playwright/output.txt
          fi

      - name: Optional Repomix source summary
        if: ${{ inputs.repomix }}
        run: |
          set -eu
          if [ ! -f .repomixignore ]; then
            echo "::error::repomix requested but .repomixignore is missing in the caller repository"
            exit 1
          fi
          npx --yes repomix@1.19.0 --output quality-report/source-summary.md

      - name: Upload quality reports
        if: always()
        uses: actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02 # v4.6.2
        with:
          name: quality-report
          path: quality-report/
          if-no-files-found: warn
          retention-days: 14
</file>

<file path="docs/SECURITY.md">
# Security settings

## Repository

- Visibility: public, so all 12 audited repos (including the 4 public ones) can call the workflow.
- Contents: only workflows, config templates and docs. No app source, no secrets, no credentials.
- Default branch: `main`. Change protection is recommended: require a PR and passing self-test before merging workflow changes.

## Pinned dependencies

| Dependency | Pin |
|---|---|
| `actions/checkout` | `11bd71901bbe5b1630ceea73d27597364c9af683` (# v4.2.2) |
| `actions/setup-node` | `48b55a011bda9f5d6aeb4c2d9c7362e8dae4041e` (# v6.4.0) |
| `actions/upload-artifact` | `ea165f8d65b6e75b540449e92b4886f43607fa02` (# v4.6.2) |
| `gitnexus` npm package | `1.6.12` (engines: `^22.18.0 || >=24.11.0`) |
| `repomix` npm package (optional step) | `1.19.0` |

All three action SHAs were resolved from GitHub tag refs and verified as commit SHAs. `playwright` is invoked via `npx --yes playwright install chromium` only in the optional branch and is not used by the self-test.

## Least privilege

- Workflow-level and job-level permissions: `contents: read` only. `pull-requests` is intentionally not requested: this workflow does not comment on or update PRs, and requesting it caused a GitHub reusable-workflow startup failure when a caller granted only `contents: read`.
- No workflow secrets are declared or required.
- `persist-credentials: false` on checkout.
- No `secrets: inherit` in caller templates.
- No write permissions: the workflow never pushes commits, tags or releases.

## Privacy / data handling

- `gitnexus analyze --index-only --skip-agents-md --skip-skills`: no repo file is written.
- `GITNEXUS_CONTENT_RETENTION=none`: structural graph only, no source body text persisted.
- `GITNEXUS_EMBEDDING_URL`, `GITNEXUS_LLM_API_KEY`, `GITNEXUS_AUTH_TOKEN` explicitly unset.
- No `gitnexus wiki`, `gitnexus publish` or `gitnexus auto-sync`.
- The `.gitnexus/` directory is gitignored and never committed.
- Repomix is opt-in and hard-fails if `.repomixignore` is missing; the supplied template excludes `.jks`, `.keystore`, `.pem`, `.key`, `.env`, `secret`, `token`, `credential` and APK/AAB files.

## Injection safety

`test-command`, `setup-command`, `content-retention` and `node-version` are passed through `env:` and consumed as shell variables. They are defined as literals in the caller workflow file, not from PR content. `content-retention` is additionally validated against `none|symbol|full`.

## GitNexus license note

Upstream GitNexus is PolyForm Noncommercial 1.0.0. This repo installs the npm package at runtime and does not vendor its source. Personal/noncommercial use is consistent with that license; commercial use needs an upstream license.
</file>

<file path="templates/caller-workflow.yml">
# Copy this file to <repo>/.github/workflows/quality.yml.
# Never edit or overwrite an existing workflow file. Add this as a NEW file only.
#
# The two command inputs are trusted literals: they must be written here in the
# workflow file, never built from PR titles, commit messages or issue text.

name: Quality gate

on:
  push:
    branches: [main, master]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  quality:
    uses: elyasyy23-lgtm/Quality-Core/.github/workflows/gitnexus-quality.yml@main
    with:
      node-version: '24'
      content-retention: 'none'
      setup-command: 'npm ci --legacy-peer-deps'
      test-command: 'npm test --if-present'
      # playwright: true   # enable only for web repos with a test:e2e script
      # repomix: false     # enable only after .repomixignore exists in the caller repo
</file>

</files>
