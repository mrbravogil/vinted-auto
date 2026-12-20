# User story — Vinted Auto API-first con visión y borradores revisados

| Campo | Valor |
|---|---|
| ID de iniciativa | `NN-VINTED-002` |
| Prioridad | `P1` |
| Actores | Vendedor Pro, operador, backend de Vinted Auto, proveedor multimodal y Vinted Pro Integrations |
| Módulos afectados | `backend/` (propuesto), `extension/`, `skills/`, `docs/` |
| Plan técnico | [plan de implementación](plan.md) |
| Última revisión | 2026-12-20 |

## 1. Resultado

**Como** vendedor profesional con acceso autorizado a Vinted Pro Integrations, **quiero** cargar fotografías y datos mínimos de mis artículos, recibir una ficha estructurada que distinga observaciones, inferencias y datos pendientes, revisarla y crear un borrador oficial de Vinted, **para** reducir el trabajo repetitivo sin perder control sobre la exactitud, el inventario ni la publicación.

## 2. Problema y evidencia

Crear una ficha requiere inspeccionar fotografías, redactar título y descripción, elegir categoría, talla, color, condición y paquete, comprobar límites y repetir los mismos pasos para cada artículo. Una automatización basada sólo en visión puede inventar datos; una basada en el navegador es frágil y puede incumplir las condiciones; y una colección de skills sin backend no ofrece estado durable, idempotencia ni reconciliación.

La API oficial de Vinted Pro permite crear artículos y borradores, consultar estados, recibir webhooks y gestionar pedidos, pero su acceso está restringido a negocios Pro incluidos en una allowlist. Por eso la historia debe entregar valor en dos modos:

1. `api-enabled`: crea borradores oficiales y sincroniza estados.
2. `preparation-only`: prepara y exporta fichas revisadas cuando no existe acceso autorizado.

## 3. Alcance

### Incluido

- Ingesta de fotografías, SKU/referencia, precio y datos aportados por el operador.
- Extracción visual estructurada con confianza, evidencia y abstención.
- Generación de título y descripción con salida JSON validada.
- Separación entre datos observados, aportados, derivados y confirmados.
- Mapeo contra ontologías oficiales de Vinted.
- Validación de campos, compatibilidades y límites antes del envío.
- Revisión humana y versionado de la ficha.
- Creación de borradores mediante la API oficial cuando exista acceso.
- Seguimiento asíncrono, webhooks firmados y reconciliación.
- Actualización de inventario cuando un artículo se vende o retira.
- Operación mediante UI/CLI; skills y MCP sólo sobre contratos estables.

### No incluido

- Publicación automática en la primera entrega.
- Bots de navegador, scraping, ingeniería inversa o endpoints privados.
- Login, CAPTCHA o evasión de rate limits.
- Confirmar automáticamente autenticidad, composición, talla o defectos no observables.
- Enviar fotografías a un proveedor sin una decisión explícita de privacidad.
- Sincronización multicanal completa; será otra iniciativa si se solicita.

## 4. Reglas observables

| ID | Regla |
|---|---|
| R-01 | Cada producto tiene una referencia interna estable y no puede crear dos borradores activos para la misma revisión aprobada. |
| R-02 | Cada atributo propuesto conserva fuente, confianza y evidencia; un campo sin evidencia suficiente queda pendiente. |
| R-03 | La salida del modelo se valida contra un schema y no puede introducir campos o IDs externos desconocidos. |
| R-04 | Los IDs de categoría, talla, color, condición y paquete proceden de una ontología oficial cacheada. |
| R-05 | Marca, talla, condición, defectos, precio y cualquier campo marcado como sensible requieren confirmación humana. |
| R-06 | Modificar una ficha después de aprobarla invalida la aprobación de los campos afectados. |
| R-07 | Sólo una revisión en estado `approved-for-draft` puede llamar a Vinted. |
| R-08 | Un `202 Accepted` no se presenta como artículo creado hasta recibir o consultar un estado terminal válido. |
| R-09 | Un timeout o resultado incierto se reconcilia antes de reintentar. |
| R-10 | Un webhook sólo produce efectos después de validar su firma y deduplicarlo. |
| R-11 | `429` y `503` respetan `Retry-After`; `SOURCE_SUSPENDED` no se reintenta. |
| R-12 | Sin allowlist, el sistema no intenta automatizar la web y entrega una ficha exportable. |
| R-13 | La publicación sigue siendo una acción humana y separada del MVP. |

## 5. Escenarios

### Acceso oficial disponible

```gherkin
Given una cuenta Vinted Pro incluida en la allowlist
And un token válido del entorno sandbox guardado fuera del repositorio
When el owner verifica la integración
Then el sistema firma una petición HMAC correctamente
And obtiene o valida la versión de las ontologías
And habilita el modo "api-enabled" sólo para ese entorno
```

### Acceso oficial no disponible

