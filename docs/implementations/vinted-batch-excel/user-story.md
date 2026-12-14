# User story — preparación por lotes de fichas de Vinted desde Excel

| Campo | Valor |
|---|---|
| ID de iniciativa | `NN-VINTED-001` |
| Prioridad | `P1` |
| Actores | Vendedor, aplicación local, proveedor LLM, extensión Firefox y skill de procesamiento por lotes |
| Módulos afectados | `extension/`, `skills/`, `docs/` |
| Plan técnico | [plan de implementación](plan.md) |
| Última revisión | 2026-12-14 |

## 1. Resultado

**Como** vendedor de Vinted, **quiero** introducir en un Excel la ruta de una imagen y, opcionalmente, una breve descripción, obtener una ficha enriquecida y editable, y después preparar en lote los formularios de Vinted sin publicar, **para** reducir el trabajo repetitivo manteniendo el control humano sobre los datos, las imágenes y cualquier acción externa.

## 2. Problema y evidencia

El MVP actual permite crear borradores locales, procesar fotografías y completar campos seguros, pero no procesa Excel, no genera con LLM y no tiene cola por lotes ni una skill de ejecución. El usuario confirmó que quiere editar el Excel generado antes de preparar los productos en Vinted.

No existe evidencia todavía de que Vinted guarde realmente un borrador mediante este flujo. Hasta verificarlo, el estado observable será `prepared-for-review` (formulario preparado para revisión), no `saved-draft`.

## 3. Alcance

### Incluido

- Plantilla de entrada XLSX o CSV versionada.
- Validación de filas y rutas de imágenes autorizadas.
- Generación de título, descripción y atributos sugeridos mediante un adaptador LLM.
- Exportación de un archivo enriquecido editable y reimportación sin perder modificaciones.
- Cola por fila con estados, errores, reanudación, cancelación e idempotencia.
- Preparación asistida del formulario Vinted mediante la extensión.
- Skill canónica para procesar el lote con permisos mínimos.
- Detención antes de publicar y recibos locales por fila y lote.

### No incluido

- Publicación automática.
- Pulsar o simular `Publicar`.
- Login automático, cookies, contraseñas o tokens.
- CAPTCHA, controles antibot o evasión de límites.
- Envío automático de mensajes.
- Scraping masivo de precios o productos.
- Envío de imágenes a un proveedor externo sin decisión explícita de privacidad.

## 4. Reglas observables

| ID | Regla |
|---|---|
| R-01 | Una fila necesita una ruta de imagen válida o queda en error sin llamar al LLM. |
| R-02 | La descripción breve es opcional; los datos faltantes no se inventan silenciosamente. |
| R-03 | Todo valor generado por LLM queda marcado como sugerido hasta revisión o confirmación. |
| R-04 | Las ediciones manuales del Excel sobreviven a la reimportación y no se sobrescriben automáticamente. |
| R-05 | Una fila inválida falla de forma aislada y explicable. |
| R-06 | La extensión completa sólo campos reconocidos inequívocamente y no publica. |
| R-07 | Un formulario cambiado o ambiguo detiene la fila de forma segura. |
| R-08 | “Formulario preparado” no se presenta como “borrador guardado” sin evidencia. |
| R-09 | Un lote puede pausarse, cancelarse y reanudarse sin repetir acciones externas confirmadas. |

## 5. Escenarios

### Fila mínima válida

```gherkin
Given un Excel con row_id y una ruta de imagen válida
And la descripción breve está vacía
When el usuario inicia la generación
Then la fila queda en estado "generating"
And se produce una propuesta editable de título y descripción
And los campos no derivados quedan sugeridos, faltantes o pendientes
```

### Editar y reimportar

```gherkin
Given un Excel enriquecido generado por el sistema
When el usuario modifica el título o un atributo y lo vuelve a importar
Then se conserva la modificación
And el sistema no la sobrescribe con una nueva generación automática
And se valida row_id y schema_version
```

### Preparar sin publicar

