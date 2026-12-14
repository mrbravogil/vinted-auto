import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SAFE_FIELD_KEYS,
  fillSafeFields,
  readVisibleFieldLabels,
} from '../extension/content/safe-field-filler.js';

function control(label, value = '') {
  const node = {
    value,
    checked: false,
    tagName: 'INPUT',
    dispatches: [],
    dispatchEvent(event) { this.dispatches.push(event.type); },
  };
  return { label, control: node };
}

test('safe field policy excludes photos, category and delivery actions', () => {
  assert.deepEqual(SAFE_FIELD_KEYS, [
    'title', 'description', 'brand', 'size', 'widthCm', 'lengthCm',
    'condition', 'color', 'material', 'price', 'packageSize',
  ]);
  assert.equal(SAFE_FIELD_KEYS.includes('photos'), false);
  assert.equal(SAFE_FIELD_KEYS.includes('category'), false);
});

test('visible labels are normalized without inventing selectors', () => {
  const fields = [control('Título'), control('Descripción (opcional)'), control('Fotos')];
  assert.deepEqual(readVisibleFieldLabels(fields), ['Título', 'Descripción (opcional)', 'Fotos']);
});

test('filler writes only confirmed safe values and reports manual fields', () => {
  const fields = [
    control('Título'),
    control('Descripción (opcional)'),
    control('Marca'),
    control('Categoría'),
    control('Fotos'),
    control('Precio'),
  ];
  const result = fillSafeFields(fields, {
    title: 'Camiseta a rayas',
    description: 'Camiseta de algodón.',
    brand: 'Sin marca',
    category: 'Camisetas',
    photos: [{ id: 'photo-1' }],
    price: 18,
  });

  assert.equal(fields[0].control.value, 'Camiseta a rayas');
  assert.equal(fields[1].control.value, 'Camiseta de algodón.');
  assert.equal(fields[2].control.value, 'Sin marca');
  assert.equal(fields[3].control.value, '');
  assert.equal(fields[4].control.value, '');
  assert.equal(fields[5].control.value, '18');
  assert.deepEqual(result.filled, ['title', 'description', 'brand', 'price']);
  assert.deepEqual(result.manual, ['category', 'photos']);
  assert.equal(result.publishAttempted, false);
});
