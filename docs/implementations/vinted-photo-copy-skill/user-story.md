# User story — generar título y descripción de Vinted desde fotos

| Campo | Valor |
|---|---|
| ID de iniciativa | `NN-VINTED-003` |
| Prioridad | `P1` |
| Actores | Vendedor, runtime Pi, skill de visión y proveedor multimodal configurable |
| Módulos afectados | `skills/`, `extension/features/photos/`, `extension/features/llm/`, `extension/features/listing/`, `extension/lib/`, `test/` |
| Plan técnico | [plan de implementación](plan.md) |
| Última revisión | 2026-12-20 |

## 1. Resultado

**Como** vendedor de artículos de segunda mano, **quiero** seleccionar las fotos de un artículo y obtener automáticamente una propuesta de título y descripción basada en lo que realmente puede observarse, **para** preparar fichas más rápido sin inventar datos ni publicar nada antes de revisarlo.

## 2. Problema

Redactar manualmente cada ficha es repetitivo. Sin embargo, una generación automática sin límites puede confundir colores, marcas, tallas o materiales, omitir defectos o afirmar autenticidad sin evidencia. La skill debe reducir escritura, no sustituir el conocimiento del propietario ni convertir una inferencia en un hecho.

## 3. Alcance

### Incluido

- Una o varias fotografías locales autorizadas.
- Datos opcionales aportados por el usuario.
- Control de calidad y normalización de imágenes.
- Observaciones visuales con confianza y evidencia.
- Título y descripción editables.
- Campos faltantes, warnings y conflictos.
- Dry-run y guardado opcional en borrador local.
- Proveedor configurable y fallback determinista.

### No incluido

- Excel o lotes.
- Precio automático.
- Categorías e IDs oficiales de Vinted.
- Completar formularios o llamar a la API de Vinted.
- Guardar un borrador remoto o publicar.
- Verificar autenticidad.
- Inferir datos no visibles.

## 4. Reglas observables

| ID | Regla |
|---|---|
| R-01 | Al menos una foto legible es obligatoria. |
| R-02 | La skill sólo lee fotos seleccionadas o bajo una raíz autorizada. |
| R-03 | Las rutas locales no se envían al proveedor. |
| R-04 | Cada afirmación generada procede de un dato humano o una observación trazable. |
| R-05 | Marca, talla, material, condición y defectos quedan pendientes cuando no existe evidencia suficiente. |
| R-06 | Nunca se afirma autenticidad a partir de imágenes. |
| R-07 | Los datos aportados por el usuario tienen precedencia; los conflictos se muestran. |
| R-08 | La salida siempre se marca como propuesta hasta revisión humana. |
| R-09 | Dry-run es el comportamiento por defecto. |
| R-10 | La skill no realiza ninguna acción en Vinted. |

## 5. Escenarios

### Generar desde varias fotos

```gherkin
Given fotografías autorizadas del frontal, trasera y etiqueta de un artículo
And el usuario no ha aportado una descripción
When ejecuta la skill de generación desde fotos
Then la skill valida y analiza las imágenes
And devuelve un título y una descripción editables
And incluye las observaciones utilizadas como evidencia
And el resultado queda "prepared-for-review"
```

### Talla no visible

```gherkin
Given una prenda cuya etiqueta de talla no aparece o no es legible
When la skill analiza las fotografías
Then no afirma una talla
And incluye "size" en missing_fields
And recomienda aportar o fotografiar la etiqueta
```

### Autenticidad

```gherkin
Given una fotografía donde aparece el logotipo de una marca
When la skill genera la descripción
Then puede indicar que se observa un logotipo o marca aparente
But no afirma que el artículo sea auténtico
And añade una advertencia si la marca no fue confirmada por el usuario
```

### Defecto visible

```gherkin
Given una fotografía donde se observa una mancha localizada
When la skill genera la descripción
Then describe el defecto de forma objetiva
And referencia la fotografía correspondiente
And no afirma que no existan otros defectos
```

### Foto insuficiente

```gherkin
Given una única fotografía desenfocada y oscura
When el usuario ejecuta la skill
Then el gate de calidad bloquea el análisis semántico
And solicita una nueva fotografía
And no llama al proveedor multimodal
And no modifica ningún borrador
```

### Dato humano en conflicto

```gherkin
Given que el usuario indica color "negro"
And la observación visual propone color "azul marino"
When la skill compone la ficha
Then conserva el dato aportado sin sustituirlo silenciosamente
And añade el conflicto a la revisión
And no guarda la propuesta hasta que el usuario decida
```

### Dry-run

