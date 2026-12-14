import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);

async function text(path) {
  return readFile(new URL(path, root), 'utf8');
}

test('development phases cover the complete roadmap and preserve human confirmation', async () => {
  const phases = await text('docs/development-phases.md');

  for (let phase = 0; phase <= 6; phase += 1) {
    assert.match(phases, new RegExp(`^## Fase ${phase}`, 'm'));
  }

  assert.match(phases, /No pulsar `Publicar`/);
  assert.match(phases, /sólo el usuario puede pulsar `Enviar`/);
});

test('design manifest declares three distinct extension directions', async () => {
  const manifest = JSON.parse(await text('design/vinted-extension/design.json'));

  assert.equal(manifest.feature, 'odd/tasks/vinted-extension-design.md');
  assert.equal(manifest.artboards.length, 3);
  assert.equal(new Set(manifest.artboards.map(({ file }) => file)).size, 3);
});

test('artboards are self-contained, accessible Spanish documents with manual publishing', async () => {
  const manifest = JSON.parse(await text('design/vinted-extension/design.json'));

  for (const { file } of manifest.artboards) {
    const html = await text(`design/vinted-extension/${file}`);
    assert.match(html, /<!doctype html>/i, file);
    assert.match(html, /<html lang="es">/i, file);
    assert.match(html, /focus-visible/, file);
    assert.match(html, /prefers-reduced-motion/, file);
    assert.match(html, /Publicar/i, file);
    assert.doesNotMatch(html, /https?:\/\//i, file);
  }
});

test('chosen review workbench covers the observed Vinted product fields', async () => {
  const html = await text('design/vinted-extension/03-review-workbench.html');

  for (const field of [
    'Fotos',
    'Título y descripción',
    'Categoría',
    'Marca, talla, estado, color y material',
    'Medidas recomendadas',
    'Precio',
    'Envío · paquete mediano',
    'el comprador paga el envío',
    'Completar 11 campos seguros',
  ]) {
    assert.match(html, new RegExp(field, 'i'), field);
  }
});

test('private product photos and authentication state stay outside Git', async () => {
  const gitignore = await text('.gitignore');
  assert.match(gitignore, /^\/photos\/$/m);
  assert.match(gitignore, /^\.auth\/$/m);
});
