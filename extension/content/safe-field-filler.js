export const SAFE_FIELD_KEYS = Object.freeze([
  'title', 'description', 'brand', 'size', 'widthCm', 'lengthCm',
  'condition', 'color', 'material', 'price', 'packageSize',
]);

const LABEL_TO_KEY = new Map([
  ['titulo', 'title'],
  ['descripcion (opcional)', 'description'],
  ['marca', 'brand'],
  ['talla', 'size'],
  ['medida 1', 'widthCm'],
  ['ancho', 'widthCm'],
  ['medida 2', 'lengthCm'],
  ['largo', 'lengthCm'],
  ['estado', 'condition'],
  ['color', 'color'],
  ['material (recomendado)', 'material'],
  ['material', 'material'],
  ['precio', 'price'],
  ['tamaño del paquete', 'packageSize'],
  ['fotos', 'photos'],
  ['categoria', 'category'],
]);

function normalize(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/\s+/g, ' ')
    .trim();
}

export function readVisibleFieldLabels(fields) {
  return fields.map(({ label }) => String(label).trim()).filter(Boolean);
}

function keyForLabel(label) {
  const normalized = normalize(label);
  return LABEL_TO_KEY.get(normalized) ?? LABEL_TO_KEY.get(normalized.replace(/\s+\(.*\)$/, '')) ?? null;
}

function valueForKey(draft, key) {
  if (key === 'widthCm') return draft.listing?.measurements?.widthCm;
  if (key === 'lengthCm') return draft.listing?.measurements?.lengthCm;
  if (key === 'photos' || key === 'category') return draft[key] ?? draft.listing?.[key];
  return draft.listing?.[key] ?? draft[key];
}

function writeControl(control, value) {
  if (control.type === 'checkbox' || control.type === 'radio') {
    control.checked = Boolean(value);
  } else {
    control.value = String(value);
  }
  control.dispatchEvent?.(new Event('input', { bubbles: true }));
  control.dispatchEvent?.(new Event('change', { bubbles: true }));
}

export function fillSafeFields(fields, draft) {
  const filled = [];
  const manual = [];
  const pending = [];

  for (const field of fields) {
    const key = keyForLabel(field.label);
    if (!key) continue;
    if (key === 'photos' || key === 'category') {
      manual.push(key);
      continue;
    }
    if (!SAFE_FIELD_KEYS.includes(key)) continue;
    const value = valueForKey(draft, key);
    if (value === null || value === undefined || value === '') {
      pending.push(key);
      continue;
    }
    writeControl(field.control, value);
    filled.push(key);
  }

  return { filled, manual, pending, publishAttempted: false };
}

export function discoverLabeledControls(document) {
  return [...document.querySelectorAll('label')]
    .map((label) => ({
      label: label.innerText.trim(),
      control: label.control ?? label.querySelector('input, textarea, select'),
    }))
    .filter(({ label, control }) => label && control);
}
