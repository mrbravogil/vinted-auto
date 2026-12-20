# vinted-auto

**Idiomas:** Español · [English](docs/en/README.en.md)

Sistema local para preparar, revisar y, cuando exista acceso oficial, sincronizar fichas de artículos de Vinted. El proyecto comenzó como una extensión Firefox conservadora y está evolucionando hacia una arquitectura API-first con visión multimodal, revisión humana y automatización controlada.

La regla principal no ha cambiado: **ningún dato incierto se convierte en un hecho y ninguna publicación se realiza sin control humano**.

## Estado del proyecto

| Área | Estado | Alcance actual |
|---|---|---|
| MVP local y borradores | Implementado | Borradores IndexedDB, fotografías, generación determinista y revisión. |
| Extensión Firefox | Implementada parcialmente | Detecta páginas de Vinted y dispone de completado conservador para campos reconocidos. |
| Importación XLSX y cola local | Implementado | Validación, generación/fallback, dry-run, cancelación, estados y recibos. |
| Skill `vinted-batch-preparer` | Implementada | Prepara lotes validados sin publicar. |
| Preparación real de lotes en Vinted | Pendiente | La cola local todavía no está conectada de extremo a extremo con Vinted. |
| Guardado remoto de borradores | No acreditado | El estado fiable continúa siendo `prepared-for-review`. |
| Backend y API oficial | Planificado | Depende de acceso allowlisted a Vinted Pro Integrations. |
| Skill de copy desde fotos | Planificada | `vinted-photo-copy` todavía no está implementada. |
| Publicación automática | Fuera de alcance | Publicar sigue siendo una acción humana y separada. |

## Trabajo implementado

### Borradores y fichas locales

- Crear, actualizar, listar y archivar borradores en IndexedDB.
- Mantener versiones locales sin presentar un borrador como publicado.
- Generar título y descripción mediante reglas deterministas.
- Conservar por separado datos confirmados, sugeridos, editados y pendientes.
- Validar los campos necesarios antes de considerar una ficha preparada.
- Crear borradores editables de respuestas sin enviarlos.

### Fotografías

- Añadir fotografías sin modificar los originales.
- Rotar, recortar y ajustar exposición y contraste.
- Crear y aprobar variantes procesadas.
- Detectar resolución baja, oscuridad, nitidez aproximada y duplicados por huella.
- Mantener las fotografías de trabajo fuera de Git.

### Procesamiento por lotes desde Excel

El flujo de `NN-VINTED-001` ya dispone localmente de:

- Importación y exportación XLSX.
- Identidad estable mediante `row_id`.
- Validación de rutas dentro de una raíz autorizada.
- Overrides editables que sobreviven al round-trip de Excel.
- Generación estructurada mediante adaptador LLM o fallback determinista.
- Cola secuencial con dry-run, cancelación, estados, errores y recibos.
- Skill Pi [`vinted-batch-preparer`](skills/vinted-batch-preparer/SKILL.md).

El flujo puede crear borradores locales y preparar resultados para revisión. Todavía no acredita que un lote quede guardado como borradores reales dentro de Vinted.

### Integración actual con Firefox y Vinted

El manifiesto solicita acceso limitado a:

```text
https://www.vinted.es/*
```

La extensión instala content scripts que:

- Detectan de forma conservadora la página y los campos observados.
- Mantienen fotos y categoría como pasos manuales.
- Permiten trabajar con un conjunto limitado de campos seguros.
- Se detienen ante un formulario ambiguo o incompatible.

La integración actual **no**:

- Automatiza login o CAPTCHA.
- Lee o exporta cookies, contraseñas o tokens.
- Publica artículos.
- Envía mensajes.
- Acepta ofertas.
- Demuestra todavía que Vinted haya persistido un borrador remoto.

## Cambio de dirección

La primera dirección del proyecto estaba centrada en una extensión Firefox que preparaba el formulario de Vinted desde datos locales. Esa base sigue siendo útil, pero ya no es la arquitectura objetivo para una automatización completa.

La dirección actual es:

1. **Backend como autoridad:** artículos, revisiones, fotografías, estados, errores e idempotencia viven fuera de una conversación o skill.
2. **API oficial como único canal de subida automática:** no se sustituirá con scraping, bots de navegador ni endpoints privados.
3. **Visión multimodal estructurada:** las fotografías producen observaciones con confianza, evidencia y abstención.
4. **Ontologías oficiales:** categorías, tallas, colores, condición y paquete se resuelven contra IDs válidos de Vinted.
5. **Revisión humana antes del envío:** marca, talla, condición, defectos, material, precio y conflictos requieren confirmación.
6. **Draft-first:** la primera integración oficial creará borradores, no publicaciones automáticas.
7. **Webhooks y reconciliación:** ventas y cambios externos actualizarán el inventario sin duplicar efectos.
8. **Skills como capa operativa:** las skills invocan contratos estables; no duplican el motor de negocio.
9. **MCP opcional:** podrá exponer operaciones seguras a agentes cuando el backend y sus comandos sean estables.

```text
Fotos y datos mínimos
  → análisis visual estructurado
  → propuesta de título y descripción
  → mapeo de ontologías
  → validación
  → revisión humana
  → borrador por API oficial
  → webhooks y reconciliación
```

### Condición externa: Vinted Pro Integrations

