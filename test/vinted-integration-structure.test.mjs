import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const extensionRoot = new URL('../extension/', import.meta.url);
const read = (path) => readFile(new URL(path, extensionRoot), 'utf8');

test('manifest limits the read-only content script to Vinted Spain pages', async () => {
  const manifest = JSON.parse(await read('manifest.json'));

  assert.deepEqual(manifest.host_permissions, ['https://www.vinted.es/*']);
  assert.deepEqual(manifest.content_scripts, [{
    matches: ['https://www.vinted.es/*'],
    js: ['content/safe-field-filler-runtime.js', 'content/listing-detector.js'],
    run_at: 'document_idle',
  }]);
  assert.deepEqual(manifest.background, { scripts: ['background.js'] });
  assert.deepEqual(manifest.permissions, ['storage']);
});

test('detector recognizes the listing page from visible text and labels only', async () => {
  const source = await read('content/listing-detector.js');

  assert.match(source, /innerText/);
  assert.match(source, /getClientRects/);
  assert.match(source, /subir articulo/);
  for (const text of ['Fotos', 'Título', 'Descripción', 'Categoría', 'Marca', 'Talla', 'Medidas', 'Estado', 'Color', 'Material', 'Precio', 'Envío']) {
    assert.ok(source.includes(text), `detector includes visible label ${text}`);
  }
  assert.doesNotMatch(source, /\.(?:value|checked)\s*(?:=|;)|\[['"](?:value|checked)['"]\]/);
  assert.doesNotMatch(source, /querySelector(?:All)?\([^)]*(?:vinted|data-vinted)/i);
});

test('detector adds an accessible dismissible panel without network or form actions', async () => {
  const source = await read('content/listing-detector.js');

  assert.match(source, /attachShadow/);
  assert.match(source, /aria-live/);
  assert.match(source, /aria-label/);
  assert.match(source, /Ocultar/);
  assert.match(source, /Completar campos seguros/);
  assert.match(source, /get-latest-draft/);
  const runtime = await read('content/safe-field-filler-runtime.js');
  assert.match(runtime, /publishAttempted/);
  assert.match(source, /remove\(\)/);
  assert.match(source, /document\.body\.append/);
  assert.doesNotMatch(source, /\b(?:fetch|XMLHttpRequest|sendBeacon|WebSocket)\b/);
  assert.doesNotMatch(source, /\b(?:Publicar|Enviar|Aceptar oferta)\b/i);
  assert.doesNotMatch(source, /\bcookie\b|\.submit\s*\(/i);
});
