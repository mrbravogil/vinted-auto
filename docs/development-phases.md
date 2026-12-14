# Fases de desarrollo de vinted-auto

`vinted-auto` se desarrollará en siete fases verificables. Cada fase entrega una capacidad utilizable por sí misma y mantiene la publicación de productos y el envío de mensajes bajo control humano.

## Ruta rápida

| Fase | Entrega principal | Depende de |
|---|---|---|
| 0 | Contratos, seguridad y arquitectura | — |
| 1 | Borradores locales de productos | Fase 0 |
| 2 | Edición fotográfica no destructiva | Fase 1 |
| 3 | Generación asistida de fichas | Fases 1-2 |
| 4 | Extensión Firefox para completar Vinted | Fases 1 y 3 |
| 5 | Borradores de respuestas a clientes | Fases 0 y 4 |
| 6 | Robustez, privacidad y mantenimiento | Todas las anteriores |

## Fase 0 — Contratos y seguridad

### Objetivo

Fijar los límites del sistema antes de integrar datos personales, fotografías o páginas de Vinted.

### Entregables

- Esquema versionado del borrador de producto.
- Estados y transiciones permitidas para cada borrador.
- Modelo de permisos mínimos de la extensión.
- Contrato de comunicación entre aplicación local y extensión.
- Política de conservación y eliminación de datos.
- Registro de amenazas: cookies, credenciales, conversaciones y fotografías.
- Retirada del experimento de login automatizado con Playwright del flujo principal.

### Decisiones

- La sesión permanece dentro del Firefox normal del usuario.
- La extensión no solicita permisos de cookies, contraseñas, historial global ni interceptación de tráfico.
- Los datos se almacenan localmente por defecto.
- Una acción incierta se detiene y se entrega al usuario.

### Criterio de aceptación

Un borrador puede exportarse e importarse sin incluir secretos de sesión, y los permisos previstos pueden explicarse campo por campo.

## Fase 1 — Borradores locales

### Objetivo

Permitir preparar una ficha completa sin abrir Vinted.

### Entregables

- Listado de borradores con búsqueda y filtros por estado.
- Creación, edición, duplicado, archivado y eliminación confirmada.
- Campos de producto, dos medidas en centímetros, tamaño del paquete, defectos y notas privadas.
- Adjuntos fotográficos ordenables.
- Validación de campos obligatorios y contradicciones.
- Importación y exportación con versión de esquema.
- Guardado automático local y recuperación de cambios.

### Estados

`nuevo` → `en edición` → `listo para revisar` → `cargado en Vinted` → `publicado`

Un borrador también puede pasar a `archivado`. Ningún estado implica que la extensión haya publicado el producto.

### Criterio de aceptación

El usuario puede cerrar y volver a abrir la aplicación sin perder una ficha completa ni sus fotografías asociadas.

## Fase 2 — Edición fotográfica no destructiva

### Objetivo

Preparar imágenes consistentes sin ocultar defectos ni sustituir los originales.

### Entregables

- Importación de varias fotografías.
- Corrección de orientación.
- Recorte y encuadre asistidos.
- Ajustes de exposición, contraste y balance de blancos.
- Fondo uniforme opcional sin modificar la prenda.
- Redimensionado y compresión para web.
- Detección de borrosidad, oscuridad y duplicados.
- Comparador de original y resultado.
- Aprobación, descarte y restauración por fotografía.

### Reglas

- El original es inmutable.
- Cada transformación queda registrada.
- Las ediciones automáticas son propuestas, no resultados definitivos.
- Las fotografías con defectos visibles no pueden excluirse silenciosamente.

### Criterio de aceptación

Todas las fotografías procesadas pueden compararse con sus originales y revertirse sin pérdida.

## Fase 3 — Generación asistida de fichas

### Objetivo

Convertir datos confirmados y fotografías aprobadas en una ficha consistente y editable.

### Entregables

- Plantillas por tipo de prenda.
- Título sugerido.
- Descripción estructurada.
- Sugerencias de categoría, marca, talle, color, material y estado.
- Inclusión explícita de medidas y defectos declarados.
- Validación de datos faltantes o contradictorios.
- Precio sugerido separado del precio confirmado.
- Diferenciación visual entre valor sugerido y valor aprobado.

### Evolución de generación

1. Reglas y plantillas locales.
2. Sugerencias basadas en los datos confirmados.
3. Modelo local opcional.
4. Servicios externos sólo tras una decisión explícita de privacidad.

### Criterio de aceptación

La ficha no puede marcarse como `lista para revisar` mientras conserve atributos críticos sin confirmar.

