import assert from 'node:assert/strict';
import test from 'node:test';

import { createDraft } from '../extension/lib/draft-contract.js';
import {
  buildListingSuggestions,
  formatPrice,
  normalizeListing,
  reviewReadiness,
} from '../extension/features/listing/listing-generator.js';

function completeDraft() {
  const draft = createDraft({ id: 'shirt-1', now: '2026-01-01T10:00:00.000Z' });
  draft.listing = {
    ...draft.listing,
    title: '',
    description: '',
    category: 'Camisetas',
    brand: 'Mango',
    size: 'M',
    measurements: { widthCm: 48, lengthCm: 61 },
    condition: 'Muy buen estado',
    color: 'Blanco y azul',
    material: 'Algodón',
    price: 18,
    packageSize: 'small',
    defects: 'Leve desgaste en el cuello',
  };
  draft.photos = [{ id: 'photo-1', approvedVariantId: 'variant-1' }];
  return draft;
}

test('listing normalization trims text and keeps numeric values explicit', () => {
  const normalized = normalizeListing({
    brand: '  Mango ',
    size: ' M ',
    material: '',
    price: '18.50',
    measurements: { widthCm: '48', lengthCm: '' },
    buyerPaysShipping: true,
  });

  assert.equal(normalized.brand, 'Mango');
  assert.equal(normalized.size, 'M');
  assert.equal(normalized.material, '');
  assert.equal(normalized.price, 18.5);
  assert.equal(normalized.measurements.widthCm, 48);
  assert.equal(normalized.measurements.lengthCm, null);
});

test('copy generation uses confirmed facts and declares defects', () => {
  const draft = completeDraft();
  const suggestions = buildListingSuggestions(draft, { garmentType: 'Camiseta a rayas' });

  assert.equal(suggestions.title.value, 'Camiseta a rayas Mango blanco y azul, talla M');
  assert.match(suggestions.description.value, /Algodón/);
  assert.match(suggestions.description.value, /48 cm de ancho y 61 cm de largo/);
  assert.match(suggestions.description.value, /Leve desgaste en el cuello/);
  assert.equal(suggestions.title.confirmed, false);
  assert.equal(suggestions.description.confirmed, false);
});

test('copy generation never invents missing brand, measurements or material', () => {
  const draft = completeDraft();
  draft.listing.brand = '';
  draft.listing.material = '';
  draft.listing.measurements = { widthCm: null, lengthCm: null };

  const suggestions = buildListingSuggestions(draft, { garmentType: 'Camiseta a rayas' });

  assert.doesNotMatch(suggestions.title.value, /undefined|null/i);
  assert.doesNotMatch(suggestions.description.value, /material|mide|medidas/i);
  assert.ok(suggestions.missingFields.includes('brand'));
  assert.ok(suggestions.missingFields.includes('material'));
  assert.ok(suggestions.missingFields.includes('measurements.widthCm'));
});

test('readiness requires approved photos and all fields needed by the observed form', () => {
  const ready = reviewReadiness(completeDraft());
  assert.equal(ready.ready, true);

  const incomplete = completeDraft();
  incomplete.listing.packageSize = null;
  incomplete.photos = [];
  const result = reviewReadiness(incomplete);

  assert.equal(result.ready, false);
  assert.ok(result.errors.some(({ field }) => field === 'listing.packageSize'));
  assert.ok(result.errors.some(({ field }) => field === 'photos'));
});

test('price formatting is deterministic for Spanish euro display', () => {
  assert.equal(formatPrice(18), '18,00 €');
  assert.equal(formatPrice(null), 'Sin confirmar');
});
