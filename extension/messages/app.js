import { createMessageDraft, MESSAGE_INTENTS } from '../features/messages/message-drafts.js';

const elements = Object.fromEntries([...document.querySelectorAll('[id]')].map((element) => [element.id, element]));
const storageKey = 'vinted-auto-message-drafts';
let latest;

for (const intent of MESSAGE_INTENTS) {
  const option = document.createElement('option');
  option.value = intent.key;
  option.textContent = intent.label;
  elements.intent.append(option);
}

function values() {
  return {
    buyerName: elements['buyer-name'].value,
    productTitle: elements['product-title'].value,
    widthCm: elements['width-cm'].value ? Number(elements['width-cm'].value) : null,
    lengthCm: elements['length-cm'].value ? Number(elements['length-cm'].value) : null,
    condition: elements.condition.value,
    price: elements.price.value ? Number(elements.price.value) : null,
    offerPrice: elements.price.value ? Number(elements.price.value) : null,
    defects: elements.defects.value,
    shippingDate: elements['shipping-date'].value,
  };
}

function savedDrafts() {
  try { return JSON.parse(localStorage.getItem(storageKey) ?? '[]'); }
  catch { return []; }
}

function renderSaved() {
  const drafts = savedDrafts();
  elements.saved.replaceChildren();
  if (!drafts.length) {
    const item = document.createElement('li');
    item.textContent = 'Todavía no hay borradores guardados.';
    elements.saved.append(item);
    return;
  }
  for (const draft of drafts.slice().reverse()) {
    const item = document.createElement('li');
    item.textContent = `${draft.label}: ${draft.text}`;
    elements.saved.append(item);
  }
}

elements.generate.addEventListener('click', () => {
  latest = createMessageDraft(elements.intent.value, values());
  elements.message.value = latest.text;
  elements.status.textContent = latest.ready
    ? 'Borrador listo para revisar y copiar.'
    : `Borrador creado con datos pendientes: ${latest.missingFields.join(', ')}.`;
});

elements.copy.addEventListener('click', async () => {
  if (!elements.message.value.trim()) return;
  await navigator.clipboard.writeText(elements.message.value);
  elements.status.textContent = 'Texto copiado. Pegalo y revisalo manualmente donde corresponda.';
});

elements.save.addEventListener('click', () => {
  if (!elements.message.value.trim()) return;
  const intent = MESSAGE_INTENTS.find(({ key }) => key === elements.intent.value);
  const drafts = savedDrafts();
  drafts.push({ id: crypto.randomUUID(), label: intent.label, text: elements.message.value, createdAt: new Date().toISOString() });
  localStorage.setItem(storageKey, JSON.stringify(drafts));
  elements.status.textContent = 'Borrador de respuesta guardado localmente.';
  renderSaved();
});

renderSaved();
