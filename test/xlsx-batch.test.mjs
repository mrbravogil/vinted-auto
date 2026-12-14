import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BATCH_SCHEMA_VERSION,
  exportBatchWorkbook,
  importBatchWorkbook,
  validateBatchRow,
} from '../extension/features/batch/xlsx-batch.js';

const ROOT = '/home/mr-bravo/Proyectos/vinted-auto/photos';

function inputRows() {
  return [
    {
      row_id: 'shirt-001',
      image_path: 'camisetarayas.jpeg',
      short_description: 'Camiseta de rayas en blanco y negro.',
    },
    {
      row_id: 'shirt-002',
      image_path: 'segunda.jpeg',
      short_description: '',
    },
  ];
}

test('validates required row id and image path inside an authorized root', () => {
  const valid = validateBatchRow(inputRows()[0], { imageRoot: ROOT });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, []);
  assert.equal(valid.row.row_id, 'shirt-001');
  assert.equal(valid.row.image_path, 'camisetarayas.jpeg');
  assert.equal(valid.row.short_description, 'Camiseta de rayas en blanco y negro.');
  assert.equal(valid.row.status, 'pending');

  const invalid = validateBatchRow({ row_id: '', image_path: '../secret.jpeg' }, { imageRoot: ROOT });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.some(({ field }) => field === 'row_id'));
  assert.ok(invalid.errors.some(({ field }) => field === 'image_path'));
});

test('exports and imports an editable XLSX batch without losing row identity or overrides', async () => {
  const buffer = exportBatchWorkbook(inputRows());
  const imported = await importBatchWorkbook(buffer, { imageRoot: ROOT });

  assert.equal(imported.schemaVersion, BATCH_SCHEMA_VERSION);
  assert.equal(imported.rows.length, 2);
  assert.equal(imported.rows[0].row_id, 'shirt-001');
  assert.equal(imported.rows[0].short_description, 'Camiseta de rayas en blanco y negro.');
  assert.equal(imported.rows[0].status, 'pending');
  assert.deepEqual(imported.errors, []);
});

test('round-trip preserves generated and user-edited columns', async () => {
  const rows = [{
    ...inputRows()[0],
    generated_title: 'Camiseta a rayas blanca y negra',
    generated_description: 'Descripción generada.',
    user_override_title: 'Camiseta rayas — talla M',
    status: 'awaiting-user-edit',
  }];
  const imported = await importBatchWorkbook(exportBatchWorkbook(rows), { imageRoot: ROOT });

  assert.equal(imported.rows[0].generated_title, 'Camiseta a rayas blanca y negra');
  assert.equal(imported.rows[0].user_override_title, 'Camiseta rayas — talla M');
  assert.equal(imported.rows[0].status, 'awaiting-user-edit');
});

test('unknown columns are reported but do not erase known data', async () => {
  const buffer = exportBatchWorkbook([{ ...inputRows()[0], unexpected: 'ignore me' }]);
  const imported = await importBatchWorkbook(buffer, { imageRoot: ROOT });

  assert.equal(imported.rows[0].row_id, 'shirt-001');
  assert.ok(imported.warnings.some(({ column }) => column === 'unexpected'));
});
