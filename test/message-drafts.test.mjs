import assert from 'node:assert/strict';
import test from 'node:test';

import {
  MESSAGE_INTENTS,
  createMessageDraft,
} from '../extension/features/messages/message-drafts.js';

test('message intents cover common seller replies', () => {
  assert.deepEqual(MESSAGE_INTENTS.map(({ key }) => key), [
    'availability', 'measurements', 'condition', 'price', 'shipping', 'thanks',
  ]);
});

test('measurement response uses only provided values', () => {
  const result = createMessageDraft('measurements', {
    buyerName: 'Laura',
    productTitle: 'Camiseta a rayas',
    widthCm: 48,
    lengthCm: 61,
  });

  assert.equal(result.ready, true);
  assert.match(result.text, /^Hola, Laura\./);
  assert.match(result.text, /48 cm de ancho y 61 cm de largo/);
});

test('missing values produce a local draft with explicit pending fields', () => {
  const result = createMessageDraft('shipping', { buyerName: 'Ana' });

  assert.equal(result.ready, false);
  assert.ok(result.missingFields.includes('shippingDate'));
  assert.doesNotMatch(result.text, /undefined|null/i);
});

test('message drafts never expose a send action', () => {
  const result = createMessageDraft('availability', { productTitle: 'Camiseta' });

  assert.equal(result.action, 'draft-only');
  assert.equal('send' in result, false);
});
