---
name: vinted-batch-preparer
description: "Trigger: preparar lote Vinted, procesar Excel de Vinted, crear borradores Vinted, subir borradores desde Excel. Ejecuta un lote validado en dry-run o preparación secuencial sin publicar."
license: Apache-2.0
metadata:
  author: "Maria Bravo"
  version: "1.0"
---

# Preparador de lotes Vinted

## Activation Contract

Activá esta skill sólo con un XLSX validado, una raíz de imágenes autorizada y una sesión normal de Firefox abierta por el usuario. No automatices login ni uses cookies.

- **Plan de origen:** [NN-VINTED-001](../../docs/implementations/vinted-batch-excel/plan.md)

## Hard Rules

- Ejecutá primero `dry-run` y presentá el resumen completo del lote.
- Requerí una confirmación humana única antes de preparar el lote completo.
- Procesá una fila por vez; respetá pausa, cancelación, límites y recibos.
- Completá sólo campos inequívocos; si el formulario cambia, detené la fila.
- No pulses `Publicar`, `Enviar` ni `Aceptar oferta`.
- No resuelvas CAPTCHA, antibot, login ni límites de Vinted.
- No marques `saved-draft`: usa `prepared-for-review` hasta evidencia manual.
- No envíes rutas locales, cookies, credenciales ni prompts completos a logs.

## Decision Gates

| Situación | Acción |
|---|---|
| Fila inválida o imagen fuera de raíz | Marcar error y continuar sin LLM. |
| Campo o categoría ambiguos | No escribir; marcar `blocked-human`. |
| Sesión cerrada o Vinted inesperado | Pausar el lote. |
| Cancelación | No iniciar filas nuevas; conservar recibo. |
| Cualquier indicio de publicación | Abortar inmediatamente. |

## Execution Steps

1. Validá XLSX, schema, `row_id`, rutas y estados.
2. Ejecutá dry-run y mostrale al usuario filas, warnings y coste estimado.
3. Esperá confirmación explícita del lote completo.
4. Prepará filas secuencialmente mediante la extensión.
5. Registrá cada transición y recibo sin secretos.
6. Detenéte antes de publicar y devolvé el resultado por fila.

## Output Contract

Devolvé `batch_id`, modo, filas procesadas, estados, campos completados/pendientes, errores, cancelación, proveedor/modelo LLM y riesgos residuales. Diferenciá siempre `prepared-for-review` de `saved-draft`.

## References

- [Plan](../../docs/implementations/vinted-batch-excel/plan.md)
- [User story](../../docs/implementations/vinted-batch-excel/user-story.md)
