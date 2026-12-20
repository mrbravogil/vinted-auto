# Gaps — NN-VINTED-001

## G-01 — Outdated permissions documentation

`README.md` and some MVP documents describe the Vinted integration as disabled, while `extension/manifest.json` contains `host_permissions` and `content_scripts` for detection and conservative completion. The documentation must be updated to distinguish detection, preparation, and publication.

**Impact:** may mislead readers about the extension's actual scope.

## G-02 — Actual saving of Vinted drafts not evidenced

The local `loaded-in-vinted` state does not demonstrate that Vinted persisted a draft. Until a reproducible manual test, use `prepared-for-review` and not `saved-draft`.

## G-03 — LLM provider and image transfer undecided

It has not been decided whether to use a local model or an external provider, nor its retention, quota, cost, or image policy. Do not send images to an external service before resolving this gap.

## G-04 — Access to image paths

A path in Excel does not by itself grant a Firefox extension general filesystem access. Controlled import, an authorized root, or a local helper application must be defined.

## G-05 — Exchange format

The choice between XLSX and CSV has not yet been made. The logical model must be format-independent and the first implementation must choose one.

## G-06 — Vinted terms and limits

The current official sources on automation, rate limits, scraping, extensions, and account use still need to be consulted and recorded literally. The real batch remains blocked until that check.

## G-07 — Batch confirmation

The policy between per-row, small-batch, or full-batch confirmation has not been defined. The initial recommendation is one row at a time and mandatory dry-run.
