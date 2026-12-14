# Plan de implementación — preparación por lotes de fichas de Vinted desde Excel

| Campo | Valor |
|---|---|
| ID de iniciativa | `NN-VINTED-001` |
| Estado de iniciativa | `planned` |
| Prioridad | `P1` |
| Módulos | `extension/`, `skills/`, `docs/` |
| Responsable | Owner de `vinted-auto` / coordinación Pi |
| Participantes | Proveedor LLM configurable, extensión Firefox y skill canónica |
| User story/spec | [user story](user-story.md) |
| Última revisión | 2026-12-14 |

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Objetivos y no objetivos](#2-objetivos-y-no-objetivos)
3. [Contexto y evidencia](#3-contexto-y-evidencia)
4. [Alcance por módulo](#4-alcance-por-módulo)
5. [Diseño](#5-diseño)
6. [Unidades de trabajo](#6-unidades-de-trabajo)
7. [Fases de implementación](#7-fases-de-implementación)
8. [Seguimiento y evidencia](#8-seguimiento-y-evidencia)
9. [Estrategia de pruebas](#9-estrategia-de-pruebas)
10. [Riesgos y mitigaciones](#10-riesgos-y-mitigaciones)
11. [Rollout, rollback y cancelación](#11-rollout-rollback-y-cancelación)
12. [Documentación y trazabilidad](#12-documentación-y-trazabilidad)
13. [Checklist de cierre](#13-checklist-de-cierre)

## 1. Resumen ejecutivo

`NN-VINTED-001` amplía el MVP local de `vinted-auto` con un flujo por lotes basado en Excel. El usuario introducirá una ruta de imagen y, opcionalmente, una breve descripción; la aplicación validará la fila, generará propuestas de título, descripción y atributos mediante un adaptador LLM, exportará un archivo editable y reimportará los cambios confirmados.

Una skill local preparará los datos de cada fila y la extensión completará los campos inequívocos del formulario abierto en Vinted. El sistema se detendrá antes de publicar. El supuesto de que Vinted permita guardar realmente un borrador mediante la interacción automatizada no está acreditado: hasta verificarlo, el único resultado autorizado será `prepared-for-review`.

## 2. Objetivos y no objetivos

### Objetivos verificables

| ID | Objetivo | Evidencia |
|---|---|---|
| OBJ-01 | Importar una plantilla con ruta de imagen y descripción opcional. | Fixtures y test de contrato. |
| OBJ-02 | Generar un archivo enriquecido editable y reimportable. | Test de round-trip y fixture. |
| OBJ-03 | Mantener sugerencias, ediciones y confirmaciones separadas. | Test de procedencia. |
| OBJ-04 | Procesar un lote con estados, idempotencia, pausa, cancelación y recibos. | Tests de máquina de estados. |
| OBJ-05 | Preparar campos inequívocos en Vinted sin publicar ni enviar. | Fixture offline y prueba manual limitada. |
| OBJ-06 | Ejecutar el flujo mediante una skill Pi con permisos mínimos y dry-run. | Validación offline de la skill. |

### No objetivos

- Publicar artículos, enviar mensajes o aceptar ofertas.
- Automatizar login, CAPTCHA o controles antibot.
- Prometer que el formulario preparado se guardó como borrador real.
- Crear un scraper general de Vinted.
- Fijar proveedor LLM antes de resolver privacidad, retención, cuota y coste.
- Sustituir `draft-contract.js`, IndexedDB o el pipeline fotográfico sin evidencia.

### Decisiones y alternativas

| ID | Decisión | Alternativas | Motivo actual | Reevaluación |
|---|---|---|---|---|
| DEC-01 | La aplicación/skill es autoridad del lote; la extensión es adaptador de UI. | Toda la lógica en content script. | Reduce permisos y facilita pruebas. | Si Firefox impide el puente local. |
| DEC-02 | Extender el contrato de borrador existente con un adaptador de lote. | Segundo modelo incompatible. | Evita duplicación y migraciones innecesarias. | Si el esquema requiere una versión mayor. |
| DEC-03 | Separar generado, editado y confirmado. | Tratar output LLM como definitivo. | Necesario para auditoría y revisión humana. | Sólo con cambio explícito del gate humano. |
| DEC-04 | Usar `prepared-for-review` hasta verificar persistencia en Vinted. | Llamarlo `saved-draft`. | No existe evidencia suficiente. | Tras prueba manual reproducible. |
| DEC-05 | Implementar XLSX primero y dejar CSV como extensión posterior. | Implementar ambos inmediatamente. | El usuario editará directamente en Excel; el modelo lógico seguirá separado del formato. | Cuando exista un caso de uso concreto para CSV. |
| DEC-06 | Proveedor LLM externo configurable, con autorización explícita por ejecución. | Fijar un proveedor o usar sólo LLM local. | Permite visión desde el primer flujo sin acoplar la arquitectura ni enviar imágenes por defecto. | Si la privacidad, retención, cuota o coste no resultan aceptables. |
| DEC-07 | Confirmación única tras dry-run del lote completo; ejecución secuencial y cancelable. | Confirmación por fila o lotes pequeños. | El usuario prioriza automatizar todos los borradores del Excel manteniendo publicación manual. | Si la prueba real muestra errores, límites o comportamiento ambiguo. |

## 3. Contexto y evidencia

- **Estado actual verificado:** el MVP ya tiene contrato de borrador, IndexedDB, procesamiento fotográfico, generación determinista, fixture local, detección y completado conservador en [MVP](../../odd/tasks/vinted-extension-mvp.md). La suite y el lint fueron verificados en commits anteriores; el estado no acredita todavía Excel, LLM, lotes ni guardado real en Vinted.
- **Fuente de requisitos:** [user story](user-story.md) y decisión del usuario registrada en el historial ODD.
- **Plan relacionado:** [MVP de extensión](../../odd/tasks/vinted-extension-mvp.md).
- **Gaps:** [gaps de la iniciativa](../../gaps/vinted-batch-excel.md).
- **Decisiones confirmadas por el usuario (2026-12-14):** XLSX primero y CSV después; proveedor externo configurable; dry-run y confirmación única para el lote completo.
- **Supuestos por validar:**

| ID | Supuesto | Verificación | Qué bloquea | Si es falso |
|---|---|---|---|---|
| SUP-01 | Vinted permite completar de forma estable los campos observados tras seleccionar categoría. | Fixture + prueba manual autorizada. | Fase 5. | Mantener detección/revisión y actualizar adaptador. |
| SUP-02 | Puede distinguirse formulario preparado de borrador persistido. | Prueba manual de recarga/salida en Vinted. | Transición `saved-draft`. | No usar ese estado; conservar `prepared-for-review`. |
| SUP-03 | Existe un mecanismo de acceso explícito a las imágenes desde la aplicación local. | Spike de filesystem/importación. | Fases 1-2. | Usar selector/importación manual. |
| SUP-04 | El proveedor LLM elegido soporta visión, salida estructurada y política aceptable. | Comparativa y prueba con fixture. | Fase 2. | Usar fallback determinista o proveedor alternativo. |

### Análisis previo y confirmación

La propuesta crítica fue presentada al usuario: Excel como fuente maestra, aplicación local + extensión + skill, generación LLM editable, cola reanudable, publicación siempre manual y verificación separada del guardado real. El usuario confirmó: «el plan de parece bien, puedes empezar a ejecutar» (2026-12-14). La planificación fue delegada al planificador de solo lectura y revisada antes de crear estos artefactos.

### Contexto de cumplimiento

| Superficie | Fuente | Estado y control |
|---|---|---|
| Términos, rate limits y automatización de Vinted | Fuente oficial vigente por consultar antes de Fase 5 | No se inventan cláusulas; el lote real queda bloqueado hasta la comprobación. |
| Privacidad de imágenes y proveedor LLM | Política del proveedor por decidir y citar literalmente | No se envían imágenes hasta aprobar proveedor, retención y transferencia. |
| Secretos y credenciales | Política del proyecto y Firefox | No leer cookies, contraseñas o tokens; permisos deny-by-default. |
| Riesgo financiero | N/A — el sistema no maneja fondos ni operaciones financieras. | No aplica. |

## 4. Alcance por módulo

| Módulo/ruta | Responsabilidad | Cambio previsto | Fuera de alcance local |
|---|---|---|---|
| `extension/lib/` | Contratos y persistencia | Adaptador de lote versionado | Segunda base sin justificación |
| `extension/features/listing/` | Fallback determinista y validación | Integrar procedencia y sugerencias | Sustituir fallback sin pruebas |
| `extension/content/` | UI Vinted | Consumir fila aprobada y completar campos seguros | Publicar, enviar, CAPTCHA |
| `extension/workbench/` | Revisión local | Importar/revisar/exportar lote | Authority externa de datos |
| `skills/vinted-batch-preparer/` | Skill Pi | Dry-run, cola, límites y recibos | Wrappers de otros runtimes |
| `docs/` | Contratos y evidencia | Schemas, user story, plan y gaps | Documentar capacidades no implementadas |

## 5. Diseño

### Flujo y fronteras

```text
Excel/XLSX o CSV
  → importador local
  → validador de filas + raíz de imágenes autorizada
  → cola persistente
  → adaptador LLM o fallback determinista
  → archivo enriquecido editable
  → reimportación y confirmación humana
  → skill en dry-run / ejecución limitada
  → extensión Firefox
  → formulario Vinted
  → prepared-for-review
```

### Contratos

#### Archivo lógico `vinted-batch-input.v1`

| Campo | Obligatorio | Regla |
|---|---:|---|
| `row_id` | Sí | Único y estable. |
| `image_path` | Sí | Debe estar bajo una raíz autorizada. |
| `short_description` | No | Entrada del usuario, se conserva. |
| `user_override_title` | No | Gana a una sugerencia generada. |
| `user_override_description` | No | Gana a una sugerencia generada. |
| `status` | No | Controlado por el sistema; no confiar en valores arbitrarios del archivo. |
| `notes` | No | No se envía al LLM salvo decisión explícita. |

La representación enriquecida añadirá `batch_id`, `schema_version`, `image_hash`, `generated_*`, `user_edited_*`, `confirmed_*`, `generation_status`, `vinted_preparation_status`, `error_code`, `error_message`, proveedor/modelo, `prompt_version` y timestamps.

#### Contrato LLM

Entrada: imagen autorizada o representación permitida, descripción breve, campos confirmados y esquema de salida. Salida JSON validada: `title`, `description`, `attributes`, `missing_fields`, `warnings` y `model_metadata`. Los campos desconocidos se rechazan; la confianza no equivale a confirmación; se exige abstención ante información insuficiente.

#### Cola

Estados: `pending`, `validating`, `ready-for-generation`, `generating`, `generated`, `awaiting-user-edit`, `approved-for-vinted`, `preparing-vinted`, `prepared-for-review`, `saved-draft-unverified`, `completed`, `failed`, `cancelled`, `blocked-human`.

Clave de idempotencia: `batch_id + row_id + contract_version`. La cola no repite una preparación externa sin comprobar el estado previo.

#### Skill

La skill canónica se creará únicamente en `skills/vinted-batch-preparer/SKILL.md`, cargada directamente por Pi y con enlace al plan según la plantilla de trazabilidad. Tendrá dry-run obligatorio, acceso sólo a una raíz de imágenes autorizada y salida configurada, sin cookies, credenciales ni acciones de publicación.

### Datos y estado

- **Autoridad primaria:** cola local y contrato versionado de la aplicación.
- **Persistencia:** IndexedDB para borradores/cola; Excel enriquecido como artefacto editable y exportable.
- **Datos sensibles:** rutas, imágenes y texto generado; logs redactados y sin secretos.
- **Idempotencia:** clave de lote/fila/contrato.
- **Datos generados:** directorio local configurado; no se suben al repositorio.

### Observabilidad y coste

Cada ejecución registra `run_id`, `batch_id`, `row_id`, transición, timestamps, proveedor/modelo, versión de prompt y error estructurado. No registra prompts completos, imágenes, cookies ni tokens. La concurrencia y el número de llamadas LLM serán límites configurables; el proveedor sólo se fija después del gate de cuota, privacidad y coste.

## 6. Unidades de trabajo

| Unidad | Owner | Salida | Dependencia | Handoff |
|---|---|---|---|---|
| WU-01 | Coordinador | auditoría y gaps | MVP existente | matriz de reutilización aprobada |
| WU-02 | Coordinador + usuario | decisión XLSX/CSV y LLM | WU-01 | decisiones registradas |
| WU-03 | Implementación local | schemas y fixtures | WU-02 | tests de contrato verdes |
| WU-04 | Implementación local | adaptador LLM + fallback | WU-03, decisión proveedor | salida estructurada validada |
| WU-05 | Implementación local | acceso controlado a imágenes | WU-02 | prueba de raíz autorizada |
| WU-06 | Implementación local | cola, idempotencia y recibos | WU-03 | tests de pausa/cancelación |
| WU-07 | Skill Pi | skill canónica y validator | WU-03, WU-06 | validación offline |
| WU-08 | Extensión | consumo de fila aprobada | WU-06 | fixture de campos seguro |
| WU-09 | Usuario + coordinador | gate Vinted | WU-08, compliance | evidencia manual reproducible |

## 7. Fases de implementación

### Precondiciones

- Plan aprobado (este documento).
- Decidir formato inicial, proveedor/modo LLM y política de acceso a imágenes antes de la implementación correspondiente.
- Mantener la publicación y el envío fuera del alcance.

### Fase 1 — Contratos e importación

**Resultado:** un archivo mínimo se valida y se convierte en filas internas sin perder `row_id` ni rutas autorizadas.

- Crear schema versionado y plantilla.
- Implementar importación/exportación elegida.
- Validar rutas, duplicados, tipos y errores aislados.
- Añadir round-trip editable.

**Reversibilidad:** eliminar el importador sin tocar el contrato de borrador ni la extensión.

### Fase 2 — Generación asistida

**Resultado:** un lote válido produce sugerencias editables con procedencia, warnings y fallback.

- Comparar/seleccionar proveedor o modo local.
- Implementar adaptador estructurado y abstención.
- Preservar reglas existentes como fallback.
- Exportar/reimportar campos generados y editados.

**Reversibilidad:** desactivar LLM y usar fallback determinista; conservar filas y recibos.

### Fase 3 — Cola y skill

**Resultado:** el lote es reanudable, cancelable, idempotente y ejecutable en dry-run.

- Máquina de estados y recibos.
- Límites de ritmo/concurrencia/coste.
- Skill canónica Pi y validación offline.
- Cancelación y recuperación ante extensión cerrada.

**Reversibilidad:** detener la cola y conservar `pending`/`cancelled`; no revertir acciones externas automáticamente.

### Fase 4 — Preparación asistida en Vinted

**Resultado:** una fila aprobada completa campos inequívocos y queda `prepared-for-review` sin publicar.

- Adaptar la extensión al contrato de fila.
- Mantener categoría ambigua y fotos bajo revisión manual hasta contar con evidencia segura.
- Procesar una fila por vez inicialmente.
- Registrar campos completados/omitidos.

**Reversibilidad:** volver al modo detección read-only y desactivar la skill.

### Fase 5 — Gate y lote limitado

**Resultado:** evidencia manual sobre persistencia real, límites y comportamiento de un lote pequeño.

- Consultar y registrar fuentes oficiales de cumplimiento.
- Ejecutar una fila de prueba autorizada.
- Comprobar si recargar/salir conserva un borrador real.
- Sólo si la evidencia lo permite, probar un lote pequeño con pausa y cancelación.

**Reversibilidad:** no se asume rollback externo; detener antes de publicar y conservar recibos.

## 8. Seguimiento y evidencia

### Seguimiento de implementación

| Campo | Valor |
|---|---|
| Rama de desarrollo | `feat/vinted-batch-excel` — por crear |
| Integración | `pendiente` |

| Unidad/fase | Estado | Commit/evidencia | Última actualización |
|---|---|---|---|
| WU-01 | `hecha` | auditoría del MVP en borrador de planificador | 2026-12-14 |
| WU-02 | `bloqueada` | decisión XLSX/CSV, LLM y filesystem pendiente | 2026-12-14 |
| WU-03 | `hecha` | `extension/features/batch/xlsx-batch.js`, `test/xlsx-batch.test.mjs`; 43 tests globales aprobados | 2026-12-14 |
| WU-04 | `hecha` | `extension/features/llm/llm-listing-generator.js`, `test/llm-listing-generator.test.mjs`; 48 tests globales aprobados | 2026-12-14 |
| WU-05 | `hecha` | `extension/features/batch/batch-queue.js`, `test/batch-queue.test.mjs`; cola secuencial, dry-run, cancelación e idempotencia básica verificados | 2026-12-14 |
| WU-06 | `hecha` | `skills/vinted-batch-preparer/SKILL.md`, `test/batch-skill.test.mjs`; skill con dry-run, confirmación y límites verificada | 2026-12-14 |
| WU-07 | `hecha` | `extension/features/batch/batch-runner.js`, `test/batch-runner.test.mjs`; XLSX→fallback/generación→dry-run y error de imagen verificados | 2026-12-14 |
| WU-08 | `en curso` | La mesa local ya permite importar XLSX y crear borradores locales; falta consumir una fila desde la extensión en Vinted | 2026-12-14 |
| WU-09 | `pendiente` | por crear | 2026-12-14 |

### Checklist inicial

- [x] T-01 — Decidir formato XLSX primero, proveedor externo configurable y confirmación de lote completo tras dry-run.
- [ ] T-02 — Definir proveedor concreto, privacidad y contrato LLM.
- [ ] T-03 — Implementar importación/exportación XLSX.
- [ ] T-04 — Implementar generación estructurada y fallback.
- [ ] T-05 — Implementar cola y recibos.
- [ ] T-06 — Crear y validar skill Pi.
- [ ] T-07 — Integrar consumo de fila en extensión.
- [ ] T-08 — Ejecutar gate manual Vinted.

### Registro de evidencia

| Fecha | Procedimiento | Alcance | Resultado | Limitaciones |
|---|---|---|---|---|
| 2026-12-14 | Lectura del MVP y planificación delegada | Reutilización y alcance | `documented` | No se ejecutó código nuevo de esta iniciativa. |
| 2026-12-14 | `node --test test/xlsx-batch.test.mjs` | Contrato XLSX, validación y round-trip | aprobado: 4/4 | Se usa `read-excel-file` sin vulnerabilidades de producción; el escritor XLSX es interno y sin dependencia de ZIP externa. |
| 2026-12-14 | `npm test && npm audit --omit=dev && git diff --check` | Suite completa y seguridad de dependencias | aprobado: 43 tests, 0 vulnerabilidades, diff limpio | No valida todavía un proveedor LLM ni Vinted real. |
| 2026-12-14 | `node --test test/llm-listing-generator.test.mjs` y `npm test` | Adaptador LLM, validación estructurada, fallback y overrides | aprobado: 5 tests enfocados y 48 tests globales | No se llamó a ningún proveedor externo; la interfaz configurable queda sin credenciales. |
| 2026-12-14 | `npm test && npm audit --omit=dev && git diff --check` | Cola, skill, runner y regresiones | aprobado: 55 tests, 0 vulnerabilidades, diff limpio | La cola aún no está conectada a un proveedor LLM ni a la extensión real por lote. |
| 2026-12-14 | Prueba Playwright local: importar `/tmp/vinted-batch-input.xlsx` en `workbench/index.html` | Importación XLSX en la mesa Firefox y creación de borrador local | aprobado: 1 fila importada; título y descripción visibles | No accede a Vinted; la extensión real por lote sigue pendiente. |
| 2026-12-14 | `npm test && npm audit --omit=dev && npx --yes web-ext lint --source-dir extension --warnings-as-errors && git diff --check` | Bundle browser del lector XLSX y paquete Firefox | aprobado: 55 tests, 0 vulnerabilidades, 0 warnings, diff limpio | No valida proveedor LLM externo ni persistencia real de borradores Vinted. |

### Bloqueos y riesgos residuales

| ID | Bloqueo | Impacto | Owner | Siguiente paso | Estado |
|---|---|---|---|---|---|
| BR-01 | Contrato XLSX implementado; faltan decisiones de proveedor LLM y acceso de imágenes para usarlo en lote | Bloquea WU-04 | Coordinador | Definir adaptador LLM y política de filesystem | `aceptado` |
| BR-02 | Proveedor concreto, retención y transferencia de imágenes siguen sin seleccionar | Bloquea la activación del adaptador real | Usuario + coordinador | Implementar interfaz/mock y comparar proveedores antes de activar | `aceptado` |
| BR-05 | La skill ya tiene runner local XLSX→dry-run y la mesa importa XLSX, pero aún no está conectada a la extensión real en lote | Bloquea la preparación Vinted por lote | Coordinador | Integrar WU-08 con la cola y probar una fila real sin publicar | `abierto` |
| BR-03 | Persistencia real de borradores Vinted no acreditada | Bloquea `saved-draft` | Usuario + coordinador | Prueba manual en Fase 5 | `abierto` |
| BR-04 | TOS/rate limits no documentados | Bloquea lote real | Coordinador | Verificar fuentes oficiales | `abierto` |

## 9. Estrategia de pruebas

| Nivel | Casos | Evidencia esperada |
|---|---|---|
| Unitario | normalización, schema, estados, procedencia | tests deterministas |
| Contrato | archivo válido, columnas desconocidas, tipos, duplicados | fixtures positivos/negativos |
| LLM | JSON incompleto, inventado, timeout, abstención | adapter mock y rechazo explícito |
| Integración local | importar → generar → editar → reimportar → draft | test round-trip |
| Cola | retry, pausa, cancelación, doble ejecución | recibos y estados |
| Seguridad | raíz, symlink, archivo ilegible, secreto en log | tests de rechazo |
| Extensión | campo inequívoco, selector ausente, formulario cambiado | fixture local |
| Manual/E2E | una fila real sin publicar | procedimiento y captura/log |
| Compliance | términos/límites/permisos | cita literal, URL y fecha |

## 10. Riesgos y mitigaciones

| Riesgo | Mitigación | Contingencia |
|---|---|---|
| LLM inventa atributos | JSON estructurado, abstención, revisión | fallback determinista y pendiente |
| Proveedor retiene imágenes | proveedor configurable y gate de privacidad | modo local/fallback |
| Excel rompe tipos/fórmulas | schema y round-trip | exportar archivo nuevo |
| Campo equivocado | matching conservador y fail-closed | detener fila |
| Vinted no guarda drafts | estado `prepared-for-review` | revisión manual |
| Cambia el DOM | fixtures y detector de incompatibilidad | read-only |
| Duplicados/coste | claves, límites y recibos | cancelar lote |
| Ruta expone datos | raíz explícita y logs redactados | rechazar fila |

## 11. Rollout, rollback y cancelación

- **Activación:** local y dry-run primero.
- **Rollout:** una fila, lote pequeño y luego lote limitado sólo con evidencia.
- **Rollback:** desactivar skill y volver a detección/revisión; no asumir deshacer externo.
- **Cancelación:** no iniciar nuevas filas, detener en punto seguro y marcar el resto `cancelled`.
- **Abortar:** selector ambiguo, respuesta no validable, sesión incierta, pérdida de trazabilidad o indicios de publicación.

## 12. Documentación y trazabilidad

- [x] [User story](user-story.md) creada.
- [x] Plan creado y registrado en esta iniciativa.
- [x] [Gaps](../../gaps/vinted-batch-excel.md) creados.
- [ ] `odd/tasks/vinted-batch-excel.md` y espejo creados.
- [ ] `docs/implementations/INDEX.md` local actualizado.
- [ ] `CHANGELOG.md` actualizado cuando exista comportamiento visible, o `N/A` durante esta fase documental.
- [ ] Skill canónica creada sólo al implementar WU-07.
- [ ] Schemas y fixtures creados durante WU-03.

## 13. Checklist de cierre

- [ ] Alcance implementado y criterios trazados a evidencia.
- [ ] Supuestos verificados o reclasificados.
- [ ] Compliance con citas literales y fecha.
- [ ] Tests y limitaciones registrados.
- [ ] Publicación y envío siguen fuera de alcance.
- [ ] Estado final registrado como `done`, `blocked`, `superseded` o `rejected`.
