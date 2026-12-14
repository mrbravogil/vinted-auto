const DB_NAME = 'vinted-auto';
const STORE_NAME = 'drafts';

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.addEventListener('success', () => resolve(request.result), { once: true });
    request.addEventListener('error', () => reject(request.error), { once: true });
  });
}

async function latestDraft() {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).getAll();
      request.addEventListener('success', () => {
        const drafts = request.result
          .filter(({ status, listing }) => status !== 'archived' && String(listing?.title ?? '').trim())
          .sort((left, right) => String(right.updatedAt).localeCompare(String(left.updatedAt)));
        resolve(drafts[0] ?? { error: 'No hay un borrador con título guardado en Vinted Auto.' });
      }, { once: true });
      request.addEventListener('error', () => reject(request.error), { once: true });
    });
  } finally {
    database.close();
  }
}

browser.runtime.onMessage.addListener((message) => {
  if (message?.type !== 'get-latest-draft') return undefined;
  return latestDraft().catch((error) => ({ error: error.message }));
});
