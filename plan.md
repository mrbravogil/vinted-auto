# Plan de automatización para vendedores de Vinted

El objetivo de `vinted-auto` es asistir a un vendedor de ropa en la preparación de fotografías, la creación de fichas de producto, la carga de textos en Vinted y la gestión de borradores. La publicación de productos y el envío de mensajes permanecerán siempre bajo confirmación humana.

## Resultado esperado

El flujo ideal será:

1. El vendedor selecciona las fotografías de una prenda.
2. La aplicación propone ediciones y genera versiones optimizadas.
3. El vendedor introduce o confirma los datos básicos del producto.
4. La aplicación genera una ficha completa y editable.
5. El borrador se guarda localmente.
6. Una extensión de Firefox completa el formulario abierto en Vinted.
7. El vendedor revisa la ficha y decide si la publica.

## Principios

- **Confirmación humana:** la herramienta no publicará productos ni enviará mensajes automáticamente.
- **Sesión protegida:** la extensión utilizará la sesión ya abierta en Firefox, sin leer ni exportar cookies o contraseñas.
- **Datos locales:** los borradores y las fotografías procesadas se guardarán localmente por defecto.
- **Edición honesta:** las mejoras fotográficas no deberán ocultar defectos ni alterar de forma engañosa el color o el estado de la prenda.
- **Automatización gradual:** cada etapa deberá funcionar de manera manual y verificable antes de añadir inteligencia artificial.
- **Tolerancia a cambios:** la integración con Vinted deberá detectar cambios en formularios y detenerse de forma segura si un campo deja de reconocerse.

## Alcance del producto

| Área | Automatización prevista | Acción reservada al usuario |
|---|---|---|
| Fotografías | Recorte, encuadre, iluminación, fondo, redimensionado y control de calidad | Aprobar las imágenes finales |
| Ficha de producto | Generar título, descripción y atributos sugeridos | Confirmar que los datos sean correctos |
| Borradores | Guardar, editar, duplicar y archivar fichas localmente | Elegir qué borrador usar |
| Vinted | Completar el formulario abierto desde Firefox | Pulsar `Publicar` |
| Mensajes | Preparar respuestas y plantillas | Pulsar `Enviar` |

## Arquitectura inicial

### Aplicación local

Será la fuente principal de los borradores y contendrá:

- Catálogo local de prendas.
- Fotografías originales y procesadas.
- Editor de fichas de producto.
- Plantillas de títulos y descripciones.
- Estado de cada borrador.
- Historial de revisiones y errores de validación.

### Extensión de Firefox

Actuará únicamente sobre páginas de `https://www.vinted.es/` y permitirá:

- Detectar el formulario de creación o edición de productos.
- Recibir un borrador seleccionado desde la aplicación local.
- Completar campos reconocidos.
- Avisar qué campos no pudo completar.
- Preparar una respuesta dentro de una conversación.
- Detenerse antes de publicar o enviar.

La extensión no solicitará permisos para cookies, contraseñas, historial global ni interceptación de tráfico.

### Modelo de borrador

Cada producto tendrá, como mínimo:

- Identificador local.
- Estado: `nuevo`, `en edición`, `listo para revisar`, `cargado en Vinted`, `publicado` o `archivado`.
- Fotografías originales y procesadas.
- Título.
- Descripción.
- Categoría y subcategoría.
- Marca.
- Talle.
- Estado de conservación.
- Colores.
- Materiales.
- Precio propuesto y precio confirmado.
- Dos medidas en centímetros, con su significado.
- Tamaño del paquete: pequeño, mediano, grande o grande y pesado.
- Indicación de que el comprador paga los gastos de envío.
- Defectos o detalles que deben declararse.
- Notas privadas.
- Fecha de creación y última modificación.

## Fases de desarrollo

### Fase 1 — Borradores locales

Construir primero una base independiente de Vinted.

- [ ] Definir el formato de los borradores.
- [ ] Crear, editar, duplicar y archivar un producto.
- [ ] Adjuntar y ordenar fotografías.
- [ ] Validar los campos obligatorios.
- [ ] Exportar e importar un borrador sin perder información.

**Criterio de aceptación:** un producto completo puede prepararse y conservarse localmente sin abrir Vinted.

### Fase 2 — Edición de fotografías

Crear un flujo no destructivo que preserve siempre las imágenes originales.