## Fase 4 — Extensión Firefox

### Objetivo

Completar de manera asistida el formulario que el usuario abre dentro de su sesión normal de Vinted.

### Entregables

- Extensión Manifest V3 compatible con Firefox.
- Permisos limitados a `https://www.vinted.es/*` y almacenamiento local.
- Popup o panel lateral con el estado de la página.
- Selección de un borrador local.
- Detección conservadora del formulario de producto.
- Completar primero título, descripción y precio.
- Completar marca, talla, estado, color, material y las dos medidas solamente cuando el campo sea inequívoco.
- Seleccionar el tamaño del paquete confirmado: pequeño, mediano, grande o grande y pesado.
- Mostrar que el comprador paga los gastos de envío sin alterar esa condición.
- Asistencia para seleccionar y ordenar fotografías.
- Resumen de campos completados, omitidos y pendientes.
- Acción visible para detener la integración.

### Estados de la extensión

- `Página no compatible`.
- `Formulario detectado`.
- `Borrador no seleccionado`.
- `Listo para completar`.
- `Completando`.
- `Completado parcialmente`.
- `Listo para revisión manual`.
- `Detenido por seguridad`.

### Límites obligatorios

- No automatizar el login.
- No pulsar `Publicar`.
- No enviar mensajes.
- No aceptar ofertas.
- No resolver CAPTCHA ni controles antibot.
- No escribir un campo cuando haya más de una interpretación razonable.

### Criterio de aceptación

La extensión completa una ficha de prueba, informa todos los campos que no pudo resolver y deja la publicación exclusivamente al usuario.

## Fase 5 — Borradores de respuestas

### Objetivo

Reducir el trabajo repetitivo en conversaciones sin enviar mensajes automáticamente.

### Entregables

- Plantillas editables para preguntas frecuentes.
- Variables de producto confirmadas: título, precio, medidas y disponibilidad.
- Lectura de la conversación visible únicamente tras una acción del usuario.
- Propuesta de respuesta editable.
- Inserción en el cuadro de texto de Vinted.
- Historial local opcional de borradores, sin guardar conversaciones completas por defecto.

### Casos iniciales

- Disponibilidad.
- Medidas.
- Estado o defectos.
- Precio y contraofertas manuales.
- Fecha estimada de envío.
- Agradecimiento después de una compra.

### Criterio de aceptación

La extensión puede preparar una respuesta relevante, pero sólo el usuario puede pulsar `Enviar`.

## Fase 6 — Robustez y mantenimiento

### Objetivo

Mantener la integración segura frente a cambios de Vinted y fallos locales.

### Entregables

- Fixtures de formularios representativos sin datos personales.
- Pruebas de detección y completado.
- Detección de selectores ambiguos o ausentes.
- Registros sin cookies, tokens, conversaciones ni imágenes privadas.
- Migraciones versionadas de borradores.
- Exportación, copia de seguridad y borrado de datos.
- Interruptor para desactivar toda interacción con Vinted.
- Documentación de instalación, permisos, actualización y desinstalación.

### Criterio de aceptación

Un cambio desconocido en la página de Vinted produce un estado seguro y explicable, nunca una escritura silenciosa en el campo equivocado.

## Hitos de entrega

### Hito A — Catálogo local

Incluye las fases 0 y 1. Permite crear y conservar borradores.

### Hito B — Estudio fotográfico

Añade la fase 2. Permite preparar imágenes aprobadas sin alterar originales.

### Hito C — Ficha lista para revisar

Añade la fase 3. Produce textos y atributos confirmables.

### Hito D — Asistente de Vinted

Añade la fase 4. Completa el formulario abierto y se detiene antes de publicar.

### Hito E — Asistente de conversaciones

Añade la fase 5. Prepara respuestas y se detiene antes de enviar.

### Hito F — Versión mantenible

Completa la fase 6 con pruebas, privacidad, recuperación y documentación.

## Definición de terminado para cada fase

- [ ] Los criterios de aceptación están cubiertos por pruebas o evidencia funcional reproducible.
- [ ] Los errores dejan el sistema en un estado seguro.
- [ ] No se guardan secretos ni datos personales innecesarios.
- [ ] La interfaz explica qué fue automático y qué requiere revisión.
- [ ] La documentación refleja el comportamiento real.
- [ ] Publicar y enviar continúan siendo acciones manuales.

## Próximo paso

Diseñar el flujo de la extensión alrededor de tres momentos: detectar la página, completar un borrador y entregar una revisión clara antes de que el usuario continúe manualmente.
