# Implementation plan — batch preparation of Vinted listings from Excel

| Field | Value |
|---|---|
| Initiative ID | `NN-VINTED-001` |
| Initiative status | `planned` |
| Priority | `P1` |
| Modules | `extension/`, `skills/`, `docs/` |
| Owner | `vinted-auto` owner / Pi coordination |
| Participants | Configurable LLM provider, Firefox extension, and canonical skill |
| User story/spec | [user story](user-story.md) |
| Last review | 2026-12-14 |

## Table of contents

1. [Executive summary](#1-executive-summary)
2. [Goals and non-goals](#2-goals-and-non-goals)
3. [Context and evidence](#3-context-and-evidence)
4. [Scope by module](#4-scope-by-module)
5. [Design](#5-design)
6. [Work units](#6-work-units)
7. [Implementation phases](#7-implementation-phases)
8. [Tracking and evidence](#8-tracking-and-evidence)
9. [Testing strategy](#9-testing-strategy)
10. [Risks and mitigations](#10-risks-and-mitigations)
11. [Rollout, rollback, and cancellation](#11-rollout-rollback-and-cancellation)
12. [Documentation and traceability](#12-documentation-and-traceability)
13. [Closing checklist](#13-closing-checklist)

## 1. Executive summary

`NN-VINTED-001` extends the local `vinted-auto` MVP with an Excel-based batch flow. The user will enter an image path and, optionally, a brief description; the application will validate the row, generate title, description, and attribute proposals through an LLM adapter, export an editable file, and reimport confirmed changes.

A local skill will prepare each row's data and the extension will complete unambiguous fields in the form open in Vinted. The system will stop before publishing. The assumption that Vinted allows a draft to be truly saved through automated interaction is not evidenced: until verified, the only authorized result will be `prepared-for-review`.

## 2. Goals and non-goals

### Verifiable goals

| ID | Goal | Evidence |
|---|---|---|
| OBJ-01 | Import a template with an image path and optional description. | Fixtures and contract test. |
| OBJ-02 | Generate an editable, reimportable enriched file. | Round-trip test and fixture. |
| OBJ-03 | Keep suggestions, edits, and confirmations separate. | Provenance test. |
| OBJ-04 | Process a batch with states, idempotency, pause, cancellation, and receipts. | State-machine tests. |
| OBJ-05 | Prepare unambiguous fields in Vinted without publishing or sending. | Offline fixture and limited manual test. |
| OBJ-06 | Run the flow through a Pi skill with minimum permissions and dry-run. | Offline skill validation. |

### Non-goals

- Publish items, send messages, or accept offers.
- Automate login, CAPTCHA, or antibot controls.
- Promise that the prepared form was saved as a real draft.
- Create a general Vinted scraper.
- Fix an LLM provider before resolving privacy, retention, quota, and cost.
- Replace `draft-contract.js`, IndexedDB, or the photo pipeline without evidence.

### Decisions and alternatives

| ID | Decision | Alternatives | Current rationale | Re-evaluation |
|---|---|---|---|---|
| DEC-01 | The application/skill is the batch authority; the extension is a UI adapter. | All logic in the content script. | Reduces permissions and facilitates testing. | If Firefox prevents the local bridge. |
| DEC-02 | Extend the existing draft contract with a batch adapter. | Second incompatible model. | Avoids unnecessary duplication and migrations. | If the schema requires a major version. |
| DEC-03 | Separate generated, edited, and confirmed data. | Treat LLM output as definitive. | Required for auditing and human review. | Only with an explicit change to the human gate. |
| DEC-04 | Use `prepared-for-review` until persistence in Vinted is verified. | Call it `saved-draft`. | There is insufficient evidence. | After a reproducible manual test. |
| DEC-05 | Implement XLSX first and leave CSV as a later extension. | Implement both immediately. | The user will edit directly in Excel; the logical model remains separate from the format. | When a concrete CSV use case exists. |
| DEC-06 | Configurable external LLM provider, with explicit authorization per run. | Fix a provider or use only a local LLM. | Enables vision from the first flow without coupling the architecture or sending images by default. | If privacy, retention, quota, or cost are unacceptable. |
| DEC-07 | One confirmation after a dry-run of the full batch; sequential and cancellable execution. | Confirmation per row or in small batches. | The user prioritizes automating all Excel drafts while keeping publication manual. | If the real test shows errors, limits, or ambiguous behavior. |

## 3. Context and evidence

- **Verified current state:** the MVP already has a draft contract, IndexedDB, photo processing, deterministic generation, a local fixture, detection, and conservative completion in [MVP](../../odd/tasks/vinted-extension-mvp.md). The suite and lint were verified in earlier commits; the state does not yet evidence Excel, LLM, batches, or actual saving in Vinted.
- **Requirements source:** [user story](user-story.md) and the user's decision recorded in the ODD history.
- **Related plan:** [Extension MVP](../../odd/tasks/vinted-extension-mvp.md).
- **Gaps:** [initiative gaps](../../gaps/vinted-batch-excel.md).
- **User-confirmed decisions (2026-12-14):** XLSX first and CSV later; configurable external provider; dry-run and one confirmation for the full batch.
- **Assumptions to validate:**

| ID | Assumption | Verification | What it blocks | If false |
|---|---|---|---|---|
| SUP-01 | Vinted allows the observed fields to be completed reliably after selecting a category. | Fixture + authorized manual test. | Phase 5. | Keep detection/review and update the adapter. |
| SUP-02 | A prepared form can be distinguished from a persisted draft. | Manual test of reload/exit in Vinted. | `saved-draft` transition. | Do not use that state; retain `prepared-for-review`. |
| SUP-03 | An explicit mechanism exists for the local application to access images. | Filesystem/import spike. | Phases 1–2. | Use a manual selector/import. |
| SUP-04 | The selected LLM provider supports vision, structured output, and an acceptable policy. | Comparison and fixture test. | Phase 2. | Use a deterministic fallback or alternative provider. |

### Prior analysis and confirmation

The critical proposal was presented to the user: Excel as the master source, local application + extension + skill, editable LLM generation, resumable queue, publication always manual, and separate verification of actual saving. The user confirmed: «el plan de parece bien, puedes empezar a ejecutar» (2026-12-14). Planning was delegated to the read-only planner and reviewed before these artifacts were created.

### Compliance context

| Surface | Source | Status and control |
|---|---|---|
| Vinted terms, rate limits, and automation | Current official source to be consulted before Phase 5 | Clauses are not invented; the real batch remains blocked until verification. |
| Image privacy and LLM provider | Provider policy to be chosen and quoted literally | Images are not sent until provider, retention, and transfer are approved. |
| Secrets and credentials | Project policy and Firefox | Do not read cookies, passwords, or tokens; deny-by-default permissions. |
| Financial risk | N/A — the system does not handle funds or financial operations. | Not applicable. |

## 4. Scope by module

| Module/path | Responsibility | Planned change | Out of local scope |
|---|---|---|---|
| `extension/lib/` | Contracts and persistence | Versioned batch adapter | Second database without justification |
| `extension/features/listing/` | Deterministic fallback and validation | Integrate provenance and suggestions | Replace fallback without tests |
| `extension/content/` | Vinted UI | Consume approved row and complete safe fields | Publish, send, CAPTCHA |
| `extension/workbench/` | Local review | Import/review/export batch | External data authority |
| `skills/vinted-batch-preparer/` | Pi skill | Dry-run, queue, limits, and receipts | Wrappers for other runtimes |
| `docs/` | Contracts and evidence | Schemas, user story, plan, and gaps | Document capabilities not implemented |

## 5. Design

### Flow and boundaries

```text
Excel/XLSX o CSV
  → importador local
  → validador de filas + raíz de imágenes autorizada
  → cola persistente
  → adaptador LLM o fallback determinista
  → archivo enriquecido editable
  → reimportación y confirmación humana
  → skill en dry-run / ejecución limitada
  → extensión Firefox
  → formulario Vinted
  → prepared-for-review
```

### Contracts

#### Logical file `vinted-batch-input.v1`

| Field | Required | Rule |
|---|---:|---|
| `row_id` | Yes | Unique and stable. |
| `image_path` | Yes | Must be under an authorized root. |
| `short_description` | No | User input, preserved. |
| `user_override_title` | No | Takes precedence over a generated suggestion. |
| `user_override_description` | No | Takes precedence over a generated suggestion. |
| `status` | No | Controlled by the system; do not trust arbitrary file values. |
| `notes` | No | Not sent to the LLM unless explicitly decided. |

The enriched representation will add `batch_id`, `schema_version`, `image_hash`, `generated_*`, `user_edited_*`, `confirmed_*`, `generation_status`, `vinted_preparation_status`, `error_code`, `error_message`, provider/model, `prompt_version`, and timestamps.

#### LLM contract

Input: authorized image or permitted representation, brief description, confirmed fields, and output schema. Validated JSON output: `title`, `description`, `attributes`, `missing_fields`, `warnings`, and `model_metadata`. Unknown fields are rejected; confidence does not equal confirmation; abstention is required when information is insufficient.

#### Queue

States: `pending`, `validating`, `ready-for-generation`, `generating`, `generated`, `awaiting-user-edit`, `approved-for-vinted`, `preparing-vinted`, `prepared-for-review`, `saved-draft-unverified`, `completed`, `failed`, `cancelled`, `blocked-human`.

Idempotency key: `batch_id + row_id + contract_version`. The queue does not repeat an external preparation without checking the previous state.

#### Skill

The canonical skill will be created only at `skills/vinted-batch-preparer/SKILL.md`, loaded directly by Pi and linked to the plan according to the traceability template. It will have mandatory dry-run, access only to an authorized image root and configured output, without cookies, credentials, or publication actions.

### Data and state

- **Primary authority:** local queue and the application's versioned contract.
- **Persistence:** IndexedDB for drafts/queue; enriched Excel as an editable and exportable artifact.
- **Sensitive data:** paths, images, and generated text; redacted logs without secrets.
- **Idempotency:** batch/row/contract key.
- **Generated data:** configured local directory; not uploaded to the repository.

### Observability and cost

Each run records `run_id`, `batch_id`, `row_id`, transition, timestamps, provider/model, prompt version, and structured error. It does not record complete prompts, images, cookies, or tokens. Concurrency and the number of LLM calls will be configurable limits; the provider is fixed only after the quota, privacy, and cost gate.

## 6. Work units

| Unit | Owner | Output | Dependency | Handoff |
|---|---|---|---|---|
| WU-01 | Coordinator | audit and gaps | Existing MVP | approved reuse matrix |
| WU-02 | Coordinator + user | XLSX/CSV and LLM decision | WU-01 | recorded decisions |
| WU-03 | Local implementation | schemas and fixtures | WU-02 | green contract tests |
| WU-04 | Local implementation | LLM adapter + fallback | WU-03, provider decision | validated structured output |
| WU-05 | Local implementation | controlled image access | WU-02 | authorized-root test |
| WU-06 | Local implementation | queue, idempotency, and receipts | WU-03 | pause/cancellation tests |
| WU-07 | Pi skill | canonical skill and validator | WU-03, WU-06 | offline validation |
| WU-08 | Extension | consumption of approved row | WU-06 | safe-field fixture |
| WU-09 | User + coordinator | Vinted gate | WU-08, compliance | reproducible manual evidence |

## 7. Implementation phases

### Preconditions

- Plan approved (this document).
- Decide the initial format, LLM provider/mode, and image-access policy before the corresponding implementation.
- Keep publication and sending out of scope.

### Phase 1 — Contracts and import

**Result:** a minimal file is validated and converted into internal rows without losing `row_id` or authorized paths.

- Create versioned schema and template.
- Implement the chosen import/export.
- Validate paths, duplicates, types, and isolated errors.
- Add editable round-trip.

**Reversibility:** remove the importer without touching the draft contract or extension.

### Phase 2 — Assisted generation

**Result:** a valid batch produces editable suggestions with provenance, warnings, and fallback.

- Compare/select provider or local mode.
- Implement a structured adapter and abstention.
- Preserve existing rules as fallback.
- Export/reimport generated and edited fields.

**Reversibility:** disable the LLM and use the deterministic fallback; preserve rows and receipts.

### Phase 3 — Queue and skill

**Result:** the batch is resumable, cancellable, idempotent, and executable in dry-run.

- State machine and receipts.
- Rate/concurrency/cost limits.
- Canonical Pi skill and offline validation.
- Cancellation and recovery when the extension closes.

**Reversibility:** stop the queue and preserve `pending`/`cancelled`; do not automatically revert external actions.

### Phase 4 — Assisted preparation in Vinted

**Result:** an approved row completes unambiguous fields and remains `prepared-for-review` without publishing.

- Adapt the extension to the row contract.
- Keep ambiguous categories and photos under manual review until there is safe evidence.
- Process one row at a time initially.
- Record completed/omitted fields.

**Reversibility:** return to read-only detection mode and disable the skill.

### Phase 5 — Gate and limited batch

**Result:** manual evidence about actual persistence, limits, and the behavior of a small batch.

- Consult and record official compliance sources.
- Run an authorized test row.
- Check whether reload/exit preserves a real draft.
- Only if evidence permits, test a small batch with pause and cancellation.

**Reversibility:** no external rollback is assumed; stop before publishing and preserve receipts.

## 8. Tracking and evidence

### Implementation tracking

| Field | Value |
|---|---|
| Development branch | `feat/vinted-batch-excel` — to be created |
| Integration | `pending` |

| Unit/phase | Status | Commit/evidence | Last update |
|---|---|---|---|
| WU-01 | `done` | MVP audit in planner draft | 2026-12-14 |
| WU-02 | `blocked` | XLSX/CSV, LLM, and filesystem decision pending | 2026-12-14 |
| WU-03 | `done` | `extension/features/batch/xlsx-batch.js`, `test/xlsx-batch.test.mjs`; 43 global tests passed | 2026-12-14 |
| WU-04 | `done` | `extension/features/llm/llm-listing-generator.js`, `test/llm-listing-generator.test.mjs`; 48 global tests passed | 2026-12-14 |
| WU-05 | `done` | `extension/features/batch/batch-queue.js`, `test/batch-queue.test.mjs`; sequential queue, dry-run, cancellation, and basic idempotency verified | 2026-12-14 |
| WU-06 | `done` | `skills/vinted-batch-preparer/SKILL.md`, `test/batch-skill.test.mjs`; skill with dry-run, confirmation, and verified limits | 2026-12-14 |
| WU-07 | `done` | `extension/features/batch/batch-runner.js`, `test/batch-runner.test.mjs`; XLSX→fallback/generation→dry-run and image error verified | 2026-12-14 |
| WU-08 | `in progress` | The local workbench can already import XLSX and create local drafts; consuming a row from the extension in Vinted is still missing | 2026-12-14 |
| WU-09 | `pending` | to be created | 2026-12-14 |

### Initial checklist

- [x] T-01 — Decide XLSX first, configurable external provider, and full-batch confirmation after dry-run.
- [ ] T-02 — Define concrete provider, privacy, and LLM contract.
- [ ] T-03 — Implement XLSX import/export.
- [ ] T-04 — Implement structured generation and fallback.
- [ ] T-05 — Implement queue and receipts.
- [ ] T-06 — Create and validate Pi skill.
- [ ] T-07 — Integrate row consumption in extension.
- [ ] T-08 — Run Vinted manual gate.

### Evidence log

| Date | Procedure | Scope | Result | Limitations |
|---|---|---|---|---|
| 2026-12-14 | Reading the MVP and delegated planning | Reuse and scope | `documented` | No new code from this initiative was executed. |
| 2026-12-14 | `node --test test/xlsx-batch.test.mjs` | XLSX contract, validation, and round-trip | passed: 4/4 | Uses `read-excel-file` without production vulnerabilities; the XLSX writer is internal and has no external ZIP dependency. |
| 2026-12-14 | `npm test && npm audit --omit=dev && git diff --check` | Full suite and dependency security | passed: 43 tests, 0 vulnerabilities, clean diff | Does not yet validate an LLM provider or real Vinted. |
| 2026-12-14 | `node --test test/llm-listing-generator.test.mjs` and `npm test` | LLM adapter, structured validation, fallback, and overrides | passed: 5 focused tests and 48 global tests | No external provider was called; the configurable interface remains without credentials. |
| 2026-12-14 | `npm test && npm audit --omit=dev && git diff --check` | Queue, skill, runner, and regressions | passed: 55 tests, 0 vulnerabilities, clean diff | The queue is not yet connected to an LLM provider or the real batch extension. |
| 2026-12-14 | Local Playwright test: importing `/tmp/vinted-batch-input.xlsx` in `workbench/index.html` | XLSX import in the Firefox workbench and local draft creation | passed: 1 row imported; title and description visible | Does not access Vinted; the real batch extension remains pending. |
| 2026-12-14 | `npm test && npm audit --omit=dev && npx --yes web-ext lint --source-dir extension --warnings-as-errors && git diff --check` | Browser reader bundle and Firefox package | passed: 55 tests, 0 vulnerabilities, 0 warnings, clean diff | Does not validate an external LLM provider or actual Vinted draft persistence. |

### Blockers and residual risks

| ID | Blocker | Impact | Owner | Next step | Status |
|---|---|---|---|---|---|
| BR-01 | XLSX contract implemented; LLM provider and image-access decisions are still needed to use it in a batch | Blocks WU-04 | Coordinator | Define LLM adapter and filesystem policy | `accepted` |
| BR-02 | Concrete provider, retention, and image transfer remain unselected | Blocks activation of the real adapter | User + coordinator | Implement interface/mock and compare providers before activation | `accepted` |
| BR-05 | The skill already has a local XLSX→dry-run runner and the workbench imports XLSX, but it is not yet connected to the real batch extension | Blocks batch Vinted preparation | Coordinator | Integrate WU-08 with the queue and test one real row without publishing | `open` |
| BR-03 | Actual Vinted draft persistence is not evidenced | Blocks `saved-draft` | User + coordinator | Manual test in Phase 5 | `open` |
| BR-04 | TOS/rate limits are not documented | Blocks real batch | Coordinator | Verify official sources | `open` |

## 9. Testing strategy

| Level | Cases | Expected evidence |
|---|---|---|
| Unit | normalization, schema, states, provenance | deterministic tests |
| Contract | valid file, unknown columns, types, duplicates | positive/negative fixtures |
| LLM | incomplete/invented JSON, timeout, abstention | mock adapter and explicit rejection |
| Local integration | import → generate → edit → reimport → draft | round-trip test |
| Queue | retry, pause, cancellation, double execution | receipts and states |
| Security | root, symlink, unreadable file, secret in log | rejection tests |
| Extension | unambiguous field, missing selector, changed form | local fixture |
| Manual/E2E | one real row without publishing | procedure and capture/log |
| Compliance | terms/limits/permissions | literal citation, URL, and date |

## 10. Risks and mitigations

| Risk | Mitigation | Contingency |
|---|---|---|
| LLM invents attributes | Structured JSON, abstention, review | Deterministic fallback and pending state |
| Provider retains images | Configurable provider and privacy gate | Local mode/fallback |
| Excel breaks types/formulas | Schema and round-trip | Export a new file |
| Wrong field | Conservative matching and fail-closed | Stop row |
| Vinted does not save drafts | `prepared-for-review` state | Manual review |
| DOM changes | Fixtures and incompatibility detector | Read-only |
| Duplicates/cost | Keys, limits, and receipts | Cancel batch |
| Path exposes data | Explicit root and redacted logs | Reject row |

## 11. Rollout, rollback, and cancellation

- **Activation:** local and dry-run first.
- **Rollout:** one row, small batch, and then limited batch only with evidence.
- **Rollback:** disable the skill and return to detection/review; do not assume external undo.
- **Cancellation:** do not start new rows, stop at a safe point, and mark the rest `cancelled`.
- **Abort:** ambiguous selector, unvalidatable response, uncertain session, loss of traceability, or signs of publication.

## 12. Documentation and traceability

- [x] [User story](user-story.md) created.
- [x] Plan created and recorded in this initiative.
- [x] [Gaps](../../gaps/vinted-batch-excel.md) created.
- [ ] `odd/tasks/vinted-batch-excel.md` and mirror created.
- [ ] Local `docs/implementations/INDEX.md` updated.
- [ ] `CHANGELOG.md` updated when visible behavior exists, or `N/A` during this documentation phase.
- [ ] Canonical skill created only when implementing WU-07.
- [ ] Schemas and fixtures created during WU-03.

## 13. Closing checklist

- [ ] Scope implemented and criteria traced to evidence.
- [ ] Assumptions verified or reclassified.
- [ ] Compliance with literal citations and date.
- [ ] Tests and limitations recorded.
- [ ] Publication and sending remain out of scope.
- [ ] Final state recorded as `done`, `blocked`, `superseded`, or `rejected`.