```gherkin
Given una cuenta Vinted Pro sin acceso a Vinted Pro Integrations
When el operador procesa un artículo
Then el sistema puede analizar, redactar, mapear candidatos y revisar la ficha
And permite exportar el resultado
But no intenta usar un bot, scraping ni endpoints privados
And muestra que la subida automática está bloqueada por falta de acceso autorizado
```

### Análisis visual con abstención

```gherkin
Given fotografías legibles de un artículo
And la etiqueta de talla no es visible
When el modelo analiza las imágenes
Then devuelve los atributos observables con confianza y evidencia
And marca la talla como pendiente
And no inventa una talla para completar la ficha
```

### Generación con procedencia

```gherkin
Given observaciones visuales y datos aportados por el operador
When el sistema genera título y descripción
Then cada afirmación de la ficha puede trazarse a una fuente
And el JSON cumple el schema vigente
And los campos no soportados quedan ausentes o pendientes
```

### Mapeo de ontología ambiguo

```gherkin
Given una propuesta que coincide con más de una categoría terminal
When el mapeador consulta la ontología cacheada
Then presenta candidatos compatibles al operador
And no selecciona un catalog_id arbitrario
And el artículo permanece bloqueado hasta la confirmación
```

### Revisión humana

```gherkin
Given una ficha validada con título, descripción, precio y atributos
When el operador revisa las diferencias y confirma los campos sensibles
Then se crea una nueva revisión aprobada e inmutable
And se registra actor, fecha y decisiones
And el artículo pasa a "approved-for-draft"
```

### Crear borrador oficial

```gherkin
Given una revisión en estado "approved-for-draft"
And fotografías accesibles mediante URLs válidas
And el modo "api-enabled" está habilitado
When el operador solicita crear el borrador
Then el sistema envía la revisión exacta con is_draft igual a true
And almacena la referencia e identificador devueltos
And mantiene el estado "submitting" hasta reconciliar el resultado asíncrono
And no publica el artículo
```

### Rechazo de validación

```gherkin
Given una ficha con título fuera de límites o talla incompatible con la categoría
When el operador intenta aprobarla
Then la validación falla con errores por campo
And no se llama a Vinted
And no se consume un slot ni se crea un registro de envío exitoso
```

### Resultado incierto

```gherkin
Given una petición de creación cuyo resultado no pudo confirmarse por timeout
When el worker evalúa un reintento
Then marca el envío como "submission-unknown"
And consulta el estado usando la referencia disponible
And no vuelve a crear el artículo hasta descartar un alta previa
```

### Rate limit temporal

```gherkin
Given una respuesta 429 o 503 con Retry-After
When el worker procesa el fallo
Then pausa sólo las operaciones afectadas durante el tiempo indicado
And conserva el estado y la idempotency key
And no aumenta la frecuencia para eludir el límite
```

### Cuenta o fuente suspendida

```gherkin
Given una respuesta SOURCE_SUSPENDED
When el adaptador procesa la respuesta
Then detiene nuevas llamadas para esa cuenta
And alerta al owner con una acción de contacto a Account Management
And no reintenta automáticamente
```

### Webhook de venta duplicado

```gherkin
Given un artículo activo y un webhook ITEM_SOLD con firma válida
When el mismo evento llega dos veces
Then el inventario se actualiza una sola vez
And ambos recibos quedan auditados
And el SKU no vuelve a ofrecerse como disponible
```

### Edición posterior a aprobación

```gherkin
Given una revisión aprobada
When el operador cambia el precio, la descripción o un atributo
Then el sistema crea una nueva revisión
And invalida la aprobación anterior para la nueva revisión
And exige validar y confirmar de nuevo antes de enviarla
```

## 6. Casos límite

| Caso | Comportamiento esperado |
|---|---|
| Foto duplicada | Detectar por hash y pedir reutilizar, reemplazar o continuar explícitamente. |
| Foto ilegible o demasiado grande | Rechazar antes del proveedor o normalizar según una regla documentada. |
| URL expirada durante proceso asíncrono | Marcar fallo, renovar de forma controlada y requerir nueva validación si cambia el contenido. |
| SKU ya vinculado a otro artículo activo | Bloquear creación y ofrecer reconciliación. |
| Ontología cambia de versión | Invalidar mappings afectados y volver a validar antes de enviar. |
| Categoría sin talla | No enviar `size_id` innecesario. |
| Categoría que exige talla | Bloquear hasta disponer de una opción compatible. |
| Campo de condición legado | Usar el atributo de condición vigente; no depender del fallback deprecado. |
| Lote supera slots disponibles | Rechazar o reducir el lote antes de enviarlo; no dejar un lote parcialmente ambiguo. |
| Request supera límite de tamaño | Particionar antes de enviar conservando idempotencia. |
| Evento fuera de orden | Aplicar reglas de versión/estado y reconciliar antes de retroceder un estado. |
| Secreto rotado | Fallar cerrado, cargar el nuevo secreto y volver a probar firma. |
| Dos operadores editan la misma revisión | Control de versión optimista y conflicto visible. |
| Proveedor IA no disponible | Mantener datos y pasar a fallback o revisión manual. |

