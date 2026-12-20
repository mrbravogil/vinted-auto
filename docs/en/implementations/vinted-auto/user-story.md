# User story — Vinted Auto API-first with vision and reviewed drafts

| Field | Value |
|---|---|
| Initiative ID | `NN-VINTED-002` |
| Priority | `P1` |
| Actors | Pro Seller, operator, Vinted Auto backend, multimodal provider, and Vinted Pro Integrations |
| Affected modules | `backend/` (proposed), `extension/`, `skills/`, `docs/` |
| Technical plan | [implementation plan](plan.md) |
| Last review | 2026-12-20 |

## 1. Outcome

**As** a professional seller with authorized access to Vinted Pro Integrations, **I want** to upload photographs and minimum item data, receive a structured listing that distinguishes observations, inferences, and pending data, review it, and create an official Vinted draft, **so that** I can reduce repetitive work without losing control over accuracy, inventory, or publication.

## 2. Problem and evidence

Creating a listing requires inspecting photographs, writing a title and description, choosing category, size, color, condition, and package, checking limits, and repeating the same steps for every item. Automation based only on vision can invent data; browser-based automation is fragile and may violate the terms; and a collection of skills without a backend offers no durable state, idempotency, or reconciliation.

The official Vinted Pro API can create items and drafts, query states, receive webhooks, and manage orders, but access is restricted to Pro businesses included in an allowlist. Therefore the story must deliver value in two modes:

1. `api-enabled`: creates official drafts and synchronizes states.
2. `preparation-only`: prepares and exports reviewed listings when authorized access does not exist.

## 3. Scope

### Included

- Ingestion of photographs, SKU/reference, price, and data provided by the operator.
- Structured visual extraction with confidence, evidence, and abstention.
- Title and description generation with validated JSON output.
- Separation of observed, provided, derived, and confirmed data.
- Mapping against Vinted's official ontologies.
- Validation of fields, compatibility, and limits before submission.
- Human review and listing versioning.
- Draft creation through the official API when access exists.
- Asynchronous tracking, signed webhooks, and reconciliation.
- Inventory updates when an item is sold or withdrawn.
- Operation through UI/CLI; skills and MCP only over stable contracts.

### Not included

- Automatic publication in the first delivery.
- Browser bots, scraping, reverse engineering, or private endpoints.
- Login, CAPTCHA, or rate-limit evasion.
- Automatically confirming authenticity, composition, size, or unobservable defects.
- Sending photographs to a provider without an explicit privacy decision.
- Full multichannel synchronization; that will be another initiative if requested.

## 4. Observable rules

| ID | Rule |
|---|---|
| R-01 | Each product has a stable internal reference and cannot create two active drafts for the same approved revision. |
| R-02 | Each proposed attribute retains source, confidence, and evidence; a field without sufficient evidence remains pending. |
| R-03 | Model output is validated against a schema and cannot introduce unknown fields or external IDs. |
| R-04 | Category, size, color, condition, and package IDs come from a cached official ontology. |
| R-05 | Brand, size, condition, defects, price, and any field marked sensitive require human confirmation. |
| R-06 | Modifying a listing after approval invalidates approval for affected fields. |
| R-07 | Only a revision in `approved-for-draft` state may call Vinted. |
| R-08 | A `202 Accepted` is not presented as a created item until a valid terminal state is received or queried. |
| R-09 | A timeout or uncertain result is reconciled before retrying. |
| R-10 | A webhook produces effects only after its signature is validated and it is deduplicated. |
| R-11 | `429` and `503` respect `Retry-After`; `SOURCE_SUSPENDED` is not retried. |
| R-12 | Without an allowlist, the system does not attempt web automation and delivers an exportable listing. |
| R-13 | Publication remains a human action separate from the MVP. |

## 5. Scenarios

### Official access available

```gherkin
Given a Vinted Pro account included in the allowlist
And a valid sandbox-environment token stored outside the repository
When the owner verifies the integration
Then the system correctly signs an HMAC request
And obtains or validates the ontology version
And enables "api-enabled" mode only for that environment
```

### Official access unavailable

