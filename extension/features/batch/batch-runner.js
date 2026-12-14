import path from 'node:path';
import { stat } from 'node:fs/promises';

import { importBatchWorkbook } from './xlsx-batch.js';
import { BatchQueue } from './batch-queue.js';
import { generateListing } from '../llm/llm-listing-generator.js';

async function imageExists(imageRoot, imagePath) {
  const resolved = path.resolve(imageRoot, imagePath);
  const root = path.resolve(imageRoot);
  if (resolved !== root && !resolved.startsWith(`${root}${path.sep}`)) return false;
  try {
    const info = await stat(resolved);
    return info.isFile();
  } catch {
    return false;
  }
}

export async function runBatchWorkbook(input, {
  imageRoot,
  provider = null,
  dryRun = true,
  onEvent,
} = {}) {
  if (!imageRoot) throw new Error('imageRoot is required.');
  const imported = await importBatchWorkbook(input, { imageRoot });
  const validRows = [];
  const invalidRows = [];
  for (const row of imported.rows) {
    if (!await imageExists(imageRoot, row.image_path)) {
      invalidRows.push({ ...row, status: 'failed', error_code: 'image-not-found', error_message: 'La imagen no existe bajo la raíz autorizada.' });
      continue;
    }
    const generated = await generateListing(row, { provider: dryRun ? null : provider });
    if (generated.status === 'failed') {
      invalidRows.push({ ...row, status: 'failed', error_code: generated.error.code, error_message: generated.error.message });
      continue;
    }
    validRows.push({
      ...row,
      generated_title: generated.output.title,
      generated_description: generated.output.description,
      generated_attributes: JSON.stringify(generated.output.attributes),
      status: 'pending',
      provider: generated.output.model_metadata?.provider ?? 'deterministic-fallback',
      model: generated.output.model_metadata?.model ?? 'rules-v1',
    });
  }

  const queue = new BatchQueue(validRows, {
    prepare: async (row) => ({ ...row, status: 'prepared-for-review' }),
  });

  const queued = await queue.run({ dryRun, onEvent });
  const rows = [...invalidRows, ...queued.rows];
  const receipts = [...invalidRows.map((row) => ({ row_id: row.row_id, status: 'failed', mode: dryRun ? 'dry-run' : 'prepare', error_code: row.error_code })), ...queued.receipts];
  return {
    ...queued,
    status: rows.some(({ status }) => status === 'failed') ? 'completed-with-errors' : queued.status,
    rows,
    receipts,
    importErrors: imported.errors,
    importWarnings: imported.warnings,
  };
}
