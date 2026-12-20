# vinted-auto

**Languages:** [Español](../../README.es.md) · English

Local system for preparing, reviewing, and—when official access is available—synchronizing Vinted item listings. The project began as a conservative Firefox extension and is evolving toward an API-first architecture with multimodal vision, human review, and controlled automation.

The main rule has not changed: **uncertain data never becomes a fact, and nothing is published without human control**.

## Project status

| Area | Status | Current scope |
|---|---|---|
| Local MVP and drafts | Implemented | IndexedDB drafts, photos, deterministic generation, and review. |
| Firefox extension | Partially implemented | Detects Vinted pages and provides conservative completion for recognized fields. |
| XLSX import and local queue | Implemented | Validation, generation/fallback, dry-run, cancellation, states, and receipts. |
| `vinted-batch-preparer` skill | Implemented | Prepares validated batches without publishing. |
| Real batch preparation in Vinted | Pending | The local queue is not yet connected end-to-end to Vinted. |
| Remote draft persistence | Not evidenced | The reliable state remains `prepared-for-review`. |
| Backend and official API | Planned | Depends on allowlisted access to Vinted Pro Integrations. |
| Photo-copy skill | Planned | `vinted-photo-copy` has not been implemented yet. |
| Automatic publishing | Out of scope | Publishing remains a separate human action. |

## Implemented work

### Local drafts and listings

- Create, update, list, and archive drafts in IndexedDB.
- Keep local versions without presenting a draft as published.
- Generate titles and descriptions through deterministic rules.
- Keep confirmed, suggested, edited, and pending data separate.
- Validate required fields before considering a listing prepared.
- Create editable reply drafts without sending them.

### Photos

- Add photos without modifying the originals.
- Rotate, crop, and adjust exposure and contrast.
- Create and approve processed variants.
- Detect low resolution, darkness, approximate sharpness, and fingerprint duplicates.
- Keep working photos outside Git.

### Batch processing from Excel

The `NN-VINTED-001` flow already provides locally:

- XLSX import and export.
- Stable identity through `row_id`.
- Path validation within an authorized root.
- Editable overrides that survive the Excel round trip.
- Structured generation through an LLM adapter or deterministic fallback.
- A sequential queue with dry-run, cancellation, states, errors, and receipts.
- The [`vinted-batch-preparer`](skills/vinted-batch-preparer/SKILL.md) Pi skill.

The flow can create local drafts and prepare results for review. It does not yet evidence that a batch has been saved as real drafts inside Vinted.

### Current Firefox and Vinted integration

The manifest requests limited access to:

```text
https://www.vinted.es/*
```

The extension installs content scripts that:

- Conservatively detect the page and observed fields.
- Keep photos and category as manual steps.
- Allow working with a limited set of safe fields.
- Stop on an ambiguous or incompatible form.

The current integration does **not**:

- Automate login or CAPTCHA.
- Read or export cookies, passwords, or tokens.
- Publish items.
- Send messages.
- Accept offers.
- Yet demonstrate that Vinted persisted a remote draft.

## Change of direction

The project's first direction centered on a Firefox extension that prepared the Vinted form from local data. That base remains useful, but it is no longer the target architecture for complete automation.

The current direction is:

1. **Backend as authority:** items, revisions, photos, states, errors, and idempotency live outside a conversation or skill.
2. **Official API as the only automatic upload channel:** it will not be replaced with scraping, browser bots, or private endpoints.
3. **Structured multimodal vision:** photos produce observations with confidence, evidence, and abstention.
4. **Official ontologies:** categories, sizes, colors, condition, and parcel size resolve against valid Vinted IDs.
5. **Human review before submission:** brand, size, condition, defects, material, price, and conflicts require confirmation.
6. **Draft-first:** the first official integration will create drafts, not automatic publications.
7. **Webhooks and reconciliation:** sales and external changes will update inventory without duplicating effects.
8. **Skills as an operational layer:** skills invoke stable contracts; they do not duplicate the business engine.
9. **Optional MCP:** it may expose safe operations to agents once the backend and its commands are stable.

```text
Photos and minimum data
  → structured visual analysis
  → title and description proposal
  → ontology mapping
  → validation
  → human review
  → draft through the official API
  → webhooks and reconciliation
```

### External condition: Vinted Pro Integrations

