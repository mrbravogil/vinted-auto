---
name: vinted-batch-preparer
description: "Trigger: prepare Vinted batch, process Vinted Excel, create Vinted drafts, upload drafts from Excel. Runs a validated batch in dry-run or sequential preparation mode without publishing."
license: Apache-2.0
metadata:
  author: vinted-auto
  version: "1.0"
---

# Vinted Batch Preparer

## Activation Contract

Activate this skill only with a validated XLSX, an authorized image root, and a normal Firefox session opened by the user. Do not automate login or use cookies.

- **Source plan:** [NN-VINTED-001](../../implementations/vinted-batch-excel/plan.md)

## Hard Rules

- Run `dry-run` first and present the complete batch summary.
- Require a single human confirmation before preparing the complete batch.
- Process one row at a time; respect pause, cancellation, limits, and receipts.
- Complete only unambiguous fields; if the form changes, stop the row.
- Do not click `Publish`, `Send`, or `Accept offer`.
- Do not solve CAPTCHA, antibot, login, or Vinted limits.
- Do not mark `saved-draft`: use `prepared-for-review` until there is manual evidence.
- Do not send local paths, cookies, credentials, or complete prompts to logs.

## Decision Gates

| Situation | Action |
|---|---|
| Invalid row or image outside root | Mark error and continue without LLM. |
| Ambiguous field or category | Do not write; mark `blocked-human`. |
| Session closed or unexpected Vinted state | Pause the batch. |
| Cancellation | Do not start new rows; preserve the receipt. |
| Any indication of publishing | Abort immediately. |

## Execution Steps

1. Validate XLSX, schema, `row_id`, paths, and statuses.
2. Run dry-run and show the user rows, warnings, and estimated cost.
3. Wait for explicit confirmation of the complete batch.
4. Prepare rows sequentially through the extension.
5. Record every transition and receipt without secrets.
6. Stop before publishing and return the result for each row.

## Output Contract

Return `batch_id`, mode, processed rows, statuses, completed/pending fields, errors, cancellation, LLM provider/model, and residual risks. Always distinguish `prepared-for-review` from `saved-draft`.

## References

- [Plan](../../implementations/vinted-batch-excel/plan.md)
- [User story](../../implementations/vinted-batch-excel/user-story.md)
