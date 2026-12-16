# Integration guide

## Rules

1. Add a **new** file at `<repo>/.github/workflows/quality.yml` from `templates/caller-workflow.yml`.
2. Never overwrite or rename an existing workflow.
3. Never add application source, tokens, keystores or private data to Quality-Core.
4. Keep `content-retention: 'none'` for private repos.
5. Only enable `repomix: true` after copying `templates/.repomixignore.example` to `<repo>/.repomixignore`.
6. Only enable `playwright: true` for repos that have a `test:e2e` npm script.
7. Persian semantic and cultural QA always runs; there is no disable input.
8. For context-dependent Islamic/cultural wording, commit `persian-qa-approvals.json` in the caller repo (format in `skills/persian-semantic-qa/SKILL.md`) and set `persian-qa-strict-approvals: true` when unapproved wording must block the gate.

## Inputs

| Input | Default | Notes |
|---|---|---|
| `test-command` | `''` | Trusted literal; the actual regression gate. Empty means tests are skipped. |
| `setup-command` | `''` | Trusted literal; dependency install before tests. |
| `node-version` | `24` | GitNexus requires >=22.18 on 22.x or >=24.11. Caller builds keep their own Node versions. |
| `content-retention` | `none` | `none` = graph only, `symbol` = snippets, `full` = source text. |
| `playwright` | `false` | Runs `npm run test:e2e` only when that script exists. |
| `repomix` | `false` | Requires `.repomixignore` in the caller repo. |
| `persian-qa-strict-approvals` | `false` | Fails unapproved `needs_approval` findings; critical findings always fail. |
| `persian-qa-module-ref` | pinned SHA | Quality-Core commit that supplies the checker; do not point to a moving branch. |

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
