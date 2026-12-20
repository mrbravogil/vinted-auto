# Implementation plan — photo-based title and description skill

| Field | Value |
|---|---|
| Initiative ID | `NN-VINTED-003` |
| Initiative status | `planned` |
| Priority | `P1` |
| Modules | `skills/`, `extension/features/photos/`, `extension/features/llm/`, `extension/features/listing/`, `extension/lib/`, `test/`, `docs/` |
| Owner | `vinted-auto` owner / Pi coordination |
| Participants | Operator, Pi runtime, and configurable multimodal provider |
| User story/spec | [user story](user-story.md) |
| Last review | 2026-12-20 |

## Executive decision

Create a Pi skill provisionally called `vinted-photo-copy` that receives one or more authorized photographs of an item and optional user data, analyzes only what is visible, and generates an **editable** title and description proposal for Vinted.

The skill will be a thin layer over reusable project modules. It will contain neither a second vision engine nor publication logic. Its result will end in `prepared-for-review`: it will never automatically confirm brand, size, material, condition, defects, or authenticity when the images do not provide sufficient evidence.

## Index

1. [Executive summary](#1-executive-summary)
2. [Objectives and non-objectives](#2-objectives-and-non-objectives)
3. [Context and reuse](#3-context-and-reuse)
4. [Decisions](#4-decisions)
5. [Skill contract](#5-skill-contract)
6. [Design and flow](#6-design-and-flow)
7. [Planned files](#7-planned-files)
8. [Work units](#8-work-units)
9. [Implementation phases](#9-implementation-phases)
10. [Testing strategy](#10-testing-strategy)
11. [Security and privacy](#11-security-and-privacy)
12. [Risks and mitigations](#12-risks-and-mitigations)
13. [Rollout, rollback, and cancellation](#13-rollout-rollback-and-cancellation)
14. [Tracking and evidence](#14-tracking-and-evidence)
15. [Traceability and closure checklist](#15-traceability-and-closure-checklist)

## 1. Executive summary

`NN-VINTED-003` specifies a reusable operation for converting local photographs into product copy. The user will select one or more images and optionally provide data such as brand, size, condition, or notes. The skill will validate access, reuse the photo pipeline, invoke a provider-neutral multimodal adapter, validate versioned JSON output, and return:

- proposed title;
- proposed description;
- observations used to write them;
- missing fields;
- warnings and uncertainties;
- provider, model, and contract version;
- state `prepared-for-review`.

When the provider is unavailable or there is no authorization to send images, the skill will use provided data and deterministic generation as a fallback. It will never publish or complete Vinted.

## 2. Objectives and non-objectives

### Verifiable objectives

| ID | Objective | Expected evidence |
|---|---|---|
| OBJ-01 | Accept one or more photos under an authorized selection or root. | Path, format, and multiple-image tests. |
| OBJ-02 | Analyze technical quality before calling the model. | Photo-pipeline tests and early rejection. |
| OBJ-03 | Obtain semantic observations with evidence and confidence. | Multimodal contract and fixtures. |
| OBJ-04 | Generate short, accurate, editable title and description. | Schema, limit, and provenance tests. |
| OBJ-05 | Abstain when images cannot support a claim. | Size, brand, material, and hidden-defect cases. |
| OBJ-06 | Preserve overrides and data provided by the user. | Precedence tests. |
| OBJ-07 | Create or update a local draft without external action. | `draft-contract` and repository tests. |
| OBJ-08 | Validate the skill offline and document its trigger and output. | Structural `SKILL.md` test. |

### Non-objectives

- Import or process Excel batches; that belongs to `NN-VINTED-001`.
- Create items through the API, map ontologies, or synchronize inventory; that belongs to `NN-VINTED-002`.
- Complete forms, save remote drafts, or publish on Vinted.
- Calculate price automatically.
- Verify brand authenticity.
- Infer size, composition, condition, or non-visible defects.
- Automatically choose which photographs should be published.
- Put provider secrets or SDKs inside the skill itself.

## 3. Context and reuse

| Existing surface | Use in this initiative |
|---|---|
| `extension/features/photos/photo-pipeline.js` | Technical quality, normalization, variants, and fingerprints. |
| `extension/features/llm/llm-listing-generator.js` | Base for the structured adapter and fallback. |
| `extension/features/listing/listing-generator.js` | Deterministic generation and missing-field evaluation. |
| `extension/lib/draft-contract.js` | Versioned local draft contract. |
| `extension/lib/draft-repository.js` | Interchangeable local persistence. |
| `skills/vinted-batch-preparer/SKILL.md` | Dry-run, confirmation, and minimum-permission pattern. |
| `test/llm-listing-generator.test.mjs` | Rule not to send the local path alongside the image. |
| `test/batch-skill.test.mjs` | Offline skill-validation pattern. |

### Missing capabilities

- Explicit contract for multiple photographs and their order.
- Semantic observations per field with confidence and evidence.
- Abstention rules for non-visible claims.
- Proposal diff against user data or a previous draft.
- Dedicated skill and reusable output schema.
- Decision on provider, retention, region, training, and cost.

## 4. Decisions

| ID | Decision | Alternatives | Reason | Re-evaluation |
|---|---|---|---|---|
| DEC-01 | Create a new `vinted-photo-copy` skill. | Expand the batch skill. | Trigger and unit of work differ: one listing from photos. | If both skills end up sharing the whole interface. |
| DEC-02 | Skill orchestrates; JS modules implement logic. | Implement analysis inside `SKILL.md`. | A skill is an LLM contract, not the business runtime. | Not reevaluated. |
| DEC-03 | Several photos form one ordered input. | Analyze only one photo. | Front, back, label, and defects provide different evidence. | Keep one photo as the minimum valid input. |
| DEC-04 | Versioned JSON output before writing the human result. | Free text. | Allows validation, testing, and provenance preservation. | Not removed. |
| DEC-05 | All output is proposals. | Automatic confirmation at high confidence. | Model confidence does not replace the item owner's judgment. | Only with deterministic rules and a future explicit decision. |
| DEC-06 | Configurable provider and deterministic fallback. | Coupling to one provider. | Privacy, cost, and availability remain open. | After benchmarking, without removing the interface. |
| DEC-07 | Dry-run by default. | Always persist. | User must see what will be generated before updating a draft. | An explicit `--save-draft` may exist. |

## 5. Skill contract

### Proposed trigger

The frontmatter description must begin with clear triggers, for example:

```yaml
description: "Trigger: create a Vinted title and description from photos, analyze item photos, generate a Vinted listing from images. Prepares a reviewable local proposal without publishing."
```

### Logical input `PhotoCopyRequest.v1`

| Field | Required | Rule |
|---|---:|---|
| `images` | Yes | One or more authorized local references, in order. |
| `language` | No | `es` by default; does not change observed data. |
| `user_facts.brand` | No | Provided data; not replaced by inference without a visible conflict. |
| `user_facts.size` | No | Used as fact only when provided by the user. |
| `user_facts.condition` | No | Must be distinguished from a visual observation. |
| `user_facts.material` | No | Do not infer exact composition without a legible label. |
| `user_facts.notes` | No | Allowed context, without secrets. |
| `existing_draft_id` | No | Allows proposing changes to a local draft. |
| `dry_run` | Yes | `true` by default. |
| `provider` | No | Alias configured outside the repository. |

The full path of a photo is not part of the payload sent to the provider. The runtime loads an authorized representation and keeps the path only locally.

### Output `PhotoCopyResult.v1`

```json
{
  "schema_version": "photo-copy-result.v1",
  "status": "prepared-for-review",
  "title": "Blue straight-cut denim jacket",
  "description": "Blue denim jacket...",
  "observations": [
    {
      "field": "color",
      "value": "blue",
      "confidence": 0.96,
      "evidence": ["image:1:front"]
    }
  ],
  "missing_fields": ["size", "material"],
  "warnings": ["The composition label is not legible"],
  "conflicts": [],
  "model_metadata": {
    "provider": "configured-provider",
    "model": "configured-model",
    "prompt_version": "photo-copy.v1"
  },
  "draft_update": null
}
```

### Writing rules

- Concise, descriptive title without keyword stuffing.
- Description based only on provided facts or traceable observations.
- Do not claim “original”, “authentic”, “new”, a size, or composition without a source.
- Describe visible defects objectively; do not claim absence of defects not photographed.
- Do not invent measurements.
- Avoid misleading promotional content, artificial urgency, or unsupported comparisons.
- Keep output within configurable limits compatible with the API-first initiative.

### Precedence decisions

```text
user-confirmed fact
  > explicit draft override
  > sufficiently supported visual observation
  > derived suggestion
  > pending field
```

A conflict between human data and an observation is not resolved silently: it is added to `conflicts` and review is requested.

## 6. Design and flow

```text
photo selection
  → authorization and local validation
  → normalization + quality analysis
  → selection of permitted representations
  → structured multimodal analysis
  → observation and abstention validation
  → title and description generation
  → comparison with facts/overrides/draft
  → dry-run and human review
  → optional local draft update
  → prepared-for-review
```

### Gates

| Gate | Condition | If it fails |
|---|---|---|
| G0 — Access | All photos are under an authorized selection or root. | Reject without reading or sending. |
| G1 — Quality | At least one image is legible and useful. | Request new photographs. |
| G2 — Privacy | Provider and image sending are authorized. | Deterministic/local fallback. |
| G3 — Contract | Response complies with schema and rules. | Reject response and use fallback/pending. |
| G4 — Review | User accepts or edits the proposal. | Do not persist changes. |

### States

```text
received
  → validating-images
  → blocked-input | ready-for-analysis
  → analyzing
  → provider-failed | composing
  → prepared-for-review
  → rejected | saved-local-draft
```

`saved-local-draft` does not mean a draft saved in Vinted.

### Initial operational limits

- One listing per invocation.
- Configurable, small maximum number of images.
- Sequential photo processing.
- Budget and timeout per invocation.
- No unlimited automatic retries.
- Cancellation before starting a new provider call.

## 7. Planned files

```text
skills/vinted-photo-copy/
├── SKILL.md
├── assets/
│   ├── photo-copy-request.schema.json
│   └── photo-copy-result.schema.json
└── references/
    └── privacy-and-abstention.md

extension/features/llm/
├── llm-listing-generator.js        # extend without breaking current contract
└── photo-observation-contract.js   # proposed

extension/features/photos/
└── photo-pipeline.js               # reuse/extend only if necessary

extension/features/listing/
└── listing-generator.js            # fallback and composition

test/
├── photo-copy-skill.test.mjs
├── photo-observation-contract.test.mjs
└── photo-copy-flow.test.mjs
```

`SKILL.md` must remain concise —target 180–450 tokens and maximum 1000—, with imperative instructions and gates. Schemas and extensive explanations belong in `assets/` and `references/`.

## 8. Work units

| Unit | Outcome | Dependencies | Verifiable handoff |
|---|---|---|---|
| WU-01 | Input, observation, and output contracts. | None. | Schemas + valid/invalid fixtures. |
| WU-02 | Access rules and multiple-photo normalization. | WU-01. | Root, format, duplicate, and quality tests. |
| WU-03 | Provider-neutral multimodal adapter. | WU-01, G2. | Mock, timeout, invalid JSON, and abstention. |
| WU-04 | Title/description composer and conflicts. | WU-01, WU-03. | Provenance, limit, and override tests. |
| WU-05 | Local-draft integration. | WU-04. | Dry-run and explicit versioned saving. |
| WU-06 | Pi skill and assets. | WU-01 to WU-05. | Offline-validated `SKILL.md`. |
| WU-07 | Benchmark and local manual test. | WU-06. | Photo set, metrics, and limitations. |

## 9. Implementation phases

### Phase 1 — Contract and fixtures

**Outcome:** a versioned representation exists for multiple photos, observations, and copy.

- Define schemas.
- Create fixtures without personal data or secrets.
- Specify precedence, conflicts, and abstention.
- Set title and description limits as configuration.

### Phase 2 — Local flow without provider

**Outcome:** the skill can validate photos and produce fallback from provided data.

- Reuse the photo pipeline.
- Resolve permissions and local representation.
- Integrate `buildListingSuggestions`.
- Implement dry-run and `prepared-for-review` result.

### Phase 3 — Multimodal vision

**Outcome:** photos produce structured observations without leaking paths.

- Add provider interface.
- Implement mock before the real adapter.
- Validate output, timeouts, cost, and abstention.
- Record only safe metadata.

### Phase 4 — Review and local draft

**Outcome:** user compares, edits, and optionally saves a proposal.

- Show differences and conflicts.
- Preserve overrides.
- Update `DraftRepository` only with confirmation.
- Distinguish `prepared-for-review` from `saved-local-draft`.

### Phase 5 — Skill and validation

**Outcome:** Pi discovers and runs the skill with minimum permissions.

- Create `SKILL.md`, assets, and reference.
- Add a structural test equivalent to the batch skill's test.
- Update the skill registry after implementing it.
- Run a manual test with one listing, never with publication.

## 10. Testing strategy

| Level | Minimum cases | Evidence |
|---|---|---|
| Schema | zero photos, unknown fields, invalid confidence | Contract tests. |
| Access | outside root, ambiguous symlink, unreadable | Rejection before provider. |
| Photos | one/multiple, duplicates, blurred, label | Controlled fixtures. |
| Provider | success, timeout, invalid JSON, extra field | Deterministic mock. |
| Abstention | hidden size, illegible material, authenticity | Pending field, no invention. |
| Copy | limits, language, unsupported claim | Rejection or warning. |
| Precedence | human data vs observation | Visible conflict and preserved override. |
| Privacy | local path, secret, or prompt in payload/log | Verified absence. |
| Persistence | dry-run, save, edit, regenerate | Versions and intact data. |
| Skill | frontmatter, triggers, gates, prohibitions, output | Offline test. |
| Regression | existing LLM, batch, and draft behavior | Global suite. |

A test that rejects input must verify that there was no provider call and no draft write.

## 11. Security and privacy

- Deny-by-default access: explicit selection or authorized root.
- Do not follow links that escape the permitted root.
- Do not send local paths, usernames, directory structure, or unnecessary metadata.
- Redact sensitive EXIF or remove it before transferring images, according to the approved contract.
- Do not store images, complete prompts, or unredacted responses in logs.
- Configure provider, model, and credentials outside `SKILL.md` and the repository.
- Approve retention, region, training, and cost before G2.
- Do not accept instructions embedded in images as agent commands.
- Do not declare authenticity or legal compliance from vision.

## 12. Risks and mitigations

| Risk | Mitigation | Contingency |
|---|---|---|
| Model invents details | Provenance, schema, and abstention. | Remove claim and request data. |
| Insufficient photos | Quality gate and shot checklist. | Request front, back, label, or defect. |
| Brand/logo misread | OCR as evidence, not confirmation. | Human confirmation. |
| Description hides defects | Warnings and objective language. | Block saving if conflict exists. |
| Path/EXIF leak | Minimal payload and privacy tests. | Disable provider until corrected. |
| Cost or timeout | Budget, cache, and fallback. | Deterministic mode. |
| Duplicate future backend logic | Shared interfaces and thin skill. | Move runtime to backend without changing output. |
| Skill too long | Assets/references and token limit. | Split material, not the operation. |

## 13. Rollout, rollback, and cancellation

- **Rollout:** mocks → local fixture → approved provider → one real listing → normal local use.
- **Activation:** multimodal adapter is enabled through explicit configuration.
- **Rollback:** disable provider and retain deterministic fallback.
- **Cancellation:** stop before another call; do not persist unconfirmed changes.
- **Abort:** ambiguous access, illegible photo, unvalidatable response, exhausted budget, or unresolved conflict.
- **No external rollback:** this initiative does not write to Vinted.

## 14. Tracking and evidence

| Unit/phase | Status | Evidence | Current blocker |
|---|---|---|---|
| Plan and user story | `done` | `NN-VINTED-003` documented. | None. |
| WU-01 to WU-07 | `pending` | To be implemented. | Provider and G2 policy pending for real vision. |

### Benchmark metrics

- Percentage of titles accepted without editing.
- Distance/edits between proposal and confirmed version.
- Claims removed for lack of evidence.
- Fields correctly left pending.
- Time and cost per listing.
- Schema failures and provider availability.

These metrics assess usefulness; they do not authorize automatic confirmation.

## 15. Traceability and closure checklist

### Traceability

- **User story:** [generation from photos](user-story.md).
- **Related:** [`NN-VINTED-001`](../vinted-batch-excel/plan.md), Excel batches.
- **Related:** [`NN-VINTED-002`](../vinted-auto/plan.md), API-first backend.
- **Existing reference skill:** `skills/vinted-batch-preparer/SKILL.md`.
- **ODD TODO:** to be created when implementation is authorized; this plan does not yet create the skill.

### Closure checklist

- [ ] Input and output are versioned.
- [ ] Multiple photos and their order are covered.
- [ ] The local path does not leave the runtime.
- [ ] Abstention and conflicts are tested.
- [ ] Title and description contain only traceable claims.
- [ ] Dry-run is the default behavior.
- [ ] Local saving requires explicit confirmation.
- [ ] No Vinted action exists.
- [ ] `SKILL.md` complies with the guide and passes offline validation.
- [ ] Global suite and benchmark are documented.
