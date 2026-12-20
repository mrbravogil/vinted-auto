# vinted-auto development phases

`vinted-auto` will be developed in seven verifiable phases. Each phase delivers a usable capability on its own and keeps product publishing and message sending under human control.

## Quick path

| Phase | Main delivery | Depends on |
|---|---|---|
| 0 | Contracts, security, and architecture | — |
| 1 | Local product drafts | Phase 0 |
| 2 | Non-destructive photo editing | Phase 1 |
| 3 | Assisted listing generation | Phases 1-2 |
| 4 | Firefox extension for completing Vinted | Phases 1 and 3 |
| 5 | Customer reply drafts | Phases 0 and 4 |
| 6 | Robustness, privacy, and maintenance | All previous phases |

## Phase 0 — Contracts and security

### Objective

Set the system boundaries before integrating personal data, photos, or Vinted pages.

### Deliverables

- Versioned product-draft schema.
- States and permitted transitions for each draft.
- Minimum extension-permission model.
- Communication contract between the local application and the extension.
- Data-retention and deletion policy.
- Threat register: cookies, credentials, conversations, and photos.
- Removal of the Playwright automated-login experiment from the main flow.

### Decisions

- The session remains inside the user's normal Firefox.
- The extension requests no permissions for cookies, passwords, global history, or traffic interception.
- Data is stored locally by default.
- An uncertain action stops and is handed to the user.

### Acceptance criterion

A draft can be exported and imported without including session secrets, and the planned permissions can be explained field by field.

## Phase 1 — Local drafts

### Objective

Allow a complete listing to be prepared without opening Vinted.

### Deliverables

- Draft list with search and status filters.
- Creation, editing, duplication, archiving, and confirmed deletion.
- Product fields, two measurements in centimeters, package size, defects, and private notes.
- Orderable photo attachments.
- Required-field and contradiction validation.
- Import and export with schema version.
- Local autosave and change recovery.

### States

`nuevo` → `en edición` → `listo para revisar` → `cargado en Vinted` → `publicado`

A draft can also move to `archivado`. No status implies that the extension has published the product.

### Acceptance criterion

The user can close and reopen the application without losing a complete listing or its associated photos.

## Phase 2 — Non-destructive photo editing

### Objective

Prepare consistent images without hiding defects or replacing originals.

### Deliverables

- Import of multiple photos.
- Orientation correction.
- Assisted cropping and framing.
- Exposure, contrast, and white-balance adjustments.
- Optional uniform background without modifying the garment.
- Resizing and compression for the web.
- Blur, darkness, and duplicate detection.
- Original-versus-result comparison.
- Approval, discard, and restoration per photo.

### Rules

- The original is immutable.
- Each transformation is recorded.
- Automatic edits are proposals, not final results.
- Photos with visible defects cannot be silently excluded.

### Acceptance criterion

All processed photos can be compared with their originals and reverted without loss.

## Phase 3 — Assisted listing generation

### Objective

Convert confirmed data and approved photos into a consistent, editable listing.

### Deliverables

- Templates by garment type.
- Suggested title.
- Structured description.
- Suggestions for category, brand, size, color, material, and condition.
- Explicit inclusion of declared measurements and defects.
- Validation of missing or contradictory data.
- Suggested price separate from confirmed price.
- Visual differentiation between suggested and approved value.

### Generation evolution

1. Local rules and templates.
2. Suggestions based on confirmed data.
3. Optional local model.
4. External services only after an explicit privacy decision.

### Acceptance criterion

The listing cannot be marked `lista para revisar` while it retains critical unconfirmed attributes.

## Phase 4 — Firefox extension

### Objective

Assisted completion of the form that the user opens within their normal Vinted session.

### Deliverables

- Manifest V3 extension compatible with Firefox.
- Permissions limited to `https://www.vinted.es/*` and local storage.
- Popup or side panel with the page status.
- Selection of a local draft.
- Conservative detection of the product form.
- First complete title, description, and price.
- Complete brand, size, condition, color, material, and the two measurements only when the field is unambiguous.
- Select the confirmed package size: small, medium, large, or large and heavy.
- Show that the buyer pays the shipping costs without altering that condition.
- Assistance for selecting and ordering photos.
- Summary of completed, skipped, and pending fields.
- Visible action to stop the integration.

### Extension states

- `Página no compatible`.
- `Formulario detectado`.
- `Borrador no seleccionado`.
- `Listo para completar`.
- `Completando`.
- `Completado parcialmente`.
- `Listo para revisión manual`.
- `Detenido por seguridad`.

### Mandatory limits

- Do not automate login.
- Do not press `Publicar`.
- Do not send messages.
- Do not accept offers.
- Do not solve CAPTCHAs or antibot controls.
- Do not write a field when there is more than one reasonable interpretation.

### Acceptance criterion

The extension completes a test listing, reports every field it could not resolve, and leaves publishing exclusively to the user.

## Phase 5 — Reply drafts

### Objective

Reduce repetitive conversation work without automatically sending messages.

### Deliverables

- Editable templates for frequently asked questions.
- Confirmed product variables: title, price, measurements, and availability.
- Reading of the visible conversation only after a user action.
- Editable reply proposal.
- Insertion into Vinted's text box.
- Optional local draft history, without saving complete conversations by default.

### Initial cases

- Availability.
- Measurements.
- Condition or defects.
- Price and manual counteroffers.
- Estimated shipping date.
- Thanks after a purchase.

### Acceptance criterion

The extension can prepare a relevant reply, but only the user can press `Enviar`.

## Phase 6 — Robustness and maintenance

### Objective

Keep the integration safe in the face of Vinted changes and local failures.

### Deliverables

- Representative form fixtures without personal data.
- Detection and completion tests.
- Detection of ambiguous or missing selectors.
- Logs without cookies, tokens, conversations, or private images.
- Versioned draft migrations.
- Data export, backup, and deletion.
- Switch to disable all interaction with Vinted.
- Installation, permission, update, and uninstallation documentation.

### Acceptance criterion

An unknown change on the Vinted page produces a safe, explainable state, never a silent write to the wrong field.

## Delivery milestones

### Milestone A — Local catalog

Includes phases 0 and 1. Allows drafts to be created and kept.

### Milestone B — Photo studio

Adds phase 2. Allows approved images to be prepared without altering originals.

### Milestone C — Listing ready for review

Adds phase 3. Produces confirmable text and attributes.

### Milestone D — Vinted assistant

Adds phase 4. Completes the open form and stops before publishing.

### Milestone E — Conversation assistant

Adds phase 5. Prepares replies and stops before sending.

### Milestone F — Maintainable version

Completes phase 6 with testing, privacy, recovery, and documentation.

## Definition of done for each phase

- [ ] Acceptance criteria are covered by tests or reproducible functional evidence.
- [ ] Errors leave the system in a safe state.
- [ ] Unnecessary secrets or personal data are not stored.
- [ ] The interface explains what was automatic and what requires review.
- [ ] Documentation reflects actual behavior.
- [ ] Publishing and sending remain manual actions.

## Next step

Design the extension flow around three moments: detect the page, complete a draft, and provide a clear review before the user continues manually.
