# NN-VINTED-001 — Preparación por lotes de fichas de Vinted desde Excel

Iniciativa planificada para importar rutas de imágenes desde Excel, generar fichas editables con un LLM y preparar formularios de Vinted sin publicar.

## Specs

1. El usuario sólo debería necesitar aportar una ruta de imagen y, opcionalmente, una descripción breve.
2. El sistema debe producir un Excel enriquecido que el usuario pueda modificar antes de procesarlo.
3. La skill debe preparar todos los productos aprobados del Excel en Vinted sin pulsar `Publicar`.
4. Los valores del LLM son sugerencias hasta su revisión o confirmación.
5. No se automatizan login, cookies, CAPTCHA, controles antibot, envío de mensajes ni publicación.
6. No se afirmará que Vinted guardó un borrador hasta contar con evidencia manual reproducible.

## Tasks

- **T1** — S1-S6 — Decidir formato XLSX primero, proveedor externo configurable, acceso a imágenes y confirmación de lote completo tras dry-run. Route: parent + user gate. Commit: `ec57d6c` + decisión 2026-12-14.
- **T2** — S1-S6 — Implementar contrato e importador/exportador XLSX seguro. Route: parent inline. Commit: pending.
- **T3** — S1-S6 — Implementar generación LLM estructurada, procedencia, validación y fallback determinista. Route: parent inline. Commit: pending.
- **T4** — S3-S6 — Implementar cola reanudable, idempotencia, cancelación y recibos. Route: parent inline. Commit: pending.
- **T5** — S3-S6 — Crear skill Pi canónica con dry-run y permisos deny-by-default. Route: parent inline. Commit: pending.
- **T6** — S3-S6 — Integrar la cola con la extensión Firefox y probar una fila sin publicar. Route: parent after T4-T5. Commit: pending.
- **T7** — S6 — Verificar términos/límites y guardado real de borradores con una prueba manual limitada. Route: parent + user gate. Commit: pending.

## Log

- **L1** — El usuario confirmó: «el plan de parece bien, puedes empezar a ejecutar».
- **L2** — El planificador delegado de solo lectura propuso `NN-VINTED-001`, user story, fases, contratos, riesgos y gates; no modificó archivos ni ejecutó tests.
- **L3** — Artefactos iniciales creados: `docs/implementations/vinted-batch-excel/user-story.md`, `plan.md` y `docs/gaps/vinted-batch-excel.md`.
- **L4** — La implementación queda pendiente de T1: formato XLSX/CSV, proveedor/modo LLM, acceso controlado a imágenes y confirmación por lote.
- **L5** — Decisión del usuario: «XLSX primero, CSV después»; «Proveedor externo configurable»; «Lote completo». El lote requiere dry-run, confirmación única, ejecución secuencial y cancelación; publicar sigue siendo manual.
- **L6** — T2 implementado con lector `read-excel-file` y escritor XLSX interno sin dependencia vulnerable. Verificación: 43 tests aprobados, `npm audit --omit=dev` sin vulnerabilidades y `git diff --check` limpio.
- **L7** — T3 implementado con adaptador LLM proveedor-neutral, salida estructurada, fallback determinista y preservación de overrides. Verificación: 48 tests globales aprobados; no se llamó a ningún proveedor externo.
- **L8** — T4/T5 implementados: cola secuencial con dry-run/cancelación y skill Pi canónica con trazabilidad al plan. Verificación: 53 tests globales aprobados, 0 vulnerabilidades de producción y diff limpio. Falta integrar runner con XLSX y extensión real.
- **L9** — Runner T6 local implementado: valida imágenes, genera fallback/LLM estructurado y ejecuta dry-run de lote completo. Verificación: 55 tests globales aprobados, 0 vulnerabilidades y diff limpio. La interacción real con Vinted sigue pendiente.
- **L10** — La mesa de revisión permite importar un XLSX desde Firefox y crear borradores locales con títulos/descripciones generados o editados. Verificación: 55 tests globales aprobados; falta conectar la cola con una fila real en Vinted.
- **L11** — Se empaquetó el lector browser XLSX con esbuild para evitar imports de paquetes sin bundle. Prueba Playwright local: 1 fila importada y título/descripción visibles. `web-ext lint` sin warnings; falta WU-08 completo en Vinted real.
