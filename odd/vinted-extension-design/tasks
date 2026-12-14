# Vinted extension design

Planificar las fases del proyecto y diseñar la experiencia inicial de la extensión Firefox sin automatizar publicación, envío ni autenticación.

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

- **T1** — S1-S4 — Documentar fases, entregables, dependencias, criterios de aceptación y límites de seguridad. Route: parent inline. Commit: `c3679c6`.
- **T2** — S2-S5 — Diseñar tres direcciones visuales y adaptar `03-review-workbench.html` a los campos reales del formulario de producto. Route: parent inline with gentle-design. Commits: `9e63bbd`, `65c2f94`, `ae7fc90`.
- **T3** — S1-S4 — Verificar estructura documental, accesibilidad básica y coherencia entre fases, plan y artboards. Route: parent inline. Commit: `65c2f94`.

## Log

- **L1** — «una vez hecho el plan.md crea las fases de desarrollo del proyecto, y unas vez definidas las fases empieza a diseñar la extension»
- **L2** — Diseño creado en `design/vinted-extension/` con `01-guided-side-panel.html`, `02-compact-command-popup.html` y `03-review-workbench.html`; las tres direcciones son alternativas hasta que el usuario elija una.
- **L3** — Verificación observada: `npm test` con 4 pruebas aprobadas, render de los tres artboards y comprobación responsive del workbench a 390 px sin desbordamiento horizontal.
- **L4** — Decisión del usuario: «Panel lateral guiado». `01-guided-side-panel.html` será la dirección base para la futura implementación; los otros artboards permanecen como alternativas.
- **L5** — El usuario proporcionó la estructura real del formulario «Subir artículo»: fotos; título; descripción opcional; categoría; marca; talla; dos medidas en cm; estado; color; material recomendado; precio; y tamaños de paquete pequeño, mediano, grande o grande y pesado, con gastos de envío pagados por el comprador.
- **L6** — Decisión corregida del usuario: «okai, he elegido la tercera». `03-review-workbench.html` reemplaza al panel guiado como dirección elegida; los otros artboards permanecen como alternativas.
- **L7** — La mesa de revisión incorpora los campos observados de «Subir artículo» y fue verificada con 5 pruebas aprobadas, render de escritorio sin desbordamiento y render estrecho sin desbordamiento horizontal.
- **L8** — Handoff de implementación: `03-review-workbench.html` es el artboard elegido; `01-guided-side-panel.html` y `02-compact-command-popup.html` permanecen como alternativas.
