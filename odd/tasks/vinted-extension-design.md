# Vinted extension design

Planificar las fases del proyecto y diseñar la experiencia inicial de la extensión Firefox sin automatizar publicación, envío ni autenticación.

## Specs

1. **S1** — «el objetivo es poder automatizar la edicion de fotos de las prendas, la creacion de ficha de productos, subir los textos a vinted y crear borradores»
2. **S2** — «una vez hecho el plan.md crea las fases de desarrollo del proyecto, y unas vez definidas las fases empieza a diseñar la extension»
3. **S3** — «a mi lo que mas me interesa es la automatizacion de subida de productos aunque se queden en borrador para despues publicar yo, y borradores de mensaje a respuesta de clientes»
4. **S4** — «La publicación de productos y el envío de mensajes permanecerán siempre bajo confirmación humana.»

## Tasks

- **T1** — S1-S4 — Documentar fases, entregables, dependencias, criterios de aceptación y límites de seguridad. Route: parent inline. Commit: `c3679c6`.
- **T2** — S2-S4 — Diseñar tres direcciones visuales para el flujo principal de la extensión Firefox. Route: parent inline with gentle-design. Commits: `9e63bbd`, `65c2f94`.
- **T3** — S1-S4 — Verificar estructura documental, accesibilidad básica y coherencia entre fases, plan y artboards. Route: parent inline. Commit: `65c2f94`.

## Log

- **L1** — «una vez hecho el plan.md crea las fases de desarrollo del proyecto, y unas vez definidas las fases empieza a diseñar la extension»
- **L2** — Diseño creado en `design/vinted-extension/` con `01-guided-side-panel.html`, `02-compact-command-popup.html` y `03-review-workbench.html`; las tres direcciones son alternativas hasta que el usuario elija una.
- **L3** — Verificación observada: `npm test` con 4 pruebas aprobadas, render de los tres artboards y comprobación responsive del workbench a 390 px sin desbordamiento horizontal.
