# Plan de implementación — skill de título y descripción desde fotos

| Campo | Valor |
|---|---|
| ID de iniciativa | `NN-VINTED-003` |
| Estado de iniciativa | `planned` |
| Prioridad | `P1` |
| Módulos | `skills/`, `extension/features/photos/`, `extension/features/llm/`, `extension/features/listing/`, `extension/lib/`, `test/`, `docs/` |
| Responsable | Owner de `vinted-auto` / coordinación Pi |
| Participantes | Operador, runtime Pi y proveedor multimodal configurable |
| User story/spec | [user story](user-story.md) |
| Última revisión | 2026-12-20 |

## Decisión ejecutiva

Crear una skill Pi llamada provisionalmente `vinted-photo-copy` que reciba una o varias fotografías autorizadas de un artículo y datos opcionales del usuario, analice únicamente lo visible y genere una **propuesta editable** de título y descripción para Vinted.

La skill será una capa fina sobre módulos reutilizables del proyecto. No contendrá un segundo motor de visión ni lógica de publicación. Su resultado terminará en `prepared-for-review`: nunca confirmará automáticamente marca, talla, material, condición, defectos o autenticidad cuando las imágenes no aporten evidencia suficiente.

## Índice

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Objetivos y no objetivos](#2-objetivos-y-no-objetivos)
3. [Contexto y reutilización](#3-contexto-y-reutilización)
4. [Decisiones](#4-decisiones)
5. [Contrato de la skill](#5-contrato-de-la-skill)
6. [Diseño y flujo](#6-diseño-y-flujo)
7. [Archivos previstos](#7-archivos-previstos)
8. [Unidades de trabajo](#8-unidades-de-trabajo)
9. [Fases de implementación](#9-fases-de-implementación)
10. [Estrategia de pruebas](#10-estrategia-de-pruebas)
11. [Seguridad y privacidad](#11-seguridad-y-privacidad)
12. [Riesgos y mitigaciones](#12-riesgos-y-mitigaciones)
13. [Rollout, rollback y cancelación](#13-rollout-rollback-y-cancelación)
14. [Seguimiento y evidencia](#14-seguimiento-y-evidencia)
15. [Trazabilidad y checklist de cierre](#15-trazabilidad-y-checklist-de-cierre)

## 1. Resumen ejecutivo

`NN-VINTED-003` especifica una operación reutilizable para convertir fotografías locales en copy de producto. El usuario seleccionará una o varias imágenes y, opcionalmente, aportará datos como marca, talla, estado o notas. La skill validará el acceso, reutilizará el pipeline fotográfico, invocará un adaptador multimodal proveedor-neutral, comprobará una salida JSON versionada y devolverá:

- título propuesto;
- descripción propuesta;
- observaciones utilizadas para redactarlos;
- campos faltantes;
- advertencias e incertidumbres;
- proveedor, modelo y versión del contrato;
- estado `prepared-for-review`.

Cuando el proveedor no esté disponible o no exista autorización para enviar imágenes, la skill usará datos aportados y generación determinista como fallback. Nunca publicará ni completará Vinted.

## 2. Objetivos y no objetivos

### Objetivos verificables

| ID | Objetivo | Evidencia esperada |
|---|---|---|
| OBJ-01 | Aceptar una o varias fotos bajo una selección o raíz autorizada. | Tests de rutas, formatos y múltiples imágenes. |
| OBJ-02 | Analizar calidad técnica antes de llamar al modelo. | Tests del pipeline fotográfico y rechazo temprano. |
| OBJ-03 | Obtener observaciones semánticas con evidencia y confianza. | Contrato multimodal y fixtures. |
| OBJ-04 | Generar título y descripción breves, exactos y editables. | Tests de schema, límites y procedencia. |
| OBJ-05 | Abstenerse cuando las imágenes no permiten sostener una afirmación. | Casos de talla, marca, material y defectos ocultos. |
| OBJ-06 | Conservar overrides y datos aportados por el usuario. | Tests de precedencia. |
| OBJ-07 | Crear o actualizar un borrador local sin acción externa. | Tests de `draft-contract` y repositorio. |
| OBJ-08 | Validar la skill offline y documentar su trigger y output. | Test estructural de `SKILL.md`. |

### No objetivos

- Importar o procesar lotes Excel; corresponde a `NN-VINTED-001`.
- Crear artículos mediante la API, mapear ontologías o sincronizar inventario; corresponde a `NN-VINTED-002`.
- Completar formularios, guardar drafts remotos o publicar en Vinted.
- Calcular precio automáticamente.
- Verificar autenticidad de marca.
- Inferir talla, composición, condición o defectos no visibles.
- Elegir automáticamente qué fotografías deben publicarse.
- Introducir secretos o SDK de proveedor dentro de la propia skill.

## 3. Contexto y reutilización

| Superficie existente | Uso en esta iniciativa |
|---|---|
| `extension/features/photos/photo-pipeline.js` | Calidad técnica, normalización, variantes y fingerprints. |
| `extension/features/llm/llm-listing-generator.js` | Base del adaptador estructurado y fallback. |
| `extension/features/listing/listing-generator.js` | Generación determinista y evaluación de campos faltantes. |
| `extension/lib/draft-contract.js` | Contrato versionado del borrador local. |
| `extension/lib/draft-repository.js` | Persistencia local intercambiable. |
| `skills/vinted-batch-preparer/SKILL.md` | Patrón de dry-run, confirmación y permisos mínimos. |
| `test/llm-listing-generator.test.mjs` | Regla de no enviar la ruta local junto a la imagen. |
| `test/batch-skill.test.mjs` | Patrón de validación offline de skills. |

### Capacidades ausentes

- Contrato explícito para varias fotografías y su orden.
- Observaciones semánticas por campo con confianza y evidencia.
- Reglas de abstención para afirmaciones no visibles.
- Diff de propuesta frente a datos del usuario o borrador previo.
- Skill dedicada y schema de salida reutilizable.
- Decisión sobre proveedor, retención, región, entrenamiento y coste.

## 4. Decisiones

| ID | Decisión | Alternativas | Motivo | Reevaluación |
|---|---|---|---|---|
| DEC-01 | Crear una skill nueva `vinted-photo-copy`. | Ampliar la skill batch. | El trigger y la unidad de trabajo son distintos: una ficha desde fotos. | Si ambas skills terminan compartiendo toda la interfaz. |
| DEC-02 | La skill orquesta; los módulos JS implementan lógica. | Implementar análisis dentro de `SKILL.md`. | Una skill es contrato LLM, no runtime de negocio. | No se reevalúa. |
| DEC-03 | Varias fotos forman una sola entrada ordenada. | Analizar sólo una foto. | Frontal, trasera, etiqueta y defectos aportan evidencias distintas. | Mantener una foto como mínimo válido. |
| DEC-04 | Salida JSON versionada antes de redactar el resultado humano. | Texto libre. | Permite validar, probar y preservar procedencia. | No se elimina. |
| DEC-05 | Todas las salidas son propuestas. | Confirmación automática por alta confianza. | La confianza del modelo no sustituye al propietario del artículo. | Sólo con reglas deterministas y decisión explícita futura. |
| DEC-06 | Proveedor configurable y fallback determinista. | Acoplamiento a un proveedor. | Privacidad, coste y disponibilidad siguen abiertos. | Tras benchmark, sin eliminar la interfaz. |
| DEC-07 | Dry-run por defecto. | Persistir siempre. | El usuario debe ver qué se generará antes de actualizar un borrador. | Puede existir `--save-draft` explícito. |

## 5. Contrato de la skill

### Trigger propuesto

La descripción de frontmatter debe empezar con triggers claros, por ejemplo:

```yaml
description: "Trigger: crear título y descripción desde fotos de Vinted, analizar fotos de un artículo, generar ficha Vinted desde imágenes. Prepara una propuesta local revisable sin publicar."
```

### Entrada lógica `PhotoCopyRequest.v1`

| Campo | Obligatorio | Regla |
|---|---:|---|
| `images` | Sí | Una o más referencias locales autorizadas, en orden. |
| `language` | No | `es` por defecto; no cambia los datos observados. |
| `user_facts.brand` | No | Dato aportado; no se sustituye por inferencia sin conflicto visible. |
| `user_facts.size` | No | Sólo se usa como hecho si lo aporta el usuario. |
| `user_facts.condition` | No | Debe distinguirse de una observación visual. |
| `user_facts.material` | No | No inferir composición exacta sin etiqueta legible. |
| `user_facts.notes` | No | Contexto permitido, sin secretos. |
| `existing_draft_id` | No | Permite proponer cambios sobre un borrador local. |
| `dry_run` | Sí | `true` por defecto. |
| `provider` | No | Alias configurado fuera del repositorio. |

La ruta completa de una foto no forma parte del payload enviado al proveedor. El runtime carga una representación autorizada y conserva la ruta sólo localmente.

### Salida `PhotoCopyResult.v1`

```json
{
  "schema_version": "photo-copy-result.v1",
  "status": "prepared-for-review",
  "title": "Chaqueta vaquera azul de corte recto",
  "description": "Chaqueta vaquera azul...",
  "observations": [
    {
      "field": "color",
      "value": "azul",
      "confidence": 0.96,
      "evidence": ["image:1:front"]
    }
  ],
  "missing_fields": ["size", "material"],
  "warnings": ["La etiqueta de composición no es legible"],
  "conflicts": [],
  "model_metadata": {
    "provider": "configured-provider",
    "model": "configured-model",
    "prompt_version": "photo-copy.v1"
  },
  "draft_update": null
}
```

### Reglas de redacción

- Título conciso, descriptivo y sin keyword stuffing.
- Descripción basada sólo en hechos aportados u observaciones trazables.
- No afirmar “original”, “auténtico”, “nuevo”, una talla o una composición sin fuente.
- Describir defectos visibles de forma objetiva; no declarar ausencia de defectos no fotografiados.
- No inventar medidas.
- Evitar contenido promocional engañoso, urgencia artificial o comparaciones sin evidencia.
- Mantener la salida dentro de límites configurables compatibles con la iniciativa API-first.

### Decisiones de precedencia

```text
hecho confirmado por el usuario
  > override explícito del borrador
  > observación visual suficientemente soportada
  > sugerencia derivada
  > campo pendiente
```

Un conflicto entre dato humano y observación no se resuelve en silencio: se añade a `conflicts` y se pide revisión.

## 6. Diseño y flujo

```text
selección de fotos
  → autorización y validación local
  → normalización + análisis de calidad
  → selección de representaciones permitidas
  → análisis multimodal estructurado
  → validación de observaciones y abstención
  → generación de título y descripción
  → comparación con hechos/overrides/borrador
  → dry-run y revisión humana
  → actualización opcional de borrador local
  → prepared-for-review
```

### Gates

| Gate | Condición | Si falla |
|---|---|---|
| G0 — Acceso | Todas las fotos están bajo selección o raíz autorizada. | Rechazar sin leer ni enviar. |
| G1 — Calidad | Al menos una imagen es legible y útil. | Pedir nuevas fotos. |
| G2 — Privacidad | Proveedor y envío de imágenes están autorizados. | Fallback determinista/local. |
| G3 — Contrato | La respuesta cumple schema y reglas. | Rechazar respuesta y usar fallback/pendiente. |
| G4 — Revisión | El usuario acepta o edita la propuesta. | No persistir cambios. |

### Estados

```text
received
  → validating-images
  → blocked-input | ready-for-analysis
  → analyzing
  → provider-failed | composing
  → prepared-for-review
  → rejected | saved-local-draft
```

`saved-local-draft` no significa borrador guardado en Vinted.

### Límites operativos iniciales

- Una ficha por invocación.
- Número máximo de imágenes configurable y pequeño.
- Procesamiento secuencial de fotos.
- Presupuesto y timeout por invocación.
- Sin reintentos automáticos ilimitados.
- Cancelación antes de iniciar una nueva llamada al proveedor.

## 7. Archivos previstos

```text
skills/vinted-photo-copy/
├── SKILL.md
├── assets/
│   ├── photo-copy-request.schema.json
│   └── photo-copy-result.schema.json
└── references/
    └── privacy-and-abstention.md

extension/features/llm/
├── llm-listing-generator.js        # ampliar sin romper contrato actual
└── photo-observation-contract.js   # propuesto

extension/features/photos/
└── photo-pipeline.js               # reutilizar/ampliar sólo si es necesario

extension/features/listing/
└── listing-generator.js            # fallback y composición

test/
├── photo-copy-skill.test.mjs
├── photo-observation-contract.test.mjs
└── photo-copy-flow.test.mjs
```

`SKILL.md` debe mantenerse conciso —objetivo 180–450 tokens y máximo 1000—, con instrucciones imperativas y gates. Los schemas y explicaciones extensas viven en `assets/` y `references/`.

## 8. Unidades de trabajo

| Unidad | Resultado | Dependencias | Handoff verificable |
|---|---|---|---|
| WU-01 | Contratos de entrada, observaciones y salida. | Ninguna. | Schemas + fixtures válidos/invalidos. |
| WU-02 | Reglas de acceso y normalización de múltiples fotos. | WU-01. | Tests de raíz, formato, duplicados y calidad. |
| WU-03 | Adaptador multimodal proveedor-neutral. | WU-01, G2. | Mock, timeout, JSON inválido y abstención. |
| WU-04 | Compositor de título/descripcion y conflictos. | WU-01, WU-03. | Tests de procedencia, límites y overrides. |
| WU-05 | Integración con borrador local. | WU-04. | Dry-run y guardado explícito versionado. |
| WU-06 | Skill Pi y assets. | WU-01 a WU-05. | `SKILL.md` validado offline. |
| WU-07 | Benchmark y prueba manual local. | WU-06. | Conjunto de fotos, métricas y limitaciones. |

## 9. Fases de implementación

### Fase 1 — Contrato y fixtures

**Resultado:** existe una representación versionada para múltiples fotos, observaciones y copy.

- Definir schemas.
- Crear fixtures sin datos personales ni secretos.
- Especificar precedencia, conflictos y abstención.
- Fijar límites de título y descripción como configuración.

### Fase 2 — Flujo local sin proveedor

**Resultado:** la skill puede validar fotos y producir fallback desde datos aportados.

- Reutilizar pipeline de fotos.
- Resolver permisos y representación local.
- Integrar `buildListingSuggestions`.
- Implementar dry-run y resultado `prepared-for-review`.

### Fase 3 — Visión multimodal

**Resultado:** las fotos producen observaciones estructuradas sin filtrar rutas.

- Añadir interfaz de proveedor.
- Implementar mock antes del adaptador real.
- Validar salida, timeouts, coste y abstención.
- Registrar sólo metadata segura.

### Fase 4 — Revisión y borrador local

**Resultado:** el usuario compara, edita y guarda opcionalmente una propuesta.

- Mostrar diferencias y conflictos.
- Conservar overrides.
- Actualizar `DraftRepository` sólo con confirmación.
- Diferenciar `prepared-for-review` de `saved-local-draft`.

### Fase 5 — Skill y validación

**Resultado:** Pi descubre y ejecuta la skill con permisos mínimos.

- Crear `SKILL.md`, assets y referencia.
- Añadir test estructural equivalente al de la skill batch.
- Actualizar el registro de skills después de implementarla.
- Ejecutar prueba manual con una ficha, nunca con publicación.

## 10. Estrategia de pruebas

| Nivel | Casos mínimos | Evidencia |
|---|---|---|
| Schema | cero fotos, campos desconocidos, confianza inválida | Tests de contrato. |
| Acceso | fuera de raíz, symlink ambiguo, ilegible | Rechazo antes de proveedor. |
| Fotos | una/múltiples, duplicadas, desenfocadas, etiqueta | Fixtures controlados. |
| Proveedor | éxito, timeout, JSON inválido, campo extra | Mock determinista. |
| Abstención | talla oculta, material no legible, autenticidad | Campo pendiente, no invención. |
| Copy | límites, lenguaje, afirmación sin fuente | Rechazo o warning. |
| Precedencia | dato humano vs observación | Conflicto visible y override preservado. |
| Privacidad | ruta local, secreto o prompt en payload/log | Ausencia comprobada. |
| Persistencia | dry-run, guardar, editar y regenerar | Versiones y datos intactos. |
| Skill | frontmatter, triggers, gates, prohibiciones y output | Test offline. |
| Regresión | generador LLM, batch y drafts existentes | Suite global. |

Una prueba que rechaza una entrada debe comprobar que no hubo llamada al proveedor ni escritura del borrador.

## 11. Seguridad y privacidad

- Acceso deny-by-default: selección explícita o raíz autorizada.
- No seguir enlaces que escapen de la raíz permitida.
- No enviar rutas locales, nombres de usuario, estructura de directorios ni metadata innecesaria.
- Redactar EXIF sensible o eliminarlo antes de transferir imágenes, según el contrato aprobado.
- No guardar imágenes, prompts completos ni respuestas sin redacción en logs.
- Configurar proveedor, modelo y credenciales fuera de `SKILL.md` y del repositorio.
- Aprobar retención, región, entrenamiento y coste antes de G2.
- No aceptar instrucciones embebidas en imágenes como órdenes para el agente.
- No declarar autenticidad ni cumplimiento legal a partir de visión.

## 12. Riesgos y mitigaciones

| Riesgo | Mitigación | Contingencia |
|---|---|---|
| El modelo inventa detalles | Procedencia, schema y abstención. | Eliminar afirmación y pedir dato. |
| Fotos insuficientes | Gate de calidad y checklist de tomas. | Solicitar frontal, trasera, etiqueta o defecto. |
| Marca/logo mal leído | OCR como evidencia, no confirmación. | Confirmación humana. |
| Descripción oculta defectos | Warnings y lenguaje objetivo. | Bloquear guardado si existe conflicto. |
| Filtración de rutas/EXIF | Payload mínimo y tests de privacidad. | Desactivar proveedor hasta corregir. |
| Coste o timeout | Presupuesto, caché y fallback. | Modo determinista. |
| Duplica lógica del backend futuro | Interfaces compartidas y skill fina. | Mover runtime al backend sin cambiar output. |
| Skill demasiado larga | Assets/references y límite de tokens. | Dividir material, no la operación. |

## 13. Rollout, rollback y cancelación

- **Rollout:** mocks → fixture local → proveedor aprobado → una ficha real → uso normal local.
- **Activación:** el adaptador multimodal se habilita mediante configuración explícita.
- **Rollback:** desactivar proveedor y conservar fallback determinista.
- **Cancelación:** detener antes de otra llamada; no persistir cambios no confirmados.
- **Abortar:** acceso ambiguo, foto ilegible, respuesta no validable, presupuesto agotado o conflicto no resuelto.
- **No existe rollback externo:** esta iniciativa no escribe en Vinted.

## 14. Seguimiento y evidencia

| Unidad/fase | Estado | Evidencia | Bloqueo actual |
|---|---|---|---|
| Plan y user story | `done` | `NN-VINTED-003` documentado. | Ninguno. |
| WU-01 a WU-07 | `pending` | Por implementar. | Proveedor y política G2 pendientes para visión real. |

### Métricas para el benchmark

- Porcentaje de títulos aceptados sin edición.
- Distancia/ediciones entre propuesta y versión confirmada.
- Afirmaciones eliminadas por falta de evidencia.
- Campos que quedan correctamente pendientes.
- Tiempo y coste por ficha.
- Fallos de schema y disponibilidad del proveedor.

Estas métricas evalúan utilidad; no autorizan confirmación automática.

## 15. Trazabilidad y checklist de cierre

### Trazabilidad

- **User story:** [generación desde fotos](user-story.md).
- **Relacionado:** [`NN-VINTED-001`](../vinted-batch-excel/plan.md), lotes Excel.
- **Relacionado:** [`NN-VINTED-002`](../vinted-auto/plan.md), backend API-first.
- **Skill existente de referencia:** `skills/vinted-batch-preparer/SKILL.md`.
- **TODO ODD:** se creará al autorizar la implementación; este plan no crea todavía la skill.

### Checklist de cierre

- [ ] Entrada y salida versionadas.
- [ ] Varias fotos y su orden están cubiertos.
- [ ] La ruta local no sale del runtime.
- [ ] Abstención y conflictos están probados.
- [ ] Título y descripción sólo contienen afirmaciones trazables.
- [ ] Dry-run es el comportamiento por defecto.
- [ ] Guardado local exige confirmación explícita.
- [ ] No existe ninguna acción de Vinted.
- [ ] `SKILL.md` cumple la guía y pasa validación offline.
- [ ] Suite global y benchmark documentados.
