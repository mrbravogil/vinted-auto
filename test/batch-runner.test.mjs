import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { exportBatchWorkbook } from '../extension/features/batch/xlsx-batch.js';
import { runBatchWorkbook } from '../extension/features/batch/batch-runner.js';

const imageRoot = new URL('../photos/', import.meta.url);
const imageRootPath = decodeURIComponent(imageRoot.pathname);

test('runner imports an XLSX, generates fallback copy and produces a full-batch dry-run', async () => {
  const workbook = exportBatchWorkbook([{
    row_id: 'shirt-001',
    image_path: 'camisetarayas.jpeg',
    short_description: 'Camiseta de rayas blanco y negro.',
  }]);

  const result = await runBatchWorkbook(workbook, { imageRoot: imageRootPath, dryRun: true });

  assert.equal(result.status, 'completed');
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].row_id, 'shirt-001');
  assert.equal(result.rows[0].status, 'approved-for-vinted');
  assert.equal(result.rows[0].generated_title, 'Camiseta de rayas blanco y negro.');
  assert.equal(result.receipts[0].mode, 'dry-run');
});

test('runner rejects a missing image before generation', async () => {
  const workbook = exportBatchWorkbook([{ row_id: 'missing', image_path: 'missing.jpeg' }]);
  const result = await runBatchWorkbook(workbook, { imageRoot: imageRootPath, dryRun: true });

  assert.equal(result.status, 'completed-with-errors');
  assert.equal(result.rows[0].status, 'failed');
  assert.equal(result.rows[0].error_code, 'image-not-found');
});
