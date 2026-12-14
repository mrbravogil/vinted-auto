import { touchDraft } from './draft-contract.js';

function clone(value) {
  return value == null ? value : structuredClone(value);
}

export class DraftRepository {
  constructor(backend) {
    this.backend = backend;
  }

  async save(draft) {
    const stored = clone(draft);
    await this.backend.put(stored);
    return clone(stored);
  }

  async get(id) {
    return clone(await this.backend.get(id));
  }

  async list() {
    const drafts = await this.backend.getAll();
    return drafts
      .map(clone)
      .sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)));
  }

  async update(id, updater, now = new Date().toISOString()) {
    const current = await this.get(id);
    if (!current) throw new Error(`Draft not found: ${id}`);
    const next = touchDraft(await updater(clone(current)), now);
    return this.save(next);
  }

  async archive(id, now = new Date().toISOString()) {
    return this.update(id, (draft) => ({ ...draft, status: 'archived' }), now);
  }

  async remove(id) {
    await this.backend.delete(id);
  }
}

export function createMemoryDraftBackend(initialDrafts = []) {
  const drafts = new Map(initialDrafts.map((draft) => [draft.id, clone(draft)]));
  return {
    async get(id) {
      return clone(drafts.get(id));
    },
    async getAll() {
      return [...drafts.values()].map(clone);
    },
    async put(draft) {
      drafts.set(draft.id, clone(draft));
    },
    async delete(id) {
      drafts.delete(id);
    },
  };
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(request.error), { once: true });
  });
}

function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.addEventListener('complete', resolve, { once: true });
    transaction.addEventListener('abort', () => reject(transaction.error), { once: true });
    transaction.addEventListener('error', () => reject(transaction.error), { once: true });
  });
}

export async function createIndexedDbDraftBackend({
  indexedDB = globalThis.indexedDB,
  databaseName = 'vinted-auto',
} = {}) {
  if (!indexedDB) throw new Error('IndexedDB is not available in this context.');

  const openRequest = indexedDB.open(databaseName, 1);
  openRequest.addEventListener('upgradeneeded', () => {
    const database = openRequest.result;
    if (!database.objectStoreNames.contains('drafts')) {
      const store = database.createObjectStore('drafts', { keyPath: 'id' });
      store.createIndex('updatedAt', 'updatedAt');
    }
  });

  const database = await requestResult(openRequest);

  function store(mode) {
    const transaction = database.transaction('drafts', mode);
    return { transaction, objectStore: transaction.objectStore('drafts') };
  }

  return {
    async get(id) {
      const { objectStore } = store('readonly');
      return requestResult(objectStore.get(id));
    },
    async getAll() {
      const { objectStore } = store('readonly');
      return requestResult(objectStore.getAll());
    },
    async put(draft) {
      const { transaction, objectStore } = store('readwrite');
      objectStore.put(clone(draft));
      await transactionDone(transaction);
    },
    async delete(id) {
      const { transaction, objectStore } = store('readwrite');
      objectStore.delete(id);
      await transactionDone(transaction);
    },
    close() {
      database.close();
    },
  };
}