```gherkin
Given a Vinted Pro account without access to Vinted Pro Integrations
When the operator processes an item
Then the system can analyze, write, map candidates, and review the listing
And allows the result to be exported
But does not attempt to use a bot, scraping, or private endpoints
And shows that automatic uploading is blocked for lack of authorized access
```

### Visual analysis with abstention

```gherkin
Given legible photographs of an item
And the size label is not visible
When the model analyzes the images
Then it returns observable attributes with confidence and evidence
And marks size as pending
And does not invent a size to complete the listing
```

### Generation with provenance

```gherkin
Given visual observations and data provided by the operator
When the system generates a title and description
Then each listing claim can be traced to a source
And the JSON complies with the current schema
And unsupported fields are absent or pending
```

### Ambiguous ontology mapping

```gherkin
Given a proposal matching more than one terminal category
When the mapper queries the cached ontology
Then it presents compatible candidates to the operator
And does not select an arbitrary catalog_id
And the item remains blocked until confirmation
```

### Human review

```gherkin
Given a listing validated with title, description, price, and attributes
When the operator reviews differences and confirms sensitive fields
Then a new immutable approved revision is created
And actor, date, and decisions are recorded
And the item moves to "approved-for-draft"
```

### Create official draft

```gherkin
Given a revision in "approved-for-draft" state
And photographs accessible through valid URLs
And "api-enabled" mode enabled
When the operator requests draft creation
Then the system sends the exact revision with is_draft equal to true
And stores the returned reference and identifier
And keeps state "submitting" until the asynchronous result is reconciled
And does not publish the item
```

### Validation rejection

```gherkin
Given a listing with a title outside limits or a size incompatible with the category
When the operator attempts to approve it
Then validation fails with field-level errors
And Vinted is not called
And no slot is consumed and no successful submission record is created
```

### Uncertain result

```gherkin
Given a creation request whose result could not be confirmed because of a timeout
When the worker evaluates a retry
Then it marks the submission as "submission-unknown"
And queries the state using the available reference
And does not create the item again until a previous creation is ruled out
```

### Temporary rate limit

```gherkin
Given a 429 or 503 response with Retry-After
When the worker processes the failure
Then it pauses only affected operations for the indicated time
And retains the state and idempotency key
And does not increase frequency to evade the limit
```

### Suspended account or source

```gherkin
Given a SOURCE_SUSPENDED response
When the adapter processes the response
Then it stops new calls for that account
And alerts the owner with a contact-Account-Management action
And does not retry automatically
```

### Duplicate sale webhook

```gherkin
Given an active item and an ITEM_SOLD webhook with a valid signature
When the same event arrives twice
Then inventory is updated only once
And both receipts are audited
And the SKU is not offered as available again
```

### Edit after approval

```gherkin
Given an approved revision
When the operator changes the price, description, or an attribute
Then the system creates a new revision
And invalidates the previous approval for the new revision
And requires validation and confirmation again before submission
```

## 6. Edge cases

| Case | Expected behavior |
|---|---|
| Duplicate photo | Detect by hash and ask whether to reuse, replace, or continue explicitly. |
| Illegible or oversized photo | Reject before the provider or normalize according to a documented rule. |
| URL expires during asynchronous processing | Mark failure, renew in a controlled way, and require new validation if content changes. |
| SKU already linked to another active item | Block creation and offer reconciliation. |
| Ontology changes version | Invalidate affected mappings and validate again before submission. |
| Category without size | Do not send unnecessary `size_id`. |
| Category requiring size | Block until a compatible option is available. |
| Legacy condition field | Use the current condition attribute; do not rely on the deprecated fallback. |
| Batch exceeds available slots | Reject or reduce the batch before sending; do not leave a partially ambiguous batch. |
| Request exceeds size limit | Partition before sending while preserving idempotency. |
| Out-of-order event | Apply version/state rules and reconcile before moving backward. |
| Rotated secret | Fail closed, load the new secret, and retest signing. |
| Two operators edit the same revision | Optimistic version control and visible conflict. |
| AI provider unavailable | Preserve data and use fallback or manual review. |

## 7. Non-functional requirements

### Reliability

