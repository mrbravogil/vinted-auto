# Vinted extension MVP

Implement the local pre-Vinted flow: drafts, photo editing, listing generation, and the extension review workbench. Real integration with the Vinted page remains an explicit boundary for the next interaction with the user.

## Specs

1. **S1** — «sigue los siguientes pasos del plan, no me avises hasta que no tengas interactuar con Vinted»
2. **S2** — «el objetivo es poder automatizar la edicion de fotos de las prendas, la creacion de ficha de productos, subir los textos a vinted y crear borradores»
3. **S3** — «a mi lo que mas me interesa es la automatizacion de subida de productos aunque se queden en borrador para despues publicar yo, y borradores de mensaje a respuesta de clientes»
4. **S4** — «okai, he elegido la tercera»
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
6. **S6** — «en el proyecto tienes una carpeta llamada photos y dentro tienes una imagen de una camiseta a rayas»

## Tasks

- **T1** — S1-S5 — Create versioned contracts, local storage, Firefox manifest, and fixtures offline from Vinted. Route: parent inline. Commit: `07465d1`.
- **T2** — S2, S5-S6 — Implement non-destructive photo editing and quality controls using `photos/camisetarayas.jpeg` only as a local verification input. Route: parent inline after writer bootstrap was unavailable. Commit: `30334bd`.
- **T3** — S2-S5 — Implement local generation and validation of product listings. Route: parent inline after writer bootstrap was unavailable. Commit: `343b56e`.
- **T4** — S3-S5 — Implement the review workbench and safe field mapping against a local «Subir artículo» fixture. Route: parent inline after writer bootstrap was unavailable. Commit: `c00f746`.
- **T5** — S2-S5 — Integrate dashboard, persistence, photos, listing, review, and reply drafts in a Firefox extension that can be temporarily loaded. Route: parent inline. Commits: `82aba0b`, `404658f`.
- **T6** — S1-S6 — Run tests, Firefox lint, a local functional test with the striped-shirt image, and document the boundary that requires interaction with Vinted. Route: parent inline. Commit: `ec09067`.

## Log

- **L1** — «sigue los siguientes pasos del plan, no me avises hasta que no tengas interactuar con Vinted»
- **L2** — «en el proyecto tienes una carpeta llamada photos y dentro tienes una imagen de una camiseta a rayas»
- **L3** — Implementation will stop before inspecting, loading, or modifying a real Vinted page.
- **L4** — Writers could not prepare the nested Git repository from the session's safe root; T2-T4 were implemented inline while respecting the same disjoint surfaces.
- **L5** — Observed verification: 32 tests passed; `web-ext lint` with 0 errors, 0 notices, and 0 warnings; functional walkthrough with `photos/camisetarayas.jpeg` preserved the original, generated a variant, and produced 11 safe fields, 2 manual fields, and 0 pending fields.
- **L6** — Boundary reached: the manifest has neither `host_permissions` nor `content_scripts`. The next step requires temporarily loading the extension in Firefox and inspecting Vinted's real DOM with the user's session.
- **L7** — Interaction observed in Firefox: the user confirmed that «formulario detectado» appears on the real «Subir artículo» page. Read-only detection works; no fields have yet been written.
- **L8** — `NN-VINTED-001` ([Excel batch plan](../../implementations/vinted-batch-excel/plan.md)) expands this MVP and turns it into a UI adapter; reusable code is not removed.
