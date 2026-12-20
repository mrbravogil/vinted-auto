# NN-VINTED-001 — Batch preparation of Vinted listings from Excel

Planned initiative to import image paths from Excel, generate editable listings with an LLM, and prepare Vinted forms without publishing.

## Specs

1. The user should only need to provide an image path and, optionally, a brief description.
2. The system must produce an enriched Excel file that the user can modify before processing it.
3. The skill must prepare all approved products from the Excel file in Vinted without clicking `Publish`.
4. LLM values are suggestions until they are reviewed or confirmed.
5. Login, cookies, CAPTCHA, antibot controls, message sending, and publishing are not automated.
6. It must not be claimed that Vinted saved a draft until there is reproducible manual evidence.

## Tasks

- **T1** — S1-S6 — Decide on XLSX format first, configurable external provider, image access, and confirmation of the complete batch after dry-run. Route: parent + user gate. Commit: `ec57d6c` + decision 2026-12-14.
- **T2** — S1-S6 — Implement a safe XLSX contract and importer/exporter. Route: parent inline. Commit: pending.
- **T3** — S1-S6 — Implement structured LLM generation, provenance, validation, and deterministic fallback. Route: parent inline. Commit: pending.
- **T4** — S3-S6 — Implement a resumable queue, idempotency, cancellation, and receipts. Route: parent inline. Commit: pending.
- **T5** — S3-S6 — Create a canonical Pi skill with dry-run and deny-by-default permissions. Route: parent inline. Commit: pending.
- **T6** — S1-S6 — Integrate the queue with the Firefox extension and test one row without publishing. Route: parent after T4-T5. Commit: pending.
- **T7** — S6 — Verify terms/limits and real draft saving with a limited manual test. Route: parent + user gate. Commit: pending.

## Log

- **L1** — The user confirmed: «el plan de parece bien, puedes empezar a ejecutar».
- **L2** — The delegated read-only planner proposed `NN-VINTED-001`, a user story, phases, contracts, risks, and gates; it did not modify files or run tests.
- **L3** — Initial artifacts created: `docs/implementations/vinted-batch-excel/user-story.md`, `plan.md`, and `docs/gaps/vinted-batch-excel.md`.
- **L4** — Implementation remains pending T1: XLSX/CSV format, LLM provider/mode, controlled image access, and confirmation by batch.
- **L5** — User decision: «XLSX primero, CSV después»; «Proveedor externo configurable»; «Lote completo». The batch requires a dry-run, single confirmation, sequential execution, and cancellation; publishing remains manual.
- **L6** — T2 implemented with `read-excel-file` reader and internal XLSX writer without a vulnerable dependency. Verification: 43 tests passed, `npm audit --omit=dev` with no vulnerabilities, and clean `git diff --check`.
- **L7** — T3 implemented with a provider-neutral LLM adapter, structured output, deterministic fallback, and override preservation. Verification: 48 global tests passed; no external provider was called.
- **L8** — T4/T5 implemented: sequential queue with dry-run/cancellation and canonical Pi skill with traceability to the plan. Verification: 53 global tests passed, 0 production vulnerabilities, and clean diff. Integration of the runner with XLSX and the real extension remains outstanding.
- **L9** — Local T6 runner implemented: validates images, generates structured fallback/LLM output, and executes a full-batch dry-run. Verification: 55 global tests passed, 0 vulnerabilities, and clean diff. Real interaction with Vinted remains outstanding.
- **L10** — The review workbench can import an XLSX from Firefox and create local drafts with generated or edited titles/descriptions. Verification: 55 global tests passed; connecting the queue to a real Vinted row remains outstanding.
- **L11** — The browser XLSX reader was bundled with esbuild to avoid imports of unbundled packages. Local Playwright test: 1 row imported and title/description visible. `web-ext lint` with no warnings; complete WU-08 in real Vinted remains outstanding.
