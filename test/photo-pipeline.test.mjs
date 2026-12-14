import assert from 'node:assert/strict';
import test from 'node:test';

import {
  analyzeImageData,
  applyToneToPixels,
  computeCropPixels,
  createPhotoRecord,
  normalizeTransforms,
} from '../extension/features/photos/photo-pipeline.js';

test('photo transforms are normalized without mutating caller input', () => {
  const input = {
    rotation: 95,
    exposure: 2,
    contrast: -2,
    crop: { x: -1, y: 0.1, width: 2, height: 0.8 },
  };

  const normalized = normalizeTransforms(input);

  assert.deepEqual(normalized, {
    rotation: 90,
    exposure: 1,
    contrast: -1,
    crop: { x: 0, y: 0.1, width: 1, height: 0.8 },
  });
  assert.equal(input.rotation, 95);
});

test('normalized crop is converted to safe source pixels', () => {
  assert.deepEqual(
    computeCropPixels(400, 500, { x: 0.1, y: 0.2, width: 0.5, height: 0.6 }),
    { x: 40, y: 100, width: 200, height: 300 },
  );
});

test('tone processing adjusts a copy and preserves alpha', () => {
  const source = new Uint8ClampedArray([80, 100, 120, 255]);
  const adjusted = applyToneToPixels(source, { exposure: 0.2, contrast: 0.1 });

  assert.notEqual(adjusted, source);
  assert.equal(source[0], 80);
  assert.equal(adjusted[3], 255);
  assert.ok(adjusted[0] > source[0]);
});

test('quality analysis reports dimensions, darkness, sharpness and deterministic fingerprint', () => {
  const pixels = new Uint8ClampedArray([
    0, 0, 0, 255, 255, 255, 255, 255,
    255, 255, 255, 255, 0, 0, 0, 255,
  ]);
  const first = analyzeImageData({ width: 2, height: 2, data: pixels });
  const second = analyzeImageData({ width: 2, height: 2, data: pixels });

  assert.equal(first.width, 2);
  assert.equal(first.height, 2);
  assert.equal(first.darkPixelRatio, 0.5);
  assert.ok(first.sharpness > 0);
  assert.equal(first.fingerprint, second.fingerprint);
});

test('photo record keeps original metadata separate from approved variants', () => {
  const record = createPhotoRecord({
    id: 'photo-1',
    name: 'camisetarayas.jpeg',
    type: 'image/jpeg',
    size: 1234,
    width: 386,
    height: 518,
    originalUrl: 'blob:original',
    now: '2026-01-01T10:00:00.000Z',
  });

  assert.equal(record.original.name, 'camisetarayas.jpeg');
  assert.equal(record.original.url, 'blob:original');
  assert.deepEqual(record.variants, []);
  assert.equal(record.approvedVariantId, null);
});
