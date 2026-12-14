# vinted-auto

Extensión local de Firefox para preparar fotografías, fichas de producto y borradores de respuesta antes de trabajar manualmente en Vinted. Publicar artículos y enviar mensajes permanecen siempre bajo confirmación humana.

## Estado actual

El MVP local ya permite:

- Crear y conservar borradores en IndexedDB.
- Añadir fotografías sin modificar el original.
- Rotar y ajustar exposición y contraste.
- Crear y aprobar variantes procesadas.
- Detectar resolución baja, oscuridad, nitidez aproximada y duplicados por huella.
- Generar título y descripción mediante reglas locales.
- Validar los campos observados de “Subir artículo”.
- Revisar 11 campos seguros, dejando fotos y categoría como pasos manuales.
- Crear y guardar borradores de respuesta sin enviarlos.

La integración con una página real de Vinted todavía está desactivada. El manifiesto no solicita permisos de host ni instala scripts de contenido.

## Estructura

- `extension/manifest.json`: manifiesto Firefox local-only.
- `extension/workbench/`: mesa de revisión de productos.
- `extension/messages/`: borradores de respuestas.
- `extension/features/`: lógica de fotos, fichas, mensajes y revisión.
- `extension/fixtures/product-form.html`: representación local del formulario observado.
- `docs/development-phases.md`: fases y criterios de aceptación.
- `plan.md`: alcance general del producto.

## Preparar el entorno

```bash
npm install
npm test
```

## Cargar temporalmente en Firefox

Sin abrir Vinted:

1. Abrí `about:debugging`.
2. Entrá en **Este Firefox**.
3. Elegí **Cargar complemento temporal**.
4. Seleccioná `extension/manifest.json`.
5. Abrí el icono de Vinted Auto y elegí la mesa de revisión o los borradores de respuesta.

Los datos quedan en el almacenamiento local del navegador utilizado para cargar la extensión temporal.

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

## Principios de seguridad

- No se automatiza el login.
- No se leen ni exportan cookies, contraseñas o tokens.
- No hay permisos para `vinted.es` en esta fase.
- No se pulsan `Publicar`, `Enviar` ni `Aceptar oferta`.
- Las fotos originales permanecen intactas.
- Las sugerencias nunca inventan datos faltantes.
- Los campos ambiguos quedan pendientes o manuales.
- El manifiesto declara que no recopila datos.

## Próxima frontera

Para continuar hay que inspeccionar el DOM real de “Subir artículo” dentro de la sesión normal de Firefox, decidir selectores estables y probar la carga asistida. Ese paso requiere interacción explícita con Vinted y no está incluido en el MVP local.
