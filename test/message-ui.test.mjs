import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../extension/', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');

test('message page creates editable local drafts without send controls', async () => {
  const html = await read('messages/index.html');
  const source = await read('messages/app.js');

  for (const id of ['intent', 'buyer-name', 'product-title', 'message', 'generate', 'copy', 'save']) {
    assert.match(html, new RegExp(`id=["']${id}["']`), id);
  }
  assert.doesNotMatch(html, />\s*Enviar\s*</i);
  assert.match(source, /createMessageDraft/);
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|browser\.tabs/);
});