The official API is available only to allowlisted Vinted Pro businesses. Until that access is obtained and verified:

- The system will continue to work in local/preparation mode.
- It will not promise automatic uploading.
- It will not implement a browser bot as a substitute.
- The API-first integration will remain planned.

## Initiatives

| ID | Initiative | Actual status |
|---|---|---|
| [`NN-VINTED-001`](implementations/vinted-batch-excel/plan.md) | Batch preparation from Excel | Local components implemented; real Vinted connection pending. |
| [`NN-VINTED-002`](implementations/vinted-auto/plan.md) | Backend and Vinted Pro API | Planned and conditioned on an allowlist. |
| [`NN-VINTED-003`](implementations/vinted-photo-copy-skill/plan.md) | Title and description skill from photos | Planned; not yet implemented. |

The complete index is at [`docs/implementations/INDEX.md`](implementations/INDEX.md).

## Repository structure

```text
extension/
  content/              conservative detection and completion
  features/batch/       XLSX contracts, queue, and runner
  features/listing/     deterministic listing generation
  features/llm/         structured adapter and fallback
  features/photos/      image processing and quality
  lib/                  draft contract and persistence
  workbench/            local review workbench
  messages/             local reply drafts

skills/
  vinted-batch-preparer/

docs/
  implementations/      plans and user stories
  en/                   complete English mirror

odd/tasks/              ODD continuity and evidence
```

## Prepare the environment

```bash
npm install
npm test
```

## Load temporarily in Firefox

1. Open `about:debugging`.
2. Enter **This Firefox**.
3. Choose **Load Temporary Add-on**.
4. Select `extension/manifest.json`.
5. Open the Vinted Auto icon and choose the review workbench or reply drafts.

The extension uses the local storage of the Firefox profile where it is temporarily loaded.

## Use the review workbench

From the local workbench you can:

- Create or open a draft.
- Add and process photos.
- Generate deterministic suggestions.
- Review safe and pending fields.
- Import an XLSX file to create local drafts per row.
- Edit the listing before any external preparation.

XLSX import does not publish or evidence that items have been saved in Vinted.

## Verify a local photo

Working photos are ignored by Git. To run the complete flow with a local file:

```bash
npm run verify:photo -- photos/camisetarayas.jpeg
```

The verification loads the image into a local review-workbench instance, generates a variant, prepares the listing, and confirms the field summary. It does not open Vinted or modify the original file.

## Validate the Firefox package

```bash
npx --yes web-ext lint --source-dir extension --warnings-as-errors
```

## Run the tests

```bash
npm test
```

The current suite covers drafts, photos, listings, messages, the Vinted detector, safe completion, XLSX contracts, queue, runner, and batch skill.

## Security and privacy

- Login is not automated.
- Cookies, passwords, and tokens are not read or exported.
- Vinted access is limited to `https://www.vinted.es/*`.
- `Publish`, `Send`, and `Accept offer` are never clicked.
- Original photos remain intact.
- Suggestions do not turn missing data into facts.
- Ambiguous fields remain pending or require human review.
- Local paths and images are treated as sensitive data.
- A local path must never be sent to the multimodal provider.
- Any AI provider must be approved for retention, region, training, and cost.
- The manifest declares that the extension collects no data.

## Known limitations

- Batch preparation is not yet connected end-to-end to the real Vinted form.
- There is no reproducible evidence of remote draft persistence.
- The LLM adapter exists, but no production multimodal provider has been selected.
- The `vinted-photo-copy` skill is only planned.
- The backend, ontologies, webhooks, and API-first inventory are not implemented.
- Access to Vinted Pro Integrations has not been evidenced.
- Automatic publishing remains out of scope.

## Next steps

1. Confirm or request allowlisted access to Vinted Pro Integrations.
2. Manually validate the current conservative integration on real Vinted without publishing.
3. Connect one approved row from the local queue to the extension and record evidence.
4. Verify whether Vinted preserves a draft after reloading or leaving the form.
5. Implement `vinted-photo-copy` by reusing the photo pipeline and structured adapter.
6. Start the API-first backend only after passing the access, privacy, and sandbox gates.

## Documentation

- [Original product scope](plan.md)
- [Development phases](development-phases.md)
- [Initiative index](implementations/INDEX.md)
- [Spanish documentation](../../README.md)
