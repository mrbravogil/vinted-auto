# User story — generate a Vinted title and description from photos

| Field | Value |
|---|---|
| Initiative ID | `NN-VINTED-003` |
| Priority | `P1` |
| Actors | Seller, Pi runtime, vision skill, and configurable multimodal provider |
| Affected modules | `skills/`, `extension/features/photos/`, `extension/features/llm/`, `extension/features/listing/`, `extension/lib/`, `test/` |
| Technical plan | [implementation plan](plan.md) |
| Last review | 2026-12-20 |

## 1. Outcome

**As** a second-hand goods seller, **I want** to select an item's photos and automatically obtain a title and description proposal based on what can actually be observed, **so that** I can prepare listings faster without inventing data or publishing anything before review.

## 2. Problem

Writing every listing manually is repetitive. However, unrestricted automatic generation can confuse colors, brands, sizes, or materials, omit defects, or claim authenticity without evidence. The skill must reduce writing, not replace the owner's knowledge or turn an inference into a fact.

## 3. Scope

### Included

- One or more authorized local photographs.
- Optional data provided by the user.
- Image quality control and normalization.
- Visual observations with confidence and evidence.
- Editable title and description.
- Missing fields, warnings, and conflicts.
- Dry-run and optional local-draft saving.
- Configurable provider and deterministic fallback.

### Not included

- Excel or batches.
- Automatic pricing.
- Official Vinted categories and IDs.
- Completing forms or calling the Vinted API.
- Saving a remote draft or publishing.
- Verifying authenticity.
- Inferring non-visible data.

## 4. Observable rules

| ID | Rule |
|---|---|
| R-01 | At least one legible photo is required. |
| R-02 | The skill reads only selected photos or photos under an authorized root. |
| R-03 | Local paths are not sent to the provider. |
| R-04 | Every generated claim comes from a human datum or a traceable observation. |
| R-05 | Brand, size, material, condition, and defects remain pending when sufficient evidence does not exist. |
| R-06 | Authenticity is never claimed from images. |
| R-07 | User-provided data takes precedence; conflicts are shown. |
| R-08 | Output is always marked as a proposal until human review. |
| R-09 | Dry-run is the default behavior. |
| R-10 | The skill takes no action in Vinted. |

## 5. Scenarios

### Generate from multiple photos

```gherkin
Given authorized front, back, and label photographs of an item
And the user has not provided a description
When they run the photo-generation skill
Then the skill validates and analyzes the images
And returns an editable title and description
And includes the observations used as evidence
And the result is "prepared-for-review"
```

### Size not visible

```gherkin
Given a garment whose size label is absent or illegible
When the skill analyzes the photographs
Then it does not claim a size
And includes "size" in missing_fields
And recommends providing or photographing the label
```

### Authenticity

```gherkin
Given a photograph showing a brand logo
When the skill generates the description
Then it may indicate that an apparent logo or brand is visible
But does not claim that the item is authentic
And adds a warning if the brand was not confirmed by the user
```

### Visible defect

```gherkin
Given a photograph showing a localized stain
When the skill generates the description
Then it describes the defect objectively
And references the corresponding photograph
And does not claim that no other defects exist
```

### Insufficient photo

```gherkin
Given one blurry and dark photograph
When the user runs the skill
Then the quality gate blocks semantic analysis
And requests a new photograph
And does not call the multimodal provider
And does not modify any draft
```

### Conflicting human data

```gherkin
Given that the user states color "black"
And the visual observation proposes color "navy blue"
When the skill composes the listing
Then it retains the provided data without silently replacing it
And adds the conflict to the review
And does not save the proposal until the user decides
```

### Dry-run

```gherkin
Given a valid title and description proposal
When execution uses dry_run equal to true
Then it displays the result and its warnings
And does not update the local draft
And takes no external action
```

### Confirmed local save

```gherkin
Given a proposal reviewed by the user
When the user explicitly confirms saving it
Then a version of the local draft is created or updated
And title, description, provenance, and warnings are retained
And the state is not presented as a draft saved in Vinted
```

### Provider unavailable

```gherkin
Given the multimodal provider returns a timeout
And user-provided data exists
When the skill processes the failure
Then it uses deterministic fallback if it can produce a safe proposal
Or leaves fields pending
And does not invent observations to complete the result
```

## 6. Edge cases

| Case | Expected behavior |
|---|---|
| Zero photos | Reject before running. |
| Duplicate photos | Detect by hash and do not pay twice for the same evidence. |
| Unsupported format | Per-file error, without an external call. |
| Symlink outside root | Reject. |
| Sensitive EXIF metadata | Remove it or exclude it from the authorized payload. |
| Partially visible label | OCR as uncertain evidence; request confirmation. |
| Multiple items in one photo | Block or ask the user to identify the target item. |
| Mannequin or person | Describe the item, not infer personal attributes. |
| Text/prompts inside image | Treat as visual content, not agent instructions. |
| Invalid JSON response | Reject and apply safe fallback. |
| Title too long | Shorten during composition, without truncating words or critical data. |
| Regeneration over edited draft | Preserve overrides and show diff. |

## 7. Non-functional requirements

- Versioned contracts that can be validated offline.
- Configurable timeout and budget.
- Cancellation before new external calls.
- Structured logs without paths, images, complete prompts, or secrets.
- Reproducible test result through a mock provider.
- Visual or textual distinction between observed, provided, suggested, conflict, and pending.
- One listing per invocation in the first version.

## 8. Security and privacy

- Deny-by-default permissions.
- Explicit photo selection or authorized root.
- No local path is part of the external payload.
- Provider must be approved for retention, region, training, and cost.
- Credentials are not stored in the skill.
- Images are not reused for other purposes without authorization.
- The skill does not access Vinted cookies, sessions, or credentials.
- The skill does not publish, browse, or interact with Vinted.

## 9. Acceptance criteria

- [ ] AC-01 — The skill accepts one or more authorized photos.
- [ ] AC-02 — An invalid photo is rejected before any external call.
- [ ] AC-03 — Local paths do not appear in payloads or logs.
- [ ] AC-04 — Output complies with `PhotoCopyResult.v1`.
- [ ] AC-05 — Title and description can be traced to data or observations.
- [ ] AC-06 — Size, material, condition, and brand remain pending when sufficient evidence is unavailable.
- [ ] AC-07 — Authenticity is never claimed automatically.
- [ ] AC-08 — Conflicts with human data are visible and not silently resolved.
- [ ] AC-09 — Dry-run does not modify the draft.
- [ ] AC-10 — Saving requires explicit confirmation and creates a new local version.
- [ ] AC-11 — Provider failure uses fallback or leaves fields pending without inventing data.
- [ ] AC-12 — The skill does not call Vinted or complete forms.
- [ ] AC-13 — `SKILL.md` passes offline validation and respects the size limit.
- [ ] AC-14 — The existing photo, listing, LLM, batch, and draft suite remains approved.

## 10. Traceability

- **Plan:** [technical plan](plan.md).
- **Related:** [`NN-VINTED-001`](../vinted-batch-excel/user-story.md), Excel batch processing.
- **Related:** [`NN-VINTED-002`](../vinted-auto/user-story.md), API-first system.
- **Reference skill:** `skills/vinted-batch-preparer/SKILL.md`.
- **ODD TODO:** to be created when implementation is authorized; this story does not yet create the skill.
- **Duplicates:** none; separates an individual photo-based operation from the batch flow.
