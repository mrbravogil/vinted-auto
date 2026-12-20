# Implementation plan — Vinted Auto with official API, vision, and human review

| Field | Value |
|---|---|
| Initiative ID | `NN-VINTED-002` |
| Initiative status | `planned` |
| Priority | `P1` |
| Modules | `backend/` (proposed), `extension/`, `skills/`, `docs/` |
| Owner | `vinted-auto` owner / Pi coordination |
| Participants | Pro Seller, multimodal provider, Vinted Pro Integrations, and Pi operators |
| User story/spec | [user story](user-story.md) |
| Last review | 2026-12-20 |

## Executive decision

Build `vinted-auto` as an application with its own state and contracts. The official Vinted Pro API will be the only authorized channel for creating and synchronizing items; vision, text generation, and human review will live before that adapter. Skills and MCP will be optional operating layers, never the data authority or flow engine.

The initiative is subject to an external gate: **Vinted Pro Integrations is available only to Pro businesses included in its allowlist**. Until that access is demonstrated, the system may prepare and review listings, but it will not promise automatic uploading or use browser automation as a substitute.

## Index

1. [Executive summary](#1-executive-summary)
2. [Objectives and non-objectives](#2-objectives-and-non-objectives)
3. [Context, evidence, and gates](#3-context-evidence-and-gates)
4. [Architecture decisions](#4-architecture-decisions)
5. [Scope by module](#5-scope-by-module)
6. [Technical design](#6-technical-design)
7. [Contracts and states](#7-contracts-and-states)
8. [Work units](#8-work-units)
9. [Implementation phases](#9-implementation-phases)
10. [Testing strategy](#10-testing-strategy)
11. [Security, privacy, and compliance](#11-security-privacy-and-compliance)
12. [Risks and mitigations](#12-risks-and-mitigations)
13. [Rollout, rollback, and cancellation](#13-rollout-rollback-and-cancellation)
14. [Tracking and evidence](#14-tracking-and-evidence)
15. [Traceability and closure checklist](#15-traceability-and-closure-checklist)

## 1. Executive summary

`NN-VINTED-002` defines the evolution of `vinted-auto` into an API-first system for professional sellers. The operator will provide photographs and minimum data; a multimodal model will propose attributes with evidence and confidence; a structured generator will write the title and description; a mapper will resolve those values against Vinted's official ontologies; and human review will confirm sensitive fields before creating a draft through Vinted Pro Integrations.

The backend will maintain photographs, listings, versions, states, errors, references, and idempotency. Webhooks will update creation, failure, sale, and inventory. The first production delivery will be **draft-first**: it will not publish automatically and will not turn inferences into confirmed facts.

If the API is not granted, the product will retain value as a listing preparer and reviewable exporter. Bots, scraping, private endpoints, and login automation will not be implemented as an alternative route.

## 2. Objectives and non-objectives

### Verifiable objectives

| ID | Objective | Expected evidence |
|---|---|---|
| OBJ-01 | Ingest photographs and minimum data with a stable internal reference. | Contract test and item fixture. |
| OBJ-02 | Extract visual attributes with value, confidence, evidence, and abstention. | Multimodal adapter suite with simulated responses. |
| OBJ-03 | Generate a title and description without inventing unobserved or unconfirmed attributes. | JSON validation and provenance tests. |
| OBJ-04 | Map categories, sizes, colors, condition, and package to official IDs. | Ontology fixtures and compatibility tests. |
| OBJ-05 | Require human review for sensitive fields before any submission. | Gate and decision-audit tests. |
| OBJ-06 | Create drafts through the official API with idempotency and asynchronous state. | Sandbox, signed webhook, and reconciliation. |
| OBJ-07 | Keep inventory and sales synchronized through webhooks. | Tests for duplicate, late, and out-of-order events. |
| OBJ-08 | Offer safe operations through CLI/API and later through skills or MCP. | Stable contracts and permission tests. |

### Non-objectives of the first delivery

- Automatically publish items in production.
- Automate login, CAPTCHA, antibot controls, or Vinted navigation.
- Use scraping or private endpoints to replace the official API.
- Infer authenticity, size, material, condition, or defects without sufficient evidence.
- Commit to a multimodal provider before reviewing privacy, retention, cost, and structured output.
- Create an MCP as the product's main engine.
- Automatically migrate the entire existing `NN-VINTED-001` flow without an explicit compatibility decision.

## 3. Context, evidence, and gates

### Official evidence

- [Vinted Pro Integrations](https://pro-docs.svc.vinted.com/) documents item management, webhooks, orders, sandbox, HMAC signing, and asynchronous creation.
- Access is limited to Vinted Pro businesses included in an allowlist.
- `POST /api/v1/items` accepts up to 100 items per request and allows `is_draft`.
- Photographs must be available through a public URL and each file must respect the documented limit.
- Category, size, color, condition, and package are sent using IDs obtained from the official ontologies.
- The documented initial allocation is 500 active slots per API user.
- [Vinted Pro terms](https://www.vinted.es/pro-terms-and-conditions) restrict unauthorized external tools; the official integration avoids basing the product on fragile site automation.

### Mandatory gates

| Gate | Entry condition | Evidence | If not met |
|---|---|---|---|
| G0 — Access | Pro account included in the allowlist and portal access. | Portal access and sandbox token generated by the owner. | Keep preparation/export mode; do not build a web bot. |
| G1 — API contract | OpenAPI, HMAC authentication, and ontologies tested in sandbox. | Signed call and versioned ontology download. | Stop external integration and correct the adapter. |
| G2 — AI privacy | Provider, region, retention, cost, and data use approved. | Documented decision and test with a non-sensitive fixture. | Use deterministic fallback or local processing. |
| G3 — Draft quality | A reviewed listing is correctly created and reconciled as a draft. | Webhook/state, subsequent read, and field comparison. | Do not expand to batches. |
| G4 — Pilot | Small batch without duplicates, losses, or invented fields. | Pilot report and complete reconciliation. | Return to one row per run. |

### Assumptions to validate

| ID | Assumption | Verification | Impact if false |
|---|---|---|---|
| SUP-01 | The user's account can be allowlisted. | Contact with Vinted/Account Management. | Product remains assisted preparation. |
| SUP-02 | Ontologies cover the target categories. | Real sandbox cache and samples. | Limit catalog or request manual confirmation. |
| SUP-03 | Controlled storage can provide photo URLs accepted by Vinted. | Signed temporary upload and draft creation. | Adapt hosting, format, or expiration. |
| SUP-04 | A multimodal model produces sufficiently stable JSON. | Benchmark with a labeled set. | More human review or an alternative provider. |
| SUP-05 | Webhooks cover the changes needed to synchronize stock. | Sandbox event matrix. | Add limited polling and periodic reconciliation. |

## 4. Architecture decisions

| ID | Decision | Alternatives | Reason | Re-evaluation |
|---|---|---|---|---|
| DEC-01 | Backend with database as authority. | Skills, Excel, or conversations as authority. | Needs state, audit, idempotency, and recovery. | Only if scope becomes strictly local and single-user. |
| DEC-02 | Official API as the only upload adapter. | Browser bot or private endpoints. | Compliance, stability, and webhook support. | Not reevaluated without written authorization from Vinted. |
| DEC-03 | Draft-first with human confirmation. | Direct publication. | Reduces vision, catalog, and description errors. | After quality metrics and an explicit decision. |
| DEC-04 | Structured AI output with provenance. | Free text treated as truth. | Makes data validatable and permits abstention. | Not removed; it may be strengthened. |
| DEC-05 | Vinted IDs resolved by rules over cached ontologies. | Ask the LLM to invent IDs. | IDs are external contracts, not natural language. | If Vinted offers a dedicated resolution endpoint. |
| DEC-06 | Signed webhooks and periodic reconciliation. | Continuous polling. | Lower load and better synchronization. | Add polling only as a bounded fallback. |
| DEC-07 | Internal CLI/API before MCP. | MCP as first runtime. | Enables tests, automation, and agent-free use. | Add MCP when commands are stable. |
| DEC-08 | Thin skills over backend operations. | Duplicate logic in each skill. | Prevents divergence and maintains traceability. | No reevaluation required. |

## 5. Scope by module

| Module/path | Responsibility | Planned change |
|---|---|---|
| `backend/domain/` | Items, proposals, reviews, batches, and events. | New Vinted-independent domain model. |
| `backend/media/` | Ingestion, normalization, hashing, and temporary photo publication. | Secure storage and compatible URLs. |
| `backend/ai/` | Vision and structured generation. | Configurable adapters, schemas, and fallback. |
| `backend/vinted/` | HMAC signing, ontologies, items, webhooks, and orders. | Client generated/adapted from OpenAPI. |
| `backend/workflows/` | State machine, queue, retries, and idempotency. | Durable orchestration. |
| `backend/api/` | Operations for UI, CLI, skills, and MCP. | Stable internal contracts. |
| `extension/` | Compatibility with the existing local flow. | Explicit integration only; not the official upload route. |
| `skills/` | Preparation, review, and reconciliation recipes. | Thin layers over CLI/API. |
| `docs/` | Contracts, decisions, runbooks, and evidence. | Plan, story, ADRs, and operations. |

The names under `backend/` are proposed surfaces; their language and framework will be decided in the first implementation unit, reusing the existing Node runtime unless a verifiable technical constraint appears.

## 6. Technical design

### Happy path

```text
Photos + SKU + minimum data
  → ingestion and hashing
  → structured visual analysis
  → title/description proposal
  → mapping against Vinted ontologies
  → rule validation
  → human review and confirmation
  → draft creation through Vinted Pro API
  → webhook/status query
  → reconciliation and audit
  → sale events update inventory
```

### Boundaries

1. **Observed data:** OCR text, logos, colors, and visible defects, always with evidence.
2. **Provided data:** SKU, price, measured size, composition, or authenticity confirmed by the operator.
3. **Derived data:** title, description, and category proposals.
4. **Confirmed data:** only values authorized for submission when the rule marks them as sensitive.
5. **External data:** Vinted IDs, states, references, and events.

### Components

| Component | Input | Output | Safe failure |
|---|---|---|---|
| Ingestor | Photos and minimum data | `ProductIntake` | Rejects format, size, or duplicate. |
| Vision extractor | Normalized photos | `ObservedAttributes` | Abstains and marks questions. |
| Listing composer | Observations + human data | `ListingProposal` | Does not complete fields without a source. |
| Ontology mapper | Proposal + Vinted cache | `MappedListing` | Returns candidates or a human block. |
| Validator | Mapped listing | Errors/warnings | Prevents submission on error. |
| Review service | Listing and differences | `ApprovedListingRevision` | Does not approve implicitly. |
| Vinted adapter | Approved review | `ExternalSubmission` | Idempotency and `unknown` state, never blind duplication. |
| Webhook receiver | Signed event | Internal event | Rejects invalid signature or payload. |
| Reconciler | Local/remote state | Safe corrections | Escalates destructive discrepancies. |

## 7. Contracts and states

### Minimum entities

| Entity | Essential fields |
|---|---|
| `Product` | `product_id`, `sku`, state, timestamps. |
| `MediaAsset` | hash, type, size, origin, temporary URL, and expiration. |
| `Observation` | field, value, confidence, evidence, model, and version. |
| `ListingRevision` | title, description, price, attributes, provenance, and version. |
| `ReviewDecision` | field/revision, decision, actor, reason, and timestamp. |
| `OntologySnapshot` | version/hash, country, currency, and cached content. |
| `VintedSubmission` | idempotency key, item reference, item ID, marketplace ID, state, and errors. |
| `WebhookEvent` | event ID/hash, type, validated signature, receipt, and processing. |

### Main state

```text
received
  → analyzing
  → awaiting-input | composing
  → mapping
  → validation-failed | awaiting-review
  → approved-for-draft
  → submitting
  → draft-created | submission-failed | submission-unknown
  → ready-for-manual-publish
  → active | sold | withdrawn | archived
```

Rules:

- Only `approved-for-draft` may call `CreateItems`.
- `submission-unknown` requires querying/reconciliation before retrying.
- A repeated event must not change inventory twice.
- A new revision invalidates previous approvals for modified fields.
- The transition to publication is outside the MVP and requires a separate decision.

### Idempotency

- Stable external reference: `item_reference = sku` or a versioned derived identifier.
- Internal key: `account_id + product_id + approved_revision_id + operation`.
- Each attempt records request hash, timestamp, response, and reconciliation state.
- Do not resend a complete batch if part of it had an uncertain result.

### Observability

Record:

- `run_id`, `product_id`, `revision_id`, `submission_id`, and `item_reference`.
- Transitions and duration per stage.
- Provider/model/prompt/schema without storing secrets.
- Structured errors, `Retry-After`, and reconciliation result.
- Abstention, human correction, API rejection, and avoided duplicate metrics.

Do not record complete images, tokens, signing keys, or private descriptions in operational logs.

## 8. Work units

| Unit | Outcome | Dependencies | Verifiable handoff |
|---|---|---|---|
| WU-01 | Access gate and API/ontology matrix. | None. | Sandbox access or formal preparation-mode decision. |
| WU-02 | Domain model, schemas, and persistence. | WU-01 for external fields. | Initial migration and contract tests. |
| WU-03 | Photograph ingestion and storage. | WU-02. | Processed fixture and valid temporary URL. |
| WU-04 | Multimodal adapter and benchmark. | G2, WU-03. | Validated JSON, abstention, and metrics. |
| WU-05 | Generation, provenance, and human review. | WU-02, WU-04. | Versioned review and tested gate. |
| WU-06 | Ontology cache and mapper. | G1, WU-02. | Mapped samples without invented IDs. |
| WU-07 | Vinted client, signing, and idempotency. | G1, WU-02, WU-06. | Reconciled sandbox draft. |
| WU-08 | Webhooks, orders, and inventory. | WU-07. | Signed, repeated, and out-of-order events tested. |
| WU-09 | UI/CLI operations and limited batch. | WU-03 to WU-08. | Draft-first pilot and runbook. |
| WU-10 | Skills and optional MCP. | Stable internal contracts. | Deny-by-default tools without duplicated logic. |

## 9. Implementation phases

### Phase 0 — Access and external contract

**Outcome:** whether the official API is an executable route is known.

- Confirm the Vinted Pro account and allowlist request.
- Obtain portal and sandbox access.
- Download OpenAPI/Postman and ontologies.
- Test HMAC signing without persisting secrets in the repository.

**Alternative outcome:** if there is no access, declare `preparation-only` mode and stop WU-07/WU-08.

### Phase 1 — Local core and data

**Outcome:** an item can pass through ingestion, proposal, and review without Vinted.

- Define schemas and migrations.
- Implement photographs and hashing.
- Integrate vision through a mock and then an approved provider.
- Generate a structured listing with provenance.
- Implement human review and versioning.

### Phase 2 — Ontologies and sandbox

**Outcome:** an approved listing becomes a valid Vinted request.

- Cache ontologies by hash/version.
- Map terminal categories and compatible attributes.
- Validate title, description, photo, and request limits.
- Create a sandbox draft and reconcile its state.

### Phase 3 — Webhooks and inventory

**Outcome:** external changes safely update local state.

- Register and validate webhooks.
- Process success, failure, sale, and relevant changes.
- Add deduplication and logical ordering.
- Implement bounded periodic reconciliation.

### Phase 4 — Draft-first pilot

**Outcome:** a small batch creates reviewed drafts without duplicates.

- Full dry-run.
- Human batch confirmation.
- Send bounded batches respecting slots and rate limits.
- Report errors, corrections, and cost.

### Phase 5 — Assisted operation

**Outcome:** the stable flow can be invoked through a skill and, if useful, MCP.

- Publish safe internal commands.
- Create skills for preparation, review, and reconciliation.
- Expose MCP only for explicit, audited operations.
- Keep automatic publication disabled.

## 10. Testing strategy

| Level | Minimum cases | Evidence |
|---|---|---|
| Unit | schemas, provenance, states, signing, mapping, and idempotency | Deterministic tests. |
| AI contract | invalid JSON, abstention, invented field, timeout | Mock adapter and fixtures. |
| Ontologies | non-terminal category, incompatible size, new hash | Versioned fixtures. |
| Persistence | concurrent review, new version, recovery | Transaction tests. |
| API client | HMAC, 400, 401, 409, 429, 503, and uncertain result | Simulated server. |
| Webhooks | invalid signature, duplicate, late/out-of-order event | Public receiver tests. |
| Sandbox integration | create, query, update, and withdraw test draft | Redacted receipts. |
| Security | secret in log, expired URL, manipulated payload | Rejection tests. |
| E2E | photo → review → draft → webhook | Reproducible procedure. |
| Regression | existing local flow that is decided to be kept | Current repository suite. |

Each test must verify observable effects: state, output, error, and absence of external writes when input is rejected.

## 11. Security, privacy, and compliance

- Tokens and signing keys are stored in a secret store or secure variables, never in Git or logs.
- HMAC signing is generated over the exact bytes sent.
- Webhooks are validated before parsing business effects.
- Photographs are published through bounded URLs; expiration must cover Vinted processing without making them indefinitely public.
- The AI provider receives only necessary data and only after its policy is approved.
- AI does not autonomously determine authenticity or legal compliance.
- The operator remains responsible for price, exact description, defects, stock, and Pro-seller obligations.
- `SOURCE_SUSPENDED` errors are not retried; they are escalated to the owner.
- `429` and `503` respect `Retry-After`; no limit evasion is implemented.
- The application offers only in-stock items and prevents double sales through events and reconciliation.

## 12. Risks and mitigations

| Risk | Impact | Mitigation | Contingency |
|---|---|---|---|
| No allowlist | Blocks official upload. | G0 before the production adapter. | Manual preparation/export. |
| AI invents attributes | Misleading listing and returns. | Provenance, abstention, and review. | Disable field/provider. |
| Wrong ontology mapping | Rejection or wrong category. | Deterministic rules and candidates. | Human block. |
| Duplicate after timeout | Two listings for one SKU. | Idempotency and reconciliation before retry. | Audited manual withdrawal. |
| Photo URL expires early | Asynchronous creation failure. | Tested and monitored TTL. | Renew URL and new review. |
| Lost event | Unsynchronized stock. | Webhooks + periodic reconciliation. | Pause SKU publication. |
| Token leak | Suspension or unauthorized use. | Secret store, rotation, and redaction. | Revoke and contact Account Management. |
| Unexpected LLM cost | Incomplete batch. | Budget, cache, and limits. | Deterministic fallback. |
| Scope grows to multichannel | Delays MVP. | Vinted-first adapter and minimal neutral domain. | New independent initiative. |

## 13. Rollout, rollback, and cancellation

- **Rollout:** local → sandbox → one authorized real draft → small batch → limited operation.
- **Feature flags:** AI provider, Vinted submission, webhooks, and MCP are activated separately.
- **Local rollback:** disable adapter or worker while retaining listings and audit.
- **External rollback:** withdraw or correct only identified items; never assume a global transaction.
- **Cancellation:** do not start new products, wait for or reconcile in-flight operations, and mark the rest as canceled.
- **Automatic abort:** invalid signature, uncertain secrets session, incompatible ontology, unknown submission result, SKU discrepancy, or duplicate indication.

## 14. Tracking and evidence

| Unit/phase | Status | Evidence | Current blocker |
|---|---|---|---|
| WU-01 / Phase 0 | `pending` | Official documentation reviewed during planning. | Real portal/sandbox access not demonstrated. |
| WU-02 to WU-10 | `pending` | To be implemented. | Depend on their gates. |

### Minimum evidence per delivery

| Delivery | Required evidence |
|---|---|
| Local contract | Tests and JSON examples. |
| AI provider | Benchmark, policy, and cost. |
| Ontologies | Hash/version and fixtures. |
| Sandbox | Redacted request/response and final state. |
| Pilot | Counts, errors, duplicates, and human corrections. |
| Operation | Runbook, alerts, and recovery. |

## 15. Traceability and closure checklist

### Traceability

- **User story:** [Vinted Auto API-first](user-story.md).
- **Related initiative:** [`NN-VINTED-001`](../vinted-batch-excel/plan.md), local batch preparation from Excel.
- **Original direction:** [`plan.md`](../../plan.md), local application and extension.
- **API source:** [Vinted Pro Integrations](https://pro-docs.svc.vinted.com/).
- **Implementation ODD TODO:** to be created when the first code phase is authorized; this document does not authorize implementation.

### Closure checklist

- [ ] G0–G4 resolved and documented.
- [ ] Listings retain provenance among observed, provided, derived, and confirmed data.
- [ ] No external ID comes directly from an LLM invention.
- [ ] An uncertain result does not cause a duplicate retry.
- [ ] Webhooks and reconciliation keep inventory consistent.
- [ ] Secrets, photographs, and logs comply with the approved policy.
- [ ] Draft-first tested; automatic publication remains out of scope unless later decided.
- [ ] Tests, runbook, limitations, and evidence are current.
- [ ] Final state recorded as `done`, `blocked`, `superseded`, or `rejected`.