- [ ] Corregir orientación.
- [ ] Recortar y centrar la prenda.
- [ ] Ajustar exposición, contraste y balance de blancos.
- [ ] Uniformar o eliminar el fondo sin modificar la prenda.
- [ ] Redimensionar y comprimir para la web.
- [ ] Detectar fotografías borrosas, oscuras o duplicadas.
- [ ] Comparar el original y el resultado antes de aprobarlo.
- [ ] Procesar varias fotografías de una misma prenda.

**Criterio de aceptación:** el usuario puede aprobar o descartar cada edición, y el original nunca se sobrescribe.

### Fase 3 — Generación de fichas

Convertir los datos confirmados y las fotografías en una ficha editable.

- [ ] Proponer un título claro y consistente.
- [ ] Generar una descripción estructurada.
- [ ] Sugerir categoría, marca, talle, color, material y estado.
- [ ] Incorporar medidas y defectos declarados.
- [ ] Detectar contradicciones o información faltante.
- [ ] Proponer un precio sin cambiarlo automáticamente.
- [ ] Permitir plantillas por tipo de prenda.

**Criterio de aceptación:** ninguna sugerencia se considera confirmada hasta que el usuario la revise.

### Fase 4 — Extensión de Firefox

Integrar los borradores con la sesión normal del usuario, evitando automatizar el login.

- [ ] Crear una extensión compatible con Firefox.
- [ ] Limitar permisos a las páginas necesarias de Vinted.
- [ ] Detectar la página de creación de producto.
- [ ] Completar primero campos de texto simples.
- [ ] Completar selectores como categoría, marca, talla, estado, color y material.
- [ ] Completar las dos medidas en centímetros cuando estén confirmadas.
- [ ] Seleccionar el tamaño del paquete confirmado.
- [ ] Asistir la selección y carga de fotografías.
- [ ] Mostrar un resumen de campos completados y pendientes.
- [ ] Detenerse antes de `Publicar`.

**Criterio de aceptación:** la extensión completa una ficha de prueba sin publicar el producto y sin acceder a credenciales o cookies.

### Fase 5 — Borradores de respuestas

Añadir asistencia para conversaciones sin enviar mensajes automáticamente.

- [ ] Crear plantillas editables para preguntas frecuentes.
- [ ] Leer solamente la conversación visible cuando el usuario lo solicite.
- [ ] Preparar una respuesta basada en el contexto visible.
- [ ] Insertar la respuesta en el cuadro de texto.
- [ ] Detenerse antes de `Enviar`.
- [ ] Evitar enviar conversaciones a servicios externos por defecto.

**Criterio de aceptación:** el usuario puede revisar y modificar la respuesta completa antes de decidir si la envía.

### Fase 6 — Robustez y mantenimiento

- [ ] Detectar cambios en la estructura de Vinted.
- [ ] Evitar completar campos cuando la identificación sea incierta.
- [ ] Registrar errores sin guardar información sensible.
- [ ] Añadir pruebas sobre formularios representativos.
- [ ] Permitir desactivar inmediatamente toda integración con Vinted.
- [ ] Documentar instalación, permisos, recuperación y desinstalación.

## Primera versión mínima viable

La primera versión entregable incluirá:

1. Borradores locales de productos.
2. Selección y orden de fotografías.
3. Ediciones básicas no destructivas.
4. Generación editable de título y descripción mediante reglas y plantillas.
5. Extensión temporal de Firefox.
6. Carga asistida de textos en el formulario de Vinted.
7. Confirmación manual para publicar.

Quedan fuera de la primera versión:

- Login automatizado.
- Publicación automática.
- Envío automático de mensajes.
- Aceptación automática de ofertas.
- Extracción masiva de productos o precios.
- Circunvención de CAPTCHA, controles antibot o restricciones de Vinted.
- Uso de conversaciones de clientes para entrenar modelos.

## Decisiones pendientes

Antes de implementar las fases correspondientes habrá que decidir:

- Si la aplicación local será web, de escritorio o una interfaz servida únicamente en `localhost`.
- Qué herramientas se usarán para procesar imágenes.
- Si las sugerencias de texto usarán reglas, un modelo local o un servicio externo.
- Cómo se comunicarán la aplicación local y la extensión.
- Cuánto tiempo se conservarán fotografías, borradores y conversaciones.
- Si el precio se sugerirá manualmente o mediante información comparativa permitida.

## Orden recomendado

Empezar por los borradores locales y la edición de fotografías. Después se construirá la extensión con una ficha de prueba conocida. La generación inteligente de textos y respuestas se añadirá solamente cuando el flujo básico sea estable, revisable y seguro.