```gherkin
Given un lote validado y un formulario "Subir artículo" abierto en Vinted
When el usuario inicia la preparación asistida
Then la extensión completa únicamente campos reconocidos y autorizados
And informa campos completados, omitidos y pendientes
And no pulsa "Publicar"
And el resultado queda pendiente de revisión humana
```

### Fila inválida

```gherkin
Given un lote con varias filas
And una ruta de imagen no existe
When se ejecuta el procesamiento
Then esa fila queda en "error"
And las filas válidas pueden continuar
And la fila inválida no se envía a Vinted
```

### Cancelación

```gherkin
Given un lote en ejecución
When el usuario solicita cancelarlo
Then no se inician nuevas filas
And las filas restantes quedan "cancelled"
And se conserva un recibo local de la cancelación
```

## 6. Casos límite

| Caso | Comportamiento |
|---|---|
| Ruta relativa o fuera de la raíz autorizada | Rechazar o resolver sólo con una raíz explícita; nunca ampliar permisos silenciosamente. |
| Imagen ilegible | Error aislado, sin llamada LLM. |
| Fila duplicada | Detectar por `row_id`/hash y pedir actualizar, duplicar o ignorar. |
| Respuesta LLM incompleta o inventada | Validar, marcar advertencias y dejar campos pendientes. |
| Excel bloqueado | No sobrescribir; exportar a un archivo nuevo. |
| Sesión Vinted caducada | Pausar y pedir login manual; no automatizarlo. |
| Formulario cambiado | Detener la fila y conservar evidencia del cambio. |
| Dos ejecuciones simultáneas | Rechazar la segunda o exigir un nuevo `batch_id`. |

## 7. Requisitos no funcionales

- La cola debe ser persistente, reanudable e idempotente.
- Debe existir límite configurable de concurrencia, ritmo y coste LLM.
- Cada lote y fila debe tener `run_id`, `row_id`, estado, timestamps, proveedor/modelo y error, sin secretos.
- El contrato debe funcionar en el entorno local soportado por Firefox y la aplicación elegida.
- La interfaz debe distinguir claramente sugerido, editado, confirmado, pendiente y preparado.

## 8. Seguridad y privacidad

- La sesión de Vinted permanece en Firefox; no se leen cookies ni credenciales.
- Las rutas y fotos se tratan como datos locales sensibles.
- La extensión no obtiene acceso general al filesystem; el acceso se concede mediante importación o una raíz explícita.
- El proveedor LLM debe ser configurable y su retención/transferencia debe decidirse antes de enviar imágenes.
- La skill usa permisos deny-by-default y dry-run.
- No se resuelven CAPTCHA ni se evaden límites.

## 9. Criterios de aceptación

- [ ] AC-01 — Una plantilla permite ruta de imagen y descripción opcional.
- [ ] AC-02 — Se genera un archivo enriquecido editable con `row_id`, estado, procedencia y sugerencias.
- [ ] AC-03 — Las ediciones manuales se conservan al reimportar.
- [ ] AC-04 — Las filas inválidas fallan de forma aislada y explicable.
- [ ] AC-05 — El LLM no convierte sugerencias en confirmaciones automáticamente.
- [ ] AC-06 — La cola es reanudable, cancelable e idempotente.
- [ ] AC-07 — La extensión completa sólo campos inequívocos.
- [ ] AC-08 — La extensión nunca pulsa `Publicar` ni `Enviar`.
- [ ] AC-09 — Se distingue `prepared-for-review` de `saved-draft`.
- [ ] AC-10 — La skill tiene trazabilidad al plan y validación offline.
- [ ] AC-11 — Los límites y la política aplicable a Vinted se verifican antes del lote real.

## 10. Trazabilidad

- **TODO:** [iniciativa local](../../odd/tasks/vinted-batch-excel.md).
- **Plan:** [plan técnico](plan.md).
- **Relacionado:** [MVP de extensión](../../odd/tasks/vinted-extension-mvp.md).
- **Duplicates:** ninguno identificado.
- **Supersedes:** el flujo popup-first como dirección principal del producto; no elimina su código reutilizable.
- **Gaps:** [gaps de la iniciativa](../../gaps/vinted-batch-excel.md).
