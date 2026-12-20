# User story — batch preparation of Vinted listings from Excel

| Field | Value |
|---|---|
| Initiative ID | `NN-VINTED-001` |
| Priority | `P1` |
| Actors | Seller, local application, LLM provider, Firefox extension, and batch-processing skill |
| Affected modules | `extension/`, `skills/`, `docs/` |
| Technical plan | [implementation plan](plan.md) |
| Last review | 2026-12-14 |

## 1. Outcome

**As** a Vinted seller, **I want** to enter an image path and, optionally, a brief description in an Excel file, obtain an enriched and editable listing, and then prepare Vinted forms in batch without publishing, **so that** I can reduce repetitive work while keeping human control over data, images, and any external action.

## 2. Problem and evidence

The current MVP can create local drafts, process photographs, and complete safe fields, but it does not process Excel, generate with an LLM, or have a batch queue or execution skill. The user confirmed that they want to edit the generated Excel before preparing the products in Vinted.

There is not yet evidence that Vinted actually saves a draft through this flow. Until that is verified, the observable state will be `prepared-for-review` (form prepared for review), not `saved-draft`.

## 3. Scope

### Included

- Versioned XLSX or CSV input template.
- Validation of rows and authorized image paths.
- Suggested title, description, and attribute generation through an LLM adapter.
- Export of an editable enriched file and reimport without losing modifications.
- Per-row queue with states, errors, resumption, cancellation, and idempotency.
- Assisted preparation of the Vinted form through the extension.
- Canonical skill for processing the batch with minimum permissions.
- Stop before publishing and local receipts per row and batch.

### Not included

- Automatic publication.
- Pressing or simulating `Publicar`.
- Automatic login, cookies, passwords, or tokens.
- CAPTCHA, antibot controls, or limit evasion.
- Automatic message sending.
- Mass scraping of prices or products.
- Sending images to an external provider without an explicit privacy decision.

## 4. Observable rules

| ID | Rule |
|---|---|
| R-01 | A row needs a valid image path or remains in error without calling the LLM. |
| R-02 | The brief description is optional; missing data is not silently invented. |
| R-03 | Every LLM-generated value remains marked as suggested until review or confirmation. |
| R-04 | Manual Excel edits survive reimport and are not automatically overwritten. |
| R-05 | An invalid row fails in an isolated and explainable way. |
| R-06 | The extension completes only unambiguously recognized fields and does not publish. |
| R-07 | A changed or ambiguous form stops the row safely. |
| R-08 | “Form prepared” is not presented as “draft saved” without evidence. |
| R-09 | A batch can be paused, cancelled, and resumed without repeating confirmed external actions. |

## 5. Scenarios

### Minimum valid row

```gherkin
Given un Excel con row_id y una ruta de imagen válida
And la descripción breve está vacía
When el usuario inicia la generación
Then la fila queda en estado "generating"
And se produce una propuesta editable de título y descripción
And los campos no derivados quedan sugeridos, faltantes o pendientes
```

### Edit and reimport

```gherkin
Given un Excel enriquecido generado por el sistema
When el usuario modifica el título o un atributo y lo vuelve a importar
Then se conserva la modificación
And el sistema no la sobrescribe con una nueva generación automática
And se valida row_id y schema_version
```

### Prepare without publishing

```gherkin
Given un lote validado y un formulario "Subir artículo" abierto en Vinted
When el usuario inicia la preparación asistida
Then la extensión completa únicamente campos reconocidos y autorizados
And informa campos completados, omitidos y pendientes
And no pulsa "Publicar"
And el resultado queda pendiente de revisión humana
```

### Invalid row

```gherkin
Given un lote con varias filas
And una ruta de imagen no existe
When se ejecuta el procesamiento
Then esa fila queda en "error"
And las filas válidas pueden continuar
And la fila inválida no se envía a Vinted
```

### Cancellation

```gherkin
Given un lote en ejecución
When el usuario solicita cancelarlo
Then no se inician nuevas filas
And las filas restantes quedan "cancelled"
And se conserva un recibo local de la cancelación
```

## 6. Edge cases

| Case | Behavior |
|---|---|
| Relative path or outside the authorized root | Reject or resolve only with an explicit root; never silently expand permissions. |
| Unreadable image | Isolated error, without an LLM call. |
| Duplicate row | Detect by `row_id`/hash and ask whether to update, duplicate, or ignore. |
| Incomplete or invented LLM response | Validate, mark warnings, and leave fields pending. |
| Locked Excel file | Do not overwrite; export to a new file. |
| Expired Vinted session | Pause and request manual login; do not automate it. |
| Changed form | Stop the row and preserve evidence of the change. |
| Two simultaneous runs | Reject the second or require a new `batch_id`. |

## 7. Non-functional requirements

- The queue must be persistent, resumable, and idempotent.
- Configurable concurrency, rate, and LLM cost limits must exist.
- Each batch and row must have `run_id`, `row_id`, state, timestamps, provider/model, and error, without secrets.
- The contract must work in the local environment supported by Firefox and the selected application.
- The interface must clearly distinguish suggested, edited, confirmed, pending, and prepared.

## 8. Security and privacy

- The Vinted session remains in Firefox; cookies and credentials are not read.
- Paths and photos are treated as sensitive local data.
- The extension does not obtain general filesystem access; access is granted through import or an explicit root.
- The LLM provider must be configurable, and its retention/transfer must be decided before sending images.
- The skill uses deny-by-default permissions and dry-run.
- CAPTCHA is not solved and limits are not evaded.

## 9. Acceptance criteria

- [ ] AC-01 — A template allows an image path and optional description.
- [ ] AC-02 — An editable enriched file is generated with `row_id`, state, provenance, and suggestions.
- [ ] AC-03 — Manual edits are preserved on reimport.
- [ ] AC-04 — Invalid rows fail in an isolated and explainable way.
- [ ] AC-05 — The LLM does not automatically turn suggestions into confirmations.
- [ ] AC-06 — The queue is resumable, cancellable, and idempotent.
- [ ] AC-07 — The extension completes only unambiguous fields.
- [ ] AC-08 — The extension never presses `Publicar` or `Enviar`.
- [ ] AC-09 — `prepared-for-review` is distinguished from `saved-draft`.
- [ ] AC-10 — The skill has traceability to the plan and offline validation.
- [ ] AC-11 — The limits and policy applicable to Vinted are verified before the real batch.

## 10. Traceability

- **TODO:** [local initiative](../../odd/tasks/vinted-batch-excel.md).
- **Plan:** [technical plan](plan.md).
- **Related:** [Extension MVP](../../odd/tasks/vinted-extension-mvp.md).
- **Duplicates:** none identified.
- **Supersedes:** the popup-first flow as the product's primary direction; it does not remove its reusable code.
- **Gaps:** [initiative gaps](../../gaps/vinted-batch-excel.md).
