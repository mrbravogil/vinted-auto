import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DRAFT_SCHEMA_VERSION,
  PACKAGE_SIZES,
  createDraft,
  validateDraft,
} from '../extension/lib/draft-contract.js';
import { VINTED_PRODUCT_FIELDS } from '../extension/fixtures/vinted-product-form.js';

test('new drafts contain every product field without publishing state', () => {
  const draft = createDraft({ id: 'draft-1', now: '2026-01-01T10:00:00.000Z' });

  assert.equal(draft.schemaVersion, DRAFT_SCHEMA_VERSION);
  assert.equal(draft.status, 'new');
  assert.equal(draft.listing.title, '');
  assert.equal(draft.listing.measurements.widthCm, null);
  assert.equal(draft.listing.measurements.lengthCm, null);
  assert.equal(draft.listing.packageSize, null);
  assert.equal(draft.listing.buyerPaysShipping, true);
  assert.deepEqual(draft.photos, []);
  assert.equal('published' in draft, false);
});

test('package sizes match the observed Vinted choices', () => {
  assert.deepEqual(PACKAGE_SIZES.map(({ value }) => value), [
    'small',
    'medium',
    'large',
    'large-heavy',
  ]);
});

test('draft validation reports missing and invalid confirmed data', () => {
  const draft = createDraft({ id: 'draft-2', now: '2026-01-01T10:00:00.000Z' });
  draft.listing.price = -1;
  draft.listing.measurements.widthCm = 0;

  const result = validateDraft(draft);

  assert.equal(result.valid, false);
  assert.ok(result.errors.some(({ field }) => field === 'listing.title'));
  assert.ok(result.errors.some(({ field }) => field === 'listing.price'));
  assert.ok(result.errors.some(({ field }) => field === 'listing.measurements.widthCm'));
});

test('local fixture exposes the exact product form groups without selectors', () => {
  assert.deepEqual(VINTED_PRODUCT_FIELDS.map((field) => ({
    key: field.key,
    group: field.group,
  })), [
    { key: 'photos', group: 'photos' },
    { key: 'title', group: 'information' },
    { key: 'description', group: 'information' },
    { key: 'category', group: 'details' },
    { key: 'brand', group: 'details' },
    { key: 'size', group: 'details' },
    { key: 'widthCm', group: 'details' },
    { key: 'lengthCm', group: 'details' },
    { key: 'condition', group: 'details' },
    { key: 'color', group: 'details' },
    { key: 'material', group: 'details' },
    { key: 'price', group: 'price' },
    { key: 'packageSize', group: 'shipping' },
  ]);

  assert.equal(VINTED_PRODUCT_FIELDS.some(({ selector }) => selector), false);
});
