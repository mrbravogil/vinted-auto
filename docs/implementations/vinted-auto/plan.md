# Plan de implementación — Vinted Auto con API oficial, visión y revisión humana

| Campo | Valor |
|---|---|
| ID de iniciativa | `NN-VINTED-002` |
| Estado de iniciativa | `planned` |
| Prioridad | `P1` |
| Módulos | `backend/` (propuesto), `extension/`, `skills/`, `docs/` |
| Responsable | Owner de `vinted-auto` / coordinación Pi |
| Participantes | Vendedor Pro, proveedor multimodal, Vinted Pro Integrations y operadores Pi |
| User story/spec | [user story](user-story.md) |
| Última revisión | 2026-12-20 |

## Decisión ejecutiva

Construir `vinted-auto` como una aplicación con estado y contratos propios. La API oficial de Vinted Pro será el único canal autorizado para crear y sincronizar artículos; visión, generación de texto y revisión humana vivirán antes de ese adaptador. Skills y MCP serán capas opcionales de operación, nunca la autoridad de datos ni el motor del flujo.

La iniciativa queda condicionada por un gate externo: **Vinted Pro Integrations sólo está disponible para negocios Pro incluidos en su allowlist**. Hasta acreditar ese acceso, el sistema podrá preparar y revisar fichas, pero no prometerá subida automática ni usará automatización del navegador como sustituto.

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Objetivos y no objetivos](#2-objetivos-y-no-objetivos)
3. [Contexto, evidencia y gates](#3-contexto-evidencia-y-gates)
4. [Decisiones de arquitectura](#4-decisiones-de-arquitectura)
5. [Alcance por módulo](#5-alcance-por-módulo)
6. [Diseño técnico](#6-diseño-técnico)
7. [Contratos y estados](#7-contratos-y-estados)
8. [Unidades de trabajo](#8-unidades-de-trabajo)
9. [Fases de implementación](#9-fases-de-implementación)
10. [Estrategia de pruebas](#10-estrategia-de-pruebas)
11. [Seguridad, privacidad y cumplimiento](#11-seguridad-privacidad-y-cumplimiento)
12. [Riesgos y mitigaciones](#12-riesgos-y-mitigaciones)
13. [Rollout, rollback y cancelación](#13-rollout-rollback-y-cancelación)
14. [Seguimiento y evidencia](#14-seguimiento-y-evidencia)
15. [Trazabilidad y checklist de cierre](#15-trazabilidad-y-checklist-de-cierre)

## 1. Resumen ejecutivo

`NN-VINTED-002` define la evolución de `vinted-auto` hacia un sistema API-first para vendedores profesionales. El operador incorporará fotografías y datos mínimos; un modelo multimodal propondrá atributos con evidencia y confianza; un generador estructurado redactará título y descripción; un mapeador resolverá esos valores contra las ontologías oficiales de Vinted; y una revisión humana confirmará los campos sensibles antes de crear un borrador mediante Vinted Pro Integrations.

El backend mantendrá fotografías, fichas, versiones, estados, errores, referencias e idempotencia. Los webhooks actualizarán creación, fallo, venta e inventario. La primera entrega de producción será **draft-first**: no publicará automáticamente y no convertirá inferencias en hechos confirmados.

Si la API no es concedida, el producto conservará valor como preparador de fichas y exportador revisable. No se implementarán bots, scraping, endpoints privados ni automatización de login como ruta alternativa.

## 2. Objetivos y no objetivos

### Objetivos verificables

| ID | Objetivo | Evidencia esperada |
|---|---|---|
| OBJ-01 | Ingerir fotografías y datos mínimos con una referencia interna estable. | Test de contrato y fixture de artículo. |
| OBJ-02 | Extraer atributos visuales con valor, confianza, evidencia y abstención. | Suite del adaptador multimodal con respuestas simuladas. |
| OBJ-03 | Generar título y descripción sin inventar atributos no observados o confirmados. | Validación JSON y tests de procedencia. |
| OBJ-04 | Mapear categorías, tallas, colores, condición y paquete a IDs oficiales. | Fixtures de ontología y tests de compatibilidad. |
| OBJ-05 | Exigir revisión humana para campos sensibles antes de cualquier envío. | Tests de gates y auditoría de decisiones. |
| OBJ-06 | Crear borradores por la API oficial con idempotencia y estado asíncrono. | Sandbox, webhook firmado y reconciliación. |
| OBJ-07 | Mantener inventario y ventas sincronizados mediante webhooks. | Tests de eventos duplicados, tardíos y fuera de orden. |
| OBJ-08 | Ofrecer operaciones seguras por CLI/API y, después, mediante skills o MCP. | Contratos estables y pruebas de permisos. |

### No objetivos de la primera entrega

- Publicar automáticamente artículos en producción.
- Automatizar login, CAPTCHA, controles antibot o navegación de Vinted.
- Usar scraping o endpoints privados para sustituir la API oficial.
- Inferir autenticidad, talla, material, estado o defectos sin evidencia suficiente.
- Fijar un proveedor multimodal antes de revisar privacidad, retención, coste y salida estructurada.
- Crear un MCP como motor principal del producto.
- Migrar automáticamente todo el flujo existente de `NN-VINTED-001` sin una decisión explícita de compatibilidad.

## 3. Contexto, evidencia y gates

### Evidencia oficial

- [Vinted Pro Integrations](https://pro-docs.svc.vinted.com/) documenta gestión de artículos, webhooks, pedidos, sandbox, firma HMAC y creación asíncrona.
- El acceso está limitado a negocios Vinted Pro incluidos en una allowlist.
- `POST /api/v1/items` acepta hasta 100 artículos por petición y permite `is_draft`.
- Las fotografías deben estar disponibles mediante URL pública y cada archivo debe respetar el límite documentado.
- Categoría, talla, color, condición y paquete se envían mediante IDs obtenidos de las ontologías oficiales.
- La asignación inicial documentada es de 500 slots activos por usuario de API.
- Las [condiciones de Vinted Pro](https://www.vinted.es/pro-terms-and-conditions) restringen herramientas externas no autorizadas; la integración oficial evita basar el producto en automatización frágil del sitio.

### Gates obligatorios

| Gate | Condición de entrada | Evidencia | Si no se cumple |
|---|---|---|---|
| G0 — Acceso | Cuenta Pro incluida en la allowlist y acceso al portal. | Acceso al portal y token de sandbox generado por el owner. | Mantener modo preparación/exportación; no construir bot web. |
| G1 — Contrato API | OpenAPI, autenticación HMAC y ontologías probadas en sandbox. | Llamada firmada y descarga versionada de ontologías. | Detener integración externa y corregir el adaptador. |
| G2 — Privacidad IA | Proveedor, región, retención, coste y uso de datos aprobados. | Decisión documentada y prueba con fixture no sensible. | Usar fallback determinista o procesamiento local. |
| G3 — Calidad de borrador | Una ficha revisada se crea y reconcilia correctamente como draft. | Webhook/estado, lectura posterior y comparación de campos. | No ampliar a lotes. |
| G4 — Piloto | Lote pequeño sin duplicados, pérdidas ni campos inventados. | Informe de piloto y reconciliación completa. | Volver a una fila por ejecución. |

### Supuestos por validar

| ID | Supuesto | Verificación | Impacto si es falso |
|---|---|---|---|
| SUP-01 | La cuenta del usuario puede ser allowlisted. | Contacto con Vinted/Account Management. | El producto queda en preparación asistida. |
| SUP-02 | Las ontologías cubren las categorías objetivo. | Caché real de sandbox y muestras. | Limitar catálogo o pedir confirmación manual. |
| SUP-03 | Un almacenamiento controlado puede ofrecer URLs de foto aceptadas por Vinted. | Subida temporal firmada y creación de draft. | Adaptar hosting, formato o expiración. |
| SUP-04 | Un modelo multimodal produce JSON suficientemente estable. | Benchmark con conjunto etiquetado. | Más revisión humana o proveedor alternativo. |
| SUP-05 | Los webhooks cubren los cambios necesarios para sincronizar stock. | Matriz de eventos de sandbox. | Añadir polling limitado y reconciliación periódica. |

## 4. Decisiones de arquitectura

| ID | Decisión | Alternativas | Motivo | Reevaluación |
|---|---|---|---|---|
| DEC-01 | Backend con base de datos como autoridad. | Skills, Excel o conversaciones como autoridad. | Necesita estados, auditoría, idempotencia y recuperación. | Sólo si el alcance vuelve a ser estrictamente local y monousuario. |
| DEC-02 | API oficial como único adaptador de subida. | Bot de navegador o endpoints privados. | Cumplimiento, estabilidad y soporte de webhooks. | No se reevalúa sin autorización escrita de Vinted. |
| DEC-03 | Draft-first con confirmación humana. | Publicación directa. | Reduce errores de visión, catálogo y descripción. | Tras métricas de calidad y decisión explícita. |
| DEC-04 | Salida de IA estructurada y con procedencia. | Texto libre tratado como verdad. | Hace validables los datos y permite abstención. | No se elimina; puede endurecerse. |
| DEC-05 | IDs de Vinted resueltos por reglas sobre ontologías cacheadas. | Pedir al LLM que invente IDs. | Los IDs son contratos externos, no lenguaje natural. | Si Vinted ofrece endpoint de resolución dedicado. |
| DEC-06 | Webhooks firmados y reconciliación periódica. | Polling continuo. | Menor carga y mejor sincronización. | Añadir polling sólo como fallback acotado. |
| DEC-07 | CLI/API interna antes de MCP. | MCP como primer runtime. | Permite pruebas, automatización y uso sin agente. | Añadir MCP cuando los comandos sean estables. |
| DEC-08 | Skills delgadas sobre operaciones del backend. | Duplicar lógica en cada skill. | Evita divergencia y mantiene trazabilidad. | No requiere reevaluación. |

## 5. Alcance por módulo

| Módulo/ruta | Responsabilidad | Cambio previsto |
|---|---|---|
| `backend/domain/` | Artículos, propuestas, revisiones, lotes y eventos. | Nuevo modelo de dominio independiente de Vinted. |
| `backend/media/` | Ingesta, normalización, hash y publicación temporal de fotos. | Almacenamiento seguro y URLs compatibles. |
| `backend/ai/` | Visión y generación estructurada. | Adaptadores configurables, schemas y fallback. |
| `backend/vinted/` | Firma HMAC, ontologías, items, webhooks y pedidos. | Cliente generado/adaptado desde OpenAPI. |
| `backend/workflows/` | Máquina de estados, cola, reintentos e idempotencia. | Orquestación durable. |
| `backend/api/` | Operaciones para UI, CLI, skills y MCP. | Contratos internos estables. |
| `extension/` | Compatibilidad con el flujo local existente. | Sólo integración explícita; no será ruta de subida oficial. |
| `skills/` | Recetas de preparación, revisión y reconciliación. | Capas delgadas sobre CLI/API. |
| `docs/` | Contratos, decisiones, runbooks y evidencia. | Plan, story, ADRs y operación. |

Los nombres bajo `backend/` son superficies propuestas; su lenguaje y framework se decidirán en la primera unidad de implementación, reutilizando el runtime Node existente salvo que aparezca una restricción técnica verificable.

## 6. Diseño técnico

### Flujo feliz

```text
Fotos + SKU + datos mínimos
  → ingesta y hash
  → análisis visual estructurado
  → propuesta de título/descripción
  → mapeo contra ontologías Vinted
  → validación de reglas
  → revisión y confirmación humana
  → creación de draft por Vinted Pro API
  → webhook/consulta de estado
  → reconciliación y auditoría
  → eventos de venta actualizan inventario
```

### Fronteras

1. **Datos observados:** texto OCR, logotipos, colores y defectos visibles, siempre con evidencia.
2. **Datos aportados:** SKU, precio, talla medida, composición o autenticidad confirmada por el operador.
3. **Datos derivados:** título, descripción y propuestas de categoría.
4. **Datos confirmados:** únicos valores autorizados para envío cuando la regla los marque como sensibles.
5. **Datos externos:** IDs, estados, referencias y eventos de Vinted.

### Componentes

| Componente | Entrada | Salida | Fallo seguro |
|---|---|---|---|
| Ingestor | Fotos y datos mínimos | `ProductIntake` | Rechaza formato, tamaño o duplicado. |
| Vision extractor | Fotos normalizadas | `ObservedAttributes` | Se abstiene y marca preguntas. |
| Listing composer | Observaciones + datos humanos | `ListingProposal` | No completa campos sin fuente. |
| Ontology mapper | Propuesta + caché Vinted | `MappedListing` | Devuelve candidatos o bloqueo humano. |
| Validator | Ficha mapeada | Errores/warnings | Impide envío ante error. |
| Review service | Ficha y diferencias | `ApprovedListingRevision` | No aprueba implícitamente. |
| Vinted adapter | Revisión aprobada | `ExternalSubmission` | Idempotencia y estado `unknown`, nunca duplicar a ciegas. |
| Webhook receiver | Evento firmado | Evento interno | Rechaza firma o payload inválido. |
| Reconciler | Estado local/remoto | Correcciones seguras | Escala discrepancias destructivas. |

## 7. Contratos y estados

### Entidades mínimas

| Entidad | Campos esenciales |
|---|---|
| `Product` | `product_id`, `sku`, estado, timestamps. |
| `MediaAsset` | hash, tipo, tamaño, origen, URL temporal y expiración. |
| `Observation` | campo, valor, confianza, evidencia, modelo y versión. |
| `ListingRevision` | título, descripción, precio, atributos, procedencia y versión. |
| `ReviewDecision` | campo/revisión, decisión, actor, motivo y timestamp. |
| `OntologySnapshot` | versión/hash, país, moneda y contenido cacheado. |
| `VintedSubmission` | idempotency key, item reference, item ID, marketplace ID, estado y errores. |
| `WebhookEvent` | event ID/hash, tipo, firma validada, recepción y procesamiento. |

### Estado principal

```text
received
  → analyzing
  → awaiting-input | composing
  → mapping
  → validation-failed | awaiting-review
  → approved-for-draft
  → submitting
  → draft-created | submission-failed | submission-unknown
  → ready-for-manual-publish
  → active | sold | withdrawn | archived
```

Reglas:

- Sólo `approved-for-draft` puede llamar a `CreateItems`.
- `submission-unknown` obliga a consultar/reconciliar antes de reintentar.
- Un evento repetido no cambia dos veces el inventario.
- Una nueva revisión invalida aprobaciones anteriores sobre campos modificados.
- La transición a publicación queda fuera del MVP y requerirá una decisión separada.

### Idempotencia

- Referencia externa estable: `item_reference = sku` o un identificador derivado versionado.
- Clave interna: `account_id + product_id + approved_revision_id + operation`.
- Cada intento registra request hash, timestamp, respuesta y estado de reconciliación.
- No se reenvía un lote completo si una parte tuvo resultado incierto.

### Observabilidad

Registrar:

- `run_id`, `product_id`, `revision_id`, `submission_id` y `item_reference`.
- Transiciones y duración por etapa.
- Proveedor/modelo/prompt/schema sin guardar secretos.
- Errores estructurados, `Retry-After` y resultado de reconciliación.
- Métricas de abstención, corrección humana, rechazo API y duplicados evitados.

No registrar imágenes completas, tokens, signing keys ni descripciones privadas en logs operativos.

## 8. Unidades de trabajo

| Unidad | Resultado | Dependencias | Handoff verificable |
|---|---|---|---|
| WU-01 | Gate de acceso y matriz API/ontologías. | Ninguna. | Acceso sandbox o decisión formal de modo preparación. |
| WU-02 | Modelo de dominio, schemas y persistencia. | WU-01 para campos externos. | Migración inicial y tests de contrato. |
| WU-03 | Ingesta y almacenamiento de fotografías. | WU-02. | Fixture procesado y URL temporal válida. |
| WU-04 | Adaptador multimodal y benchmark. | G2, WU-03. | JSON validado, abstención y métricas. |
| WU-05 | Generación, procedencia y revisión humana. | WU-02, WU-04. | Revisión versionada y gate probado. |
| WU-06 | Caché y mapeador de ontologías. | G1, WU-02. | Muestras mapeadas sin IDs inventados. |
| WU-07 | Cliente Vinted, firma e idempotencia. | G1, WU-02, WU-06. | Draft sandbox reconciliado. |
| WU-08 | Webhooks, pedidos e inventario. | WU-07. | Eventos firmados, repetidos y fuera de orden probados. |
| WU-09 | UI/CLI de operación y lote limitado. | WU-03 a WU-08. | Piloto draft-first y runbook. |
| WU-10 | Skills y MCP opcional. | Contratos internos estables. | Herramientas deny-by-default sin lógica duplicada. |

## 9. Fases de implementación

### Fase 0 — Acceso y contrato externo

**Resultado:** se conoce si la API oficial es una ruta ejecutable.

- Confirmar cuenta Vinted Pro y solicitud de allowlist.
- Obtener acceso al portal y sandbox.
- Descargar OpenAPI/Postman y ontologías.
- Probar firma HMAC sin persistir secretos en el repositorio.

**Salida alternativa:** si no hay acceso, declarar modo `preparation-only` y detener WU-07/WU-08.

### Fase 1 — Núcleo local y datos

**Resultado:** un artículo puede recorrer ingesta, propuesta y revisión sin Vinted.

- Definir schemas y migraciones.
- Implementar fotografías y hashing.
- Integrar visión mediante mock y después proveedor aprobado.
- Generar ficha estructurada con procedencia.
- Implementar revisión humana y versionado.

### Fase 2 — Ontologías y sandbox

**Resultado:** una ficha aprobada se convierte en un request válido de Vinted.

- Cachear ontologías por hash/versión.
- Mapear categorías terminales y atributos compatibles.
- Validar límites de título, descripción, fotos y request.
- Crear un draft en sandbox y reconciliar su estado.

### Fase 3 — Webhooks e inventario

**Resultado:** cambios externos actualizan el estado local de forma segura.

- Registrar y validar webhooks.
- Procesar éxito, fallo, venta y cambios relevantes.
- Añadir deduplicación y ordenación lógica.
- Implementar reconciliación periódica acotada.

### Fase 4 — Piloto draft-first

**Resultado:** un lote pequeño crea borradores revisados sin duplicados.

- Dry-run completo.
- Confirmación humana del lote.
- Envío en lotes acotados respetando slots y rate limits.
- Informe de errores, correcciones y coste.

### Fase 5 — Operación asistida

**Resultado:** el flujo estable puede invocarse mediante skill y, si aporta valor, MCP.

- Publicar comandos internos seguros.
- Crear skills para preparar, revisar y reconciliar.
- Exponer MCP sólo para operaciones explícitas y auditadas.
- Mantener publicación automática deshabilitada.

## 10. Estrategia de pruebas

| Nivel | Casos mínimos | Evidencia |
|---|---|---|
| Unitario | schemas, procedencia, estados, firma, mapeo e idempotencia | Tests deterministas. |
| Contrato IA | JSON inválido, abstención, campo inventado, timeout | Adaptador mock y fixtures. |
| Ontologías | categoría no terminal, talla incompatible, hash nuevo | Fixtures versionados. |
| Persistencia | revisión concurrente, nueva versión, recuperación | Tests de transacción. |
| Cliente API | HMAC, 400, 401, 409, 429, 503 y resultado incierto | Servidor simulado. |
| Webhooks | firma inválida, duplicado, evento tardío/fuera de orden | Tests públicos del receptor. |
| Integración sandbox | crear, consultar, actualizar y retirar draft de prueba | Recibos redactados. |
| Seguridad | secreto en log, URL expirada, payload manipulado | Tests de rechazo. |
| E2E | foto → revisión → draft → webhook | Procedimiento reproducible. |
| Regresión | flujo local existente que se decida conservar | Suite actual del repositorio. |

Cada prueba debe verificar efectos observables: estado, salida, error y ausencia de escrituras externas cuando la entrada se rechaza.

## 11. Seguridad, privacidad y cumplimiento

- Tokens y signing keys se almacenan en un secret store o variables seguras, nunca en Git ni logs.
- La firma HMAC se genera sobre los bytes exactos enviados.
- Webhooks se validan antes de parsear efectos de negocio.
- Fotografías se publican mediante URLs acotadas; la expiración debe cubrir el procesamiento de Vinted sin hacerlas públicas indefinidamente.
- El proveedor de IA recibe sólo los datos necesarios y únicamente tras aprobar su política.
- La IA no determina autenticidad ni cumplimiento legal de forma autónoma.
- El operador sigue siendo responsable de precio, descripción exacta, defectos, stock y obligaciones Pro.
- Los errores `SOURCE_SUSPENDED` no se reintentan; se escalan al owner.
- `429` y `503` respetan `Retry-After`; no se implementa evasión de límites.
- La aplicación sólo ofrece artículos en stock y evita dobles ventas mediante eventos y reconciliación.

## 12. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación | Contingencia |
|---|---|---|---|
| No obtener allowlist | Bloquea subida oficial. | Gate G0 antes del adaptador productivo. | Preparación/exportación manual. |
| IA inventa atributos | Ficha engañosa y devoluciones. | Procedencia, abstención y revisión. | Desactivar campo/proveedor. |
| Mapeo erróneo de ontología | Rechazo o categoría incorrecta. | Reglas deterministas y candidatos. | Bloqueo humano. |
| Duplicado por timeout | Dos anuncios para un SKU. | Idempotencia y reconciliación antes de retry. | Retirada manual auditada. |
| URL de foto expira pronto | Fallo asíncrono de creación. | TTL probado y monitorizado. | Renovar URL y nueva revisión. |
| Evento perdido | Stock desincronizado. | Webhooks + reconciliación periódica. | Pausar publicación del SKU. |
| Token filtrado | Suspensión o uso no autorizado. | Secret store, rotación y redacción. | Revocar y contactar Account Management. |
| Coste LLM inesperado | Lote incompleto. | Presupuesto, caché y límites. | Fallback determinista. |
| Scope crece a multicanal | Retrasa MVP. | Adaptador Vinted primero y dominio neutral mínimo. | Nueva iniciativa independiente. |

## 13. Rollout, rollback y cancelación

- **Rollout:** local → sandbox → un draft real autorizado → lote pequeño → operación limitada.
- **Feature flags:** proveedor IA, envío Vinted, webhooks y MCP se activan por separado.
- **Rollback local:** desactivar adaptador o worker conservando fichas y auditoría.
- **Rollback externo:** retirar o corregir sólo artículos identificados; nunca asumir una transacción global.
- **Cancelación:** no iniciar nuevos productos, esperar o reconciliar operaciones en vuelo y marcar el resto como cancelado.
- **Abortar automáticamente:** firma inválida, sesión de secretos incierta, ontología incompatible, resultado de envío desconocido, discrepancia de SKU o indicio de duplicado.

## 14. Seguimiento y evidencia

| Unidad/fase | Estado | Evidencia | Bloqueo actual |
|---|---|---|---|
| WU-01 / Fase 0 | `pending` | Documentación oficial revisada en planificación. | Acceso real a portal/sandbox no acreditado. |
| WU-02 a WU-10 | `pending` | Por implementar. | Dependen de sus gates. |

### Evidencia mínima por entrega

| Entrega | Evidencia requerida |
|---|---|
| Contrato local | Tests y ejemplos JSON. |
| Proveedor IA | Benchmark, política y coste. |
| Ontologías | Hash/versión y fixtures. |
| Sandbox | Request/response redactados y estado final. |
| Piloto | Conteos, errores, duplicados y correcciones humanas. |
| Operación | Runbook, alertas y recuperación. |

## 15. Trazabilidad y checklist de cierre

### Trazabilidad

- **User story:** [Vinted Auto API-first](user-story.md).
- **Iniciativa relacionada:** [`NN-VINTED-001`](../vinted-batch-excel/plan.md), preparación local por lotes desde Excel.
- **Dirección original:** [`plan.md`](../../../plan.md), aplicación local y extensión.
- **Fuente API:** [Vinted Pro Integrations](https://pro-docs.svc.vinted.com/).
- **TODO ODD de implementación:** se creará al autorizar la primera fase de código; este documento no autoriza implementación.

### Checklist de cierre

- [ ] G0–G4 resueltos y documentados.
- [ ] Fichas mantienen procedencia entre observado, aportado, derivado y confirmado.
- [ ] Ningún ID externo procede directamente de una invención del LLM.
- [ ] Un resultado incierto no provoca un reintento duplicado.
- [ ] Webhooks y reconciliación mantienen el inventario consistente.
- [ ] Secrets, fotos y logs cumplen la política aprobada.
- [ ] Draft-first probado; publicación automática sigue fuera de alcance salvo decisión posterior.
- [ ] Tests, runbook, limitaciones y evidencia están actualizados.
- [ ] Estado final registrado como `done`, `blocked`, `superseded` o `rejected`.
