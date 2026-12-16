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
