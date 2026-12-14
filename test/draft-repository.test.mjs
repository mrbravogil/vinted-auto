import assert from 'node:assert/strict';
import test from 'node:test';

import { createDraft } from '../extension/lib/draft-contract.js';
import { DraftRepository, createMemoryDraftBackend } from '../extension/lib/draft-repository.js';

test('draft repository creates, updates, lists and archives local drafts', async () => {
  const repository = new DraftRepository(createMemoryDraftBackend());
  const draft = createDraft({ id: 'draft-1', now: '2026-01-01T10:00:00.000Z' });
  draft.listing.title = 'Camiseta a rayas';

  await repository.save(draft);
  assert.equal((await repository.get('draft-1')).listing.title, 'Camiseta a rayas');

  const updated = await repository.update('draft-1', (current) => ({
    ...current,
    listing: { ...current.listing, price: 18 },
  }), '2026-01-01T11:00:00.000Z');

  assert.equal(updated.listing.price, 18);
  assert.equal(updated.updatedAt, '2026-01-01T11:00:00.000Z');
  assert.equal((await repository.list()).length, 1);

  await repository.archive('draft-1', '2026-01-01T12:00:00.000Z');
  assert.equal((await repository.get('draft-1')).status, 'archived');
});

test('repository returns copies so callers cannot mutate stored drafts silently', async () => {
  const repository = new DraftRepository(createMemoryDraftBackend());
  const draft = createDraft({ id: 'draft-2', now: '2026-01-01T10:00:00.000Z' });
  draft.listing.title = 'Original';
  await repository.save(draft);

  const fetched = await repository.get('draft-2');
  fetched.listing.title = 'Mutated outside repository';

  assert.equal((await repository.get('draft-2')).listing.title, 'Original');
});
