import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildLlmRequest,
  generateListing,
  validateLlmOutput,
} from '../extension/features/llm/llm-listing-generator.js';

test('LLM request contains authorized image data but never the local image path', () => {
  const request = buildLlmRequest({
    row_id: 'shirt-001',
    image_path: '/private/photos/shirt.jpeg',
    short_description: 'Camiseta de rayas.',
    imageData: 'data:image/jpeg;base64,abc',
  });

  assert.equal(request.rowId, 'shirt-001');
  assert.equal(request.imageData, 'data:image/jpeg;base64,abc');
  assert.equal('imagePath' in request, false);
  assert.doesNotMatch(JSON.stringify(request), /private\/photos|shirt\.jpeg/);
});

test('structured LLM output is validated and remains suggested', () => {
  const output = validateLlmOutput({
    title: 'Camiseta a rayas',
    description: 'Camiseta de algodón.',
    attributes: { color: 'Blanco y negro' },
    missing_fields: ['brand'],
    warnings: [],
    model_metadata: { provider: 'test', model: 'vision-test' },
  });

  assert.equal(output.valid, true);
  assert.equal(output.value.title, 'Camiseta a rayas');
  assert.equal(output.value.suggested, true);
});

test('invalid provider output fails closed without inventing fields', async () => {
  const result = await generateListing({ row_id: 'shirt-001', short_description: '' }, {
    provider: { async generate() { return { title: 42 }; } },
  });

  assert.equal(result.status, 'failed');
  assert.equal(result.output, null);
  assert.equal(result.error.code, 'invalid-provider-output');
});

test('fallback produces deterministic suggestion when no provider is configured', async () => {
  const result = await generateListing({
    row_id: 'shirt-001',
    short_description: 'Camiseta de rayas blanco y negro.',
  });

  assert.equal(result.status, 'generated');
  assert.equal(result.output.suggested, true);
  assert.equal(result.output.title, 'Camiseta de rayas blanco y negro.');
  assert.ok(result.output.warnings.includes('llm-provider-not-configured'));
});

test('user overrides win over generated values and remain marked as edited', async () => {
  const result = await generateListing({
    row_id: 'shirt-001',
    short_description: 'Camiseta de rayas.',
    user_override_title: 'Mi título manual',
  }, {
    provider: { async generate() { return { title: 'Título del modelo', description: 'Descripción', attributes: {}, missing_fields: [], warnings: [] }; } },
  });

  assert.equal(result.status, 'generated');
  assert.equal(result.output.title, 'Mi título manual');
  assert.equal(result.output.title_source, 'user_override');
  assert.equal(result.output.description_source, 'llm');
});
