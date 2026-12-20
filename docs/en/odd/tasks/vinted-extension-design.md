# Vinted extension design

Plan the project phases and design the initial Firefox extension experience without automating publishing, sending, or authentication.

## Specs

1. **S1** — «el objetivo es poder automatizar la edicion de fotos de las prendas, la creacion de ficha de productos, subir los textos a vinted y crear borradores»
2. **S2** — «una vez hecho el plan.md crea las fases de desarrollo del proyecto, y unas vez definidas las fases empieza a diseñar la extension»
3. **S3** — «a mi lo que mas me interesa es la automatizacion de subida de productos aunque se queden en borrador para despues publicar yo, y borradores de mensaje a respuesta de clientes»
4. **S4** — «La publicación de productos y el envío de mensajes permanecerán siempre bajo confirmación humana.»
5. **S5** — «Subir artículo
Fotos
Información sobre el artículo

    Título
    Descripción (opcional)

Detalles del artículo

    Categoría
    Marca
    Talla
    Medidas (recomendado)
    cm
    cm

    Aprende a medir una prenda correctamente. Consulta nuestra guía de medidas.
    Estado
    Color
    Material (recomendado)

Precio
Precio
Envío

Selecciona el tamaño del paquete
Pequeño
Para artículos que quepan en un sobre grande.
Recomendado
Mediano
Para artículos que quepan en una caja de zapatos.
Grande
Para artículos que quepan en una caja de mudanza.
Grande y pesado
Para artículos de más de 2 kg que quepan en una caja de mudanzas.
El comprador pagará los gastos de envío
 estos son los datos del panel de creacion de producto nuevo»

## Tasks

- **T1** — S1-S4 — Document phases, deliverables, dependencies, acceptance criteria, and safety limits. Route: parent inline. Commit: `c3679c6`.
- **T2** — S2-S5 — Design three visual directions and adapt `03-review-workbench.html` to the real product form fields. Route: parent inline with gentle-design. Commits: `9e63bbd`, `65c2f94`, `ae7fc90`.
- **T3** — S1-S4 — Verify document structure, basic accessibility, and consistency among phases, plan, and artboards. Route: parent inline. Commit: `65c2f94`.

## Log

- **L1** — «una vez hecho el plan.md crea las fases de desarrollo del proyecto, y unas vez definidas las fases empieza a diseñar la extension»
- **L2** — Design created in `design/vinted-extension/` with `01-guided-side-panel.html`, `02-compact-command-popup.html`, and `03-review-workbench.html`; the three directions are alternatives until the user chooses one.
- **L3** — Observed verification: `npm test` with 4 tests passed, rendering of all three artboards, and responsive check of the workbench at 390 px without horizontal overflow.
- **L4** — User decision: «Panel lateral guiado». `01-guided-side-panel.html` will be the base direction for future implementation; the other artboards remain alternatives.
- **L5** — The user provided the real «Subir artículo» form structure: photos; title; optional description; category; brand; size; two measurements in cm; condition; color; recommended material; price; and small, medium, large, or large and heavy package sizes, with shipping costs paid by the buyer.
- **L6** — Corrected user decision: «okai, he elegido la tercera». `03-review-workbench.html` replaces the guided panel as the chosen direction; the other artboards remain alternatives.
- **L7** — The review workbench incorporates the observed «Subir artículo» fields and was verified with 5 tests passed, desktop rendering without overflow, and narrow rendering without horizontal overflow.
- **L8** — Implementation handoff: `03-review-workbench.html` is the chosen artboard; `01-guided-side-panel.html` and `02-compact-command-popup.html` remain alternatives.
