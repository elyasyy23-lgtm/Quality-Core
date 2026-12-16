# Skill: Persian Semantic & Cultural QA

Use this skill before merging Persian/RTL UI copy in any `elyasyy23-lgtm` repo that calls the central Quality-Core workflow. The same rules run automatically in CI via `checks/persian-qa/index.mjs`.

## What it checks

- `share-vs-subscription` (critical): `اشتراک` used where sharing is meant. Never confuse `اشتراک` (subscription) with `اشتراکگذاری` / `به اشتراک گذاشتن` (sharing).
- `literal-translation` (warning): calques such as `نگاه میدارد` for “keeps”.
- `religious-guarantee` (critical): guaranteed reward claims such as `حتماً ثواب` or `تضمین پاداش`.
- `religious-claim` (needs approval): context-dependent Islamic/cultural wording. Requires a recorded human approval record before strict release.
- `persian-typography` (warning): Arabic yeh `ي` instead of Persian yeh `ی`.
- `persian-numerals` (warning): Arabic-Indic digits `٠-٩` instead of Persian digits `۰-۹`.

## Mandatory regression case

- English: `Every share keeps this app free.`
- Incorrect: `هر اشتراک این برنامه را رایگان نگاه میدارد.`
- Acceptable: `با هر بار به اشتراک گذاشتن این برنامه، به رایگان ماندن آن کمک میکنید.`
- Acceptable: `به اشتراکگذاشتن این برنامه، گامی در حمایت از رایگان ماندن آن است.`
- Optional Islamic alternative (needs recorded approval): `با معرفی این برنامه به دیگران، در گسترش یاد خدا سهیم شوید؛ شاید این کار زمینهساز خیری ماندگار باشد.`

## Review workflow

1. Run `node checks/persian-qa/index.mjs --root . --report quality-report/persian-qa.json`.
2. Read the report. Findings carry `ruleId`, `severity`, `file`, `line`, `column`, `match`, `suggestion` and `status`; full source lines are never exported.
3. Fix all `critical` findings before merge.
4. For `needs_approval`, have a qualified human reviewer approve the exact wording and add a record to `persian-qa-approvals.json` in the caller repo:

```json
{
  "approved": [
    {
      "fingerprint": "<sha256 from report>",
      "approver": "<name>",
      "date": "<YYYY-MM-DD>",
      "reason": "<short reason>"
    }
  ]
}
```

5. Set `persian-qa-strict-approvals: true` in the caller workflow when unapproved religious/cultural wording must block the gate. Critical findings always block regardless of this input.

## Safety rules

- Do not invent religious evidence or claim guaranteed spiritual rewards.
- Prefer natural Persian phrasing over literal translations.
- Keep wording aligned with the UI action: sharing, subscribing, donating and reviewing are different actions.
- Validate half-spaces, punctuation, RTL layout and Persian numerals in the visual review too; the automated checker covers the unambiguous cases.
