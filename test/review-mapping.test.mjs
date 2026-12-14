import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { createDraft } from '../extension/lib/draft-contract.js';
import {
  buildReviewModel,
  extractFixtureFields,
} from '../extension/features/review/review-mapping.js';

const fixtureUrl = new URL('../extension/fixtures/product-form.html', import.meta.url);

function readyDraft() {
  const draft = createDraft({ id: 'draft-review', now: '2026-01-01T10:00:00.000Z' });
  draft.listing = {
    ...draft.listing,
    title: 'Camiseta a rayas Mango blanco y azul, talla M',
    description: 'Camiseta de algodón en muy buen estado.',
    category: 'Camisetas',
    brand: 'Mango',
    size: 'M',
    measurements: { widthCm: 48, lengthCm: 61 },
    condition: 'Muy buen estado',
    color: 'Blanco y azul',
    material: 'Algodón',
    price: 18,
    packageSize: 'small',
    buyerPaysShipping: true,
  };
  draft.photos = [{ id: 'photo-1', approvedVariantId: 'variant-1' }];
  return draft;
}

test('local fixture exposes observed form fields and no delivery actions', async () => {
  const html = await readFile(fixtureUrl, 'utf8');
  const fields = extractFixtureFields(html);

  assert.deepEqual(fields, [
    'photos', 'title', 'description', 'category', 'brand', 'size',
    'widthCm', 'lengthCm', 'condition', 'color', 'material', 'price', 'packageSize',
  ]);
  assert.doesNotMatch(html, /<button[^>]*>\s*(Publicar|Enviar)/i);
});

test('review model keeps photos and category manual while mapping eleven safe fields', async () => {
  const html = await readFile(fixtureUrl, 'utf8');
  const model = buildReviewModel(readyDraft(), { availableFields: extractFixtureFields(html) });

  assert.equal(model.summary.safeCount, 11);
  assert.equal(model.summary.manualCount, 2);
  assert.equal(model.summary.pendingCount, 0);
  assert.equal(model.fields.find(({ key }) => key === 'photos').status, 'manual');
  assert.equal(model.fields.find(({ key }) => key === 'category').status, 'manual');
  assert.equal(model.fields.find(({ key }) => key === 'packageSize').displayValue, 'Pequeño');
  assert.equal(model.shipping.buyerPays, true);
  assert.equal(model.actions.some(({ key }) => key === 'publish' || key === 'send'), false);
});

test('missing confirmed values stay pending instead of being invented', async () => {
  const html = await readFile(fixtureUrl, 'utf8');
  const draft = readyDraft();
  draft.listing.material = '';
  draft.listing.measurements.lengthCm = null;

  const model = buildReviewModel(draft, { availableFields: extractFixtureFields(html) });

  assert.equal(model.fields.find(({ key }) => key === 'material').status, 'pending');
  assert.equal(model.fields.find(({ key }) => key === 'lengthCm').status, 'pending');
  assert.equal(model.summary.pendingCount, 2);
});
