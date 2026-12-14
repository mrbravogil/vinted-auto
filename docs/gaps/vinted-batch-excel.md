# Gaps — NN-VINTED-001

## G-01 — Documentación de permisos desactualizada

`README.md` y algunos documentos del MVP describen la integración Vinted como desactivada, mientras `extension/manifest.json` contiene `host_permissions` y `content_scripts` para detección y completado conservador. Debe actualizarse la documentación para distinguir detección, preparación y publicación.

**Impacto:** puede inducir a error sobre el alcance real de la extensión.

## G-02 — Guardado real de borradores Vinted no acreditado

El estado local `loaded-in-vinted` no demuestra que Vinted haya persistido un borrador. Hasta una prueba manual reproducible, usar `prepared-for-review` y no `saved-draft`.

## G-03 — Proveedor LLM y transferencia de imágenes sin decidir

No está decidido si se usará un modelo local o un proveedor externo, ni su retención, cuota, coste o política sobre imágenes. No enviar imágenes a un servicio externo antes de resolver este gap.

## G-04 — Acceso a rutas de imágenes

Una ruta en Excel no otorga por sí sola acceso general al filesystem a una extensión Firefox. Hay que definir importación controlada, raíz autorizada o aplicación local auxiliar.

## G-05 — Formato de intercambio

Todavía no se decidió entre XLSX y CSV. El modelo lógico debe ser independiente del formato y la primera implementación debe elegir uno.

## G-06 — Términos y límites de Vinted

Falta consultar y registrar literalmente las fuentes oficiales vigentes sobre automatización, rate limits, scraping, extensiones y uso de la cuenta. El lote real permanece bloqueado hasta esa comprobación.

## G-07 — Confirmación por lote

No está definida la política entre confirmación por fila, lote pequeño o lote completo. La recomendación inicial es una fila por vez y dry-run obligatorio.