La API oficial está disponible únicamente para negocios Vinted Pro incluidos en una allowlist. Hasta obtener y verificar ese acceso:

- El sistema continuará funcionando en modo local/preparación.
- No prometerá subida automática.
- No implementará un bot de navegador como sustituto.
- La integración API-first permanecerá en estado planificado.

## Iniciativas

| ID | Iniciativa | Estado real |
|---|---|---|
| [`NN-VINTED-001`](docs/implementations/vinted-batch-excel/plan.md) | Preparación por lotes desde Excel | Componentes locales implementados; conexión real con Vinted pendiente. |
| [`NN-VINTED-002`](docs/implementations/vinted-auto/plan.md) | Backend y Vinted Pro API | Planificado y condicionado por allowlist. |
| [`NN-VINTED-003`](docs/implementations/vinted-photo-copy-skill/plan.md) | Skill de título y descripción desde fotos | Planificada; todavía no implementada. |

El índice completo está en [`docs/implementations/INDEX.md`](docs/implementations/INDEX.md).

## Estructura del repositorio

```text
extension/
  content/              detección y completado conservador
  features/batch/       contratos XLSX, cola y runner
  features/listing/     generación determinista de fichas
  features/llm/         adaptador estructurado y fallback
  features/photos/      procesamiento y calidad de imágenes
  lib/                  contrato y persistencia de borradores
  workbench/            mesa local de revisión
  messages/             borradores locales de respuestas

skills/
  vinted-batch-preparer/

docs/
  implementations/      planes y user stories
  en/                   espejo completo en inglés

odd/tasks/              continuidad y evidencia ODD
```

## Preparar el entorno

```bash
npm install
npm test
```

## Cargar temporalmente en Firefox

1. Abrí `about:debugging`.
2. Entrá en **Este Firefox**.
3. Elegí **Cargar complemento temporal**.
4. Seleccioná `extension/manifest.json`.
5. Abrí el icono de Vinted Auto y elegí la mesa de revisión o los borradores de respuesta.

La extensión utiliza el almacenamiento local del perfil de Firefox donde se carga temporalmente.

## Usar la mesa de revisión

Desde la mesa local se puede:

- Crear o abrir un borrador.
- Añadir y procesar fotografías.
- Generar sugerencias deterministas.
- Revisar campos seguros y pendientes.
- Importar un archivo XLSX para crear borradores locales por fila.
- Editar la ficha antes de cualquier preparación externa.

La importación XLSX no publica ni acredita que los artículos se hayan guardado en Vinted.

## Verificar una fotografía local

Las fotografías de trabajo están ignoradas por Git. Para ejecutar el recorrido completo con un archivo local:

```bash
npm run verify:photo -- photos/camisetarayas.jpeg
```

La verificación carga la imagen en una instancia local de la mesa de revisión, genera una variante, prepara la ficha y confirma el resumen de campos. No abre Vinted ni modifica el archivo original.

## Validar el paquete Firefox

```bash
npx --yes web-ext lint --source-dir extension --warnings-as-errors
```

## Ejecutar las pruebas

```bash
npm test
```

La suite actual cubre borradores, fotografías, fichas, mensajes, detector de Vinted, completado seguro, contratos XLSX, cola, runner y skill batch.

## Seguridad y privacidad

- No se automatiza el login.
- No se leen ni exportan cookies, contraseñas o tokens.
- El acceso a Vinted está limitado a `https://www.vinted.es/*`.
- No se pulsan `Publicar`, `Enviar` ni `Aceptar oferta`.
- Las fotos originales permanecen intactas.
- Las sugerencias no convierten datos faltantes en hechos.
- Los campos ambiguos quedan pendientes o requieren revisión humana.
- Las rutas e imágenes locales se consideran datos sensibles.
- Una ruta local nunca debe enviarse al proveedor multimodal.
- Cualquier proveedor de IA debe aprobarse por retención, región, entrenamiento y coste.
- El manifiesto declara que la extensión no recopila datos.

## Limitaciones conocidas

- La preparación por lotes todavía no está conectada al formulario real de Vinted de extremo a extremo.
- No existe evidencia reproducible de persistencia remota de borradores.
- El adaptador LLM existe, pero no hay un proveedor multimodal productivo seleccionado.
- La skill `vinted-photo-copy` sólo está planificada.
- El backend, las ontologías, los webhooks y el inventario API-first no están implementados.
- El acceso a Vinted Pro Integrations no está acreditado.
- La publicación automática permanece fuera de alcance.

## Próximos pasos

1. Confirmar o solicitar acceso allowlisted a Vinted Pro Integrations.
2. Validar manualmente la integración conservadora actual sobre Vinted real, sin publicar.
3. Conectar una fila aprobada de la cola local con la extensión y registrar evidencia.
4. Verificar si Vinted conserva un borrador después de recargar o abandonar el formulario.
5. Implementar `vinted-photo-copy` reutilizando el pipeline de fotos y el adaptador estructurado.
6. Iniciar el backend API-first sólo después de superar los gates de acceso, privacidad y sandbox.

## Documentación

- [Alcance original del producto](plan.md)
- [Fases de desarrollo](docs/development-phases.md)
- [Índice de iniciativas](docs/implementations/INDEX.md)
- [Documentación en inglés](docs/en/README.md)