## 7. Requisitos no funcionales

### Fiabilidad

- Cola durable, reanudable e idempotente.
- Ningún retry puede duplicar un artículo sin una reconciliación previa.
- Webhooks deduplicados y auditables.
- Copias/versiones suficientes para reconstruir qué ficha fue enviada.

### Rendimiento y límites

- Procesamiento por lotes configurable y limitado.
- Uso de batches API sin superar el máximo documentado.
- Respeto estricto de slots, request size, rate limits y `Retry-After`.
- Caché de ontologías actualizada por hash/versión, no por polling agresivo.

### Usabilidad

- La interfaz diferencia claramente observado, aportado, sugerido, confirmado, error y pendiente.
- Los bloqueos indican campo, motivo y acción necesaria.
- El operador puede comparar revisión anterior y nueva antes de aprobar.
- El modo activo (`preparation-only`, `sandbox`, `production`) siempre es visible.

### Observabilidad

- Correlación por `run_id`, `product_id`, `revision_id`, `submission_id` e `item_reference`.
- Métricas de corrección humana, abstención, rechazo, retry y duplicados evitados.
- Logs estructurados y redactados.

### Coste

- Presupuesto configurable por lote y proveedor.
- Caché de resultados por hash cuando sea seguro.
- Cancelación antes de iniciar nuevas llamadas costosas.

## 8. Seguridad y privacidad

- Access key y signing key no aparecen en repositorio, prompts, fixtures ni logs.
- Las fotografías se consideran datos sensibles del negocio.
- El proveedor multimodal sólo recibe los archivos y metadatos imprescindibles.
- La política de retención, región y entrenamiento del proveedor debe aprobarse antes de activarlo.
- Las URLs públicas de fotos son acotadas y difíciles de adivinar; su TTL se prueba contra el procesamiento asíncrono.
- Los webhooks se validan criptográficamente antes de producir efectos.
- Skills y MCP usan permisos deny-by-default y no exponen operaciones de publicación durante el MVP.
- El operador es responsable de exactitud, stock, propiedad, seguridad del producto y obligaciones de vendedor profesional.

## 9. Criterios de aceptación

### Acceso y arquitectura

- [ ] AC-01 — El sistema distingue `preparation-only`, sandbox y producción.
- [ ] AC-02 — La falta de allowlist bloquea la subida sin activar automatización web alternativa.
- [ ] AC-03 — El backend, no una skill ni una conversación, conserva el estado de artículos y envíos.

### Visión y generación

- [ ] AC-04 — Cada atributo generado incluye fuente y, cuando procede, confianza/evidencia.
- [ ] AC-05 — El modelo puede abstenerse y los campos pendientes son visibles.
- [ ] AC-06 — Título, descripción y atributos cumplen un schema versionado.
- [ ] AC-07 — Ningún ID de Vinted se acepta directamente de una invención del modelo.

### Revisión y validación

- [ ] AC-08 — Los campos sensibles requieren confirmación humana.
- [ ] AC-09 — Una modificación posterior invalida la aprobación correspondiente.
- [ ] AC-10 — Una ficha inválida no realiza ninguna escritura externa.
- [ ] AC-11 — Los errores muestran campo, motivo y acción correctiva.

### Integración Vinted

- [ ] AC-12 — Una revisión aprobada crea un draft con `is_draft: true` en sandbox.
- [ ] AC-13 — Un `202` permanece pendiente hasta reconciliar el resultado.
- [ ] AC-14 — Un resultado incierto no provoca una creación duplicada.
- [ ] AC-15 — `429`, `503` y suspensión siguen su tratamiento documentado.
- [ ] AC-16 — Fotos, título, descripción y atributos respetan los límites vigentes de la API.

### Webhooks e inventario

- [ ] AC-17 — Los webhooks con firma inválida no modifican estado.
- [ ] AC-18 — Eventos duplicados o fuera de orden no duplican efectos.
- [ ] AC-19 — Una venta actualiza el stock y bloquea nuevas ofertas del mismo SKU.
- [ ] AC-20 — La reconciliación detecta y reporta diferencias local/remoto.

### Control humano

- [ ] AC-21 — La primera entrega nunca publica automáticamente.
- [ ] AC-22 — Cada acción externa puede trazarse a una revisión, actor y recibo.
- [ ] AC-23 — El operador puede cancelar un lote sin iniciar productos nuevos.

## 10. Trazabilidad

- **Plan:** [plan técnico](plan.md).
- **Iniciativa relacionada:** [`NN-VINTED-001`](../vinted-batch-excel/user-story.md), preparación local por lotes desde Excel.
- **Dirección original:** [`plan.md`](../../../plan.md).
- **API oficial:** [Vinted Pro Integrations](https://pro-docs.svc.vinted.com/).
- **TODO ODD:** se creará al autorizar implementación; esta story sólo especifica el resultado.
- **Duplicates:** ninguno identificado.
- **Supersedes:** ninguna implementación existente; establece la dirección API-first para la subida autorizada.
