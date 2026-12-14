# Vinted extension MVP

Implementar el flujo local previo a Vinted: borradores, edición fotográfica, generación de ficha y mesa de revisión de la extensión. La integración real con la página de Vinted queda como frontera explícita para la siguiente interacción con el usuario.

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

- **T1** — S1-S5 — Crear contratos versionados, almacenamiento local, manifiesto Firefox y fixtures sin conexión a Vinted. Route: parent inline. Commit: pending.
- **T2** — S2, S5-S6 — Implementar edición fotográfica no destructiva y controles de calidad usando `photos/camisetarayas.jpeg` sólo como entrada local de verificación. Route: delegated writer. Commit: pending.
- **T3** — S2-S5 — Implementar generación local y validación de fichas de producto. Route: delegated writer. Commit: pending.
- **T4** — S3-S5 — Implementar la mesa de revisión y el mapeo seguro de campos contra un fixture local de «Subir artículo». Route: delegated writer. Commit: pending.
- **T5** — S2-S5 — Integrar dashboard, persistencia, fotos, ficha y revisión en una extensión Firefox cargable temporalmente. Route: parent inline. Commit: pending.
- **T6** — S1-S6 — Ejecutar pruebas, build, prueba funcional local con la camiseta a rayas y documentar la frontera que requiere interactuar con Vinted. Route: parent inline. Commit: pending.

## Log

- **L1** — «sigue los siguientes pasos del plan, no me avises hasta que no tengas interactuar con Vinted»
- **L2** — «en el proyecto tienes una carpeta llamada photos y dentro tienes una imagen de una camiseta a rayas»
- **L3** — La implementación se detendrá antes de inspeccionar, cargar o modificar una página real de Vinted.
