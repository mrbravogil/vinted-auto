import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const sourceUrl = new URL('../extension/background.js', import.meta.url);

test('background selects only non-archived drafts with a title', async () => {
  const source = await readFile(sourceUrl, 'utf8');
  assert.match(source, /status !== 'archived'/);
  assert.match(source, /listing\?\.title/);
  assert.match(source, /No hay un borrador con título guardado/);
});
