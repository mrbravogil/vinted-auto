export const BATCH_STATES = Object.freeze([
  'pending', 'validating', 'ready-for-generation', 'generating', 'generated',
  'awaiting-user-edit', 'approved-for-vinted', 'preparing-vinted', 'prepared-for-review',
  'saved-draft-unverified', 'completed', 'failed', 'cancelled', 'blocked-human',
]);

const ALLOWED_INITIAL_STATES = new Set(['pending', 'approved-for-vinted']);

export class BatchQueue {
  #rows;
  #prepare;
  #cancelled = false;

  constructor(rows, { prepare }) {
    if (typeof prepare !== 'function') throw new TypeError('prepare must be a function.');
    const ids = new Set();
    for (const row of rows) {
      if (!row?.row_id) throw new Error('row_id is required.');
      if (ids.has(row.row_id)) throw new Error(`Duplicate row_id: ${row.row_id}`);
      if (!ALLOWED_INITIAL_STATES.has(row.status ?? 'pending')) throw new Error(`Invalid initial state: ${row.status}`);
      ids.add(row.row_id);
    }
    this.#rows = rows.map((row) => ({ ...row, status: row.status ?? 'pending' }));
    this.#prepare = prepare;
  }

  cancel() { this.#cancelled = true; }

  async run({ dryRun = true, onEvent = () => {} } = {}) {
    const receipts = [];
    const output = [];
    for (let index = 0; index < this.#rows.length; index += 1) {
      const row = this.#rows[index];
      if (this.#cancelled) {
        const cancelled = { ...row, status: 'cancelled' };
        output.push(cancelled);
        receipts.push(this.#receipt(cancelled, 'cancelled', dryRun));
        continue;
      }
      onEvent({ type: 'row-start', row_id: row.row_id, index });
      if (dryRun) {
        const approved = { ...row, status: 'approved-for-vinted' };
        output.push(approved);
        receipts.push(this.#receipt(approved, 'approved-for-vinted', true));
        onEvent({ type: 'row-ready', row_id: row.row_id, status: approved.status });
        continue;
      }
      try {
        const prepared = await this.#prepare({ ...row, status: 'preparing-vinted' });
        const safe = { ...row, ...prepared, status: prepared?.status ?? 'prepared-for-review' };
        if (!BATCH_STATES.includes(safe.status)) throw new Error(`Invalid preparation state: ${safe.status}`);
        output.push(safe);
        receipts.push(this.#receipt(safe, safe.status, false));
        onEvent({ type: 'row-ready', row_id: row.row_id, status: safe.status });
      } catch (error) {
        const failed = { ...row, status: 'failed', error_code: 'preparation-error', error_message: error.message };
        output.push(failed);
        receipts.push(this.#receipt(failed, 'failed', false));
        onEvent({ type: 'row-failed', row_id: row.row_id, error: error.message });
      }
    }
    return {
      status: this.#cancelled ? 'cancelled' : receipts.some(({ status }) => status === 'failed') ? 'completed-with-errors' : 'completed',
      rows: output,
      receipts,
    };
  }

  #receipt(row, status, dryRun) {
    return {
      run_id: `run-${Date.now()}`,
      row_id: row.row_id,
      status,
      mode: dryRun ? 'dry-run' : 'prepare',
      created_at: new Date().toISOString(),
    };
  }
}