- Durable, resumable, idempotent queue.
- No retry may duplicate an item without prior reconciliation.
- Deduplicated and auditable webhooks.
- Enough copies/versions to reconstruct which listing was sent.

### Performance and limits

- Configurable and limited batch processing.
- Use API batches without exceeding the documented maximum.
- Strictly respect slots, request size, rate limits, and `Retry-After`.
- Update the ontology cache by hash/version, not aggressive polling.

### Usability

- The interface clearly distinguishes observed, provided, suggested, confirmed, error, and pending.
- Blocks indicate field, reason, and required action.
- The operator can compare the previous and new revision before approval.
- Active mode (`preparation-only`, `sandbox`, `production`) is always visible.

### Observability

- Correlation by `run_id`, `product_id`, `revision_id`, `submission_id`, and `item_reference`.
- Metrics for human correction, abstention, rejection, retry, and avoided duplicates.
- Structured, redacted logs.

### Cost

- Configurable budget per batch and provider.
- Cache results by hash when safe.
- Cancel before starting new costly calls.

## 8. Security and privacy

- Access key and signing key do not appear in the repository, prompts, fixtures, or logs.
- Photographs are considered sensitive business data.
- The multimodal provider receives only essential files and metadata.
- Provider retention, region, and training policy must be approved before activation.
- Public photo URLs are bounded and hard to guess; their TTL is tested against asynchronous processing.
- Webhooks are cryptographically validated before producing effects.
- Skills and MCP use deny-by-default permissions and expose no publication operations during the MVP.
- The operator is responsible for accuracy, stock, ownership, product safety, and professional-seller obligations.

## 9. Acceptance criteria

### Access and architecture

- [ ] AC-01 — The system distinguishes `preparation-only`, sandbox, and production.
- [ ] AC-02 — Missing allowlist blocks upload without activating an alternative web automation.
- [ ] AC-03 — The backend, not a skill or conversation, retains item and submission state.

### Vision and generation

- [ ] AC-04 — Each generated attribute includes a source and, where applicable, confidence/evidence.
- [ ] AC-05 — The model can abstain and pending fields are visible.
- [ ] AC-06 — Title, description, and attributes comply with a versioned schema.
- [ ] AC-07 — No Vinted ID is accepted directly from a model invention.

### Review and validation

- [ ] AC-08 — Sensitive fields require human confirmation.
- [ ] AC-09 — A later modification invalidates the corresponding approval.
- [ ] AC-10 — An invalid listing performs no external write.
- [ ] AC-11 — Errors show field, reason, and corrective action.

### Vinted integration

- [ ] AC-12 — An approved revision creates a draft with `is_draft: true` in sandbox.
- [ ] AC-13 — A `202` remains pending until the result is reconciled.
- [ ] AC-14 — An uncertain result does not cause duplicate creation.
- [ ] AC-15 — `429`, `503`, and suspension follow their documented treatment.
- [ ] AC-16 — Photos, title, description, and attributes respect current API limits.

### Webhooks and inventory

- [ ] AC-17 — Webhooks with invalid signatures do not modify state.
- [ ] AC-18 — Duplicate or out-of-order events do not duplicate effects.
- [ ] AC-19 — A sale updates stock and blocks new offers for the same SKU.
- [ ] AC-20 — Reconciliation detects and reports local/remote differences.

### Human control

- [ ] AC-21 — The first delivery never publishes automatically.
- [ ] AC-22 — Each external action can be traced to a revision, actor, and receipt.
- [ ] AC-23 — The operator can cancel a batch without starting new products.

## 10. Traceability

- **Plan:** [technical plan](plan.md).
- **Related initiative:** [`NN-VINTED-001`](../vinted-batch-excel/user-story.md), local batch preparation from Excel.
- **Original direction:** [`plan.md`](../../plan.md).
- **Official API:** [Vinted Pro Integrations](https://pro-docs.svc.vinted.com/).
- **ODD TODO:** to be created when implementation is authorized; this story only specifies the outcome.
- **Duplicates:** none identified.
- **Supersedes:** no existing implementation; establishes the API-first direction for authorized uploading.
