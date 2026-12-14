import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const extensionRoot = new URL('../extension/', import.meta.url);
const read = (path) => readFile(new URL(path, extensionRoot), 'utf8');

test('manifest keeps the integration read-only and scoped to Vinted Spain', async () => {
  const manifest = JSON.parse(await read('manifest.json'));

  assert.deepEqual(manifest.permissions, ['storage']);
  assert.deepEqual(manifest.host_permissions, ['https://www.vinted.es/*']);
  assert.deepEqual(manifest.content_scripts, [{
    matches: ['https://www.vinted.es/*'],
    js: ['content/safe-field-filler-runtime.js', 'content/listing-detector.js'],
    run_at: 'document_idle',
  }]);
  assert.deepEqual(manifest.background, { scripts: ['background.js'] });
  assert.equal(manifest.sidebar_action.default_panel, 'workbench/index.html');
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions, {
    required: ['none'],
    optional: [],
  });
});

test('workbench exposes local draft, photo, listing and review controls', async () => {
  const html = await read('workbench/index.html');

  for (const id of [
    'draft-select', 'new-draft', 'batch-input', 'photo-input', 'photo-preview',
    'rotation', 'exposure', 'contrast', 'apply-photo',
    'garment-type', 'title', 'description', 'category', 'brand', 'size',
    'width-cm', 'length-cm', 'condition', 'color', 'material', 'price',
    'package-size', 'generate-copy', 'save-draft', 'review-fields',
  ]) {
    assert.match(html, new RegExp(`id=["']${id}["']`), id);
  }

  assert.doesNotMatch(html, />\s*(Publicar|Enviar)\s*</i);
});

test('workbench imports domain modules rather than embedding Vinted selectors', async () => {
  const source = await read('workbench/app.js');

  assert.match(source, /draft-contract\.js/);
  assert.match(source, /draft-repository\.js/);
  assert.match(source, /photo-pipeline\.js/);
  assert.match(source, /listing-generator\.js/);
  assert.match(source, /review-mapping\.js/);
  assert.match(source, /browser-import\.bundle\.js/);
  assert.doesNotMatch(source, /querySelector\([^)]*vinted/i);
});