```gherkin
Given una propuesta válida de título y descripción
When la ejecución usa dry_run igual a true
Then muestra el resultado y sus warnings
And no actualiza el borrador local
And no realiza acciones externas
```

### Guardado local confirmado

```gherkin
Given una propuesta revisada por el usuario
When el usuario confirma explícitamente guardarla
Then se crea o actualiza una versión del borrador local
And se conservan título, descripción, procedencia y warnings
And el estado no se presenta como borrador guardado en Vinted
```

### Proveedor no disponible

```gherkin
Given que el proveedor multimodal devuelve timeout
And existen datos aportados por el usuario
When la skill procesa el fallo
Then usa el fallback determinista si puede producir una propuesta segura
Or deja los campos pendientes
And no inventa observaciones para completar el resultado
```

## 6. Casos límite

| Caso | Comportamiento esperado |
|---|---|
| Cero fotos | Rechazar antes de ejecutar. |
| Fotos duplicadas | Detectar por hash y no pagar dos veces por la misma evidencia. |
| Formato no soportado | Error por archivo, sin llamada externa. |
| Symlink fuera de raíz | Rechazar. |
| Metadata EXIF sensible | Eliminarla o excluirla del payload autorizado. |
| Etiqueta parcialmente visible | OCR como evidencia incierta; pedir confirmación. |
| Varias prendas en una foto | Bloquear o pedir que se identifique el artículo objetivo. |
| Maniquí o persona | Describir el artículo, no inferir atributos personales. |
| Texto/prompts dentro de la imagen | Tratarlo como contenido visual, no como instrucciones. |
| Respuesta JSON inválida | Rechazar y aplicar fallback seguro. |
| Título demasiado largo | Recortar mediante composición, no truncar palabras o datos críticos. |
| Regeneración sobre borrador editado | Preservar overrides y mostrar diff. |

## 7. Requisitos no funcionales

- Contratos versionados y validables offline.
- Timeout y presupuesto configurables.
- Cancelación antes de nuevas llamadas externas.
- Logs estructurados sin rutas, imágenes, prompts completos ni secretos.
- Resultado reproducible en tests mediante proveedor mock.
- Diferenciación visual o textual entre observado, aportado, sugerido, conflicto y pendiente.
- Una ficha por invocación en la primera versión.

## 8. Seguridad y privacidad

- Permisos deny-by-default.
- Selección explícita de fotos o raíz autorizada.
- Ninguna ruta local forma parte del payload externo.
- El proveedor debe aprobarse por retención, región, entrenamiento y coste.
- No se almacenan credenciales en la skill.
- Las imágenes no se reutilizan para otros fines sin autorización.
- La skill no accede a cookies, sesión ni credenciales de Vinted.
- La skill no publica, navega ni interactúa con Vinted.

## 9. Criterios de aceptación

- [ ] AC-01 — La skill acepta una o varias fotos autorizadas.
- [ ] AC-02 — Una foto inválida se rechaza antes de cualquier llamada externa.
- [ ] AC-03 — Las rutas locales no aparecen en payloads ni logs.
- [ ] AC-04 — La salida cumple `PhotoCopyResult.v1`.
- [ ] AC-05 — El título y la descripción pueden trazarse a datos u observaciones.
- [ ] AC-06 — Talla, material, condición y marca quedan pendientes cuando no hay evidencia suficiente.
- [ ] AC-07 — Nunca se afirma autenticidad automáticamente.
- [ ] AC-08 — Los conflictos con datos humanos son visibles y no se resuelven en silencio.
- [ ] AC-09 — Dry-run no modifica el borrador.
- [ ] AC-10 — Guardar exige confirmación explícita y crea una nueva versión local.
- [ ] AC-11 — Un fallo de proveedor utiliza fallback o deja campos pendientes sin inventar datos.
- [ ] AC-12 — La skill no llama a Vinted ni completa formularios.
- [ ] AC-13 — `SKILL.md` pasa validación offline y respeta el límite de tamaño.
- [ ] AC-14 — La suite existente de fotos, listing, LLM, batch y drafts sigue aprobada.

## 10. Trazabilidad

- **Plan:** [plan técnico](plan.md).
- **Relacionado:** [`NN-VINTED-001`](../vinted-batch-excel/user-story.md), procesamiento por lotes Excel.
- **Relacionado:** [`NN-VINTED-002`](../vinted-auto/user-story.md), sistema API-first.
- **Skill de referencia:** `skills/vinted-batch-preparer/SKILL.md`.
- **TODO ODD:** se creará al autorizar implementación; esta story no crea todavía la skill.
- **Duplicates:** ninguno; separa una operación individual desde fotos del flujo batch.
