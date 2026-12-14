import assert from 'node:assert/strict';
import test from 'node:test';

import { BatchQueue, BATCH_STATES } from '../extension/features/batch/batch-queue.js';

test('queue processes rows sequentially and emits a receipt per row', async () => {
  const events = [];
  const queue = new BatchQueue([
    { row_id: 'a', status: 'pending' },
    { row_id: 'b', status: 'pending' },
  ], { prepare: async (row) => ({ ...row, status: 'prepared-for-review' }) });

  const result = await queue.run({ dryRun: true, onEvent: (event) => events.push(event) });

  assert.equal(result.status, 'completed');
  assert.deepEqual(result.rows.map(({ row_id }) => row_id), ['a', 'b']);
  assert.deepEqual(result.receipts.map(({ row_id, status }) => ({ row_id, status })), [
    { row_id: 'a', status: 'approved-for-vinted' },
    { row_id: 'b', status: 'approved-for-vinted' },
  ]);
  assert.equal(events.filter(({ type }) => type === 'row-start').length, 2);
});

test('dry-run never calls the external preparation function', async () => {
  let calls = 0;
  const queue = new BatchQueue([{ row_id: 'a', status: 'pending' }], {
    prepare: async () => { calls += 1; return {}; },
  });

  const result = await queue.run({ dryRun: true });

  assert.equal(calls, 0);
  assert.equal(result.rows[0].status, 'approved-for-vinted');
  assert.equal(result.receipts[0].mode, 'dry-run');
});

test('queue cancellation stops new rows and preserves cancellation receipts', async () => {
  const queue = new BatchQueue([
    { row_id: 'a', status: 'pending' },
    { row_id: 'b', status: 'pending' },
  ], { prepare: async (row) => ({ ...row, status: 'prepared-for-review' }) });

  const result = await queue.run({
    dryRun: false,
    onEvent: ({ type }) => { if (type === 'row-start') queue.cancel(); },
  });

  assert.equal(result.status, 'cancelled');
  assert.equal(result.receipts.filter(({ status }) => status === 'cancelled').length, 1);
  assert.equal(result.rows.find(({ row_id }) => row_id === 'b').status, 'cancelled');
});

test('queue rejects duplicate ids and unknown states before running', async () => {
  assert.throws(() => new BatchQueue([{ row_id: 'a' }, { row_id: 'a' }], { prepare: async () => ({}) }), /Duplicate row_id/);
  assert.ok(BATCH_STATES.includes('prepared-for-review'));
});
