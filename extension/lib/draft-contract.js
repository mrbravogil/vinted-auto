export const DRAFT_SCHEMA_VERSION = 1;

export const DRAFT_STATUSES = Object.freeze([
  'new',
  'editing',
  'ready-for-review',
  'loaded-in-vinted',
  'published',
  'archived',
]);

export const PACKAGE_SIZES = Object.freeze([
  {
    value: 'small',
    label: 'Pequeño',
    description: 'Para artículos que quepan en un sobre grande.',
  },
  {
    value: 'medium',
    label: 'Mediano',
    description: 'Para artículos que quepan en una caja de zapatos.',
    recommended: true,
  },
  {
    value: 'large',
    label: 'Grande',
    description: 'Para artículos que quepan en una caja de mudanza.',
  },
  {
    value: 'large-heavy',
    label: 'Grande y pesado',
    description: 'Para artículos de más de 2 kg que quepan en una caja de mudanzas.',
  },
]);

function defaultId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `draft-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function createDraft({ id = defaultId(), now = new Date().toISOString() } = {}) {
  return {
    schemaVersion: DRAFT_SCHEMA_VERSION,
    id,
    status: 'new',
    createdAt: now,
    updatedAt: now,
    photos: [],
    listing: {
      title: '',
      description: '',
      category: '',
      brand: '',
      size: '',
      measurements: {
        widthCm: null,
        lengthCm: null,
      },
      condition: '',
      color: '',
      material: '',
      price: null,
      packageSize: null,
      buyerPaysShipping: true,
      defects: '',
      privateNotes: '',
    },
    suggestions: {},
  };
}

function addError(errors, field, message) {
  errors.push({ field, message });
}

function positiveNumberOrNull(value) {
  return value === null || (Number.isFinite(value) && value > 0);
}

export function validateDraft(draft, { requireComplete = false } = {}) {
  const errors = [];

  if (!draft || typeof draft !== 'object') {
    return { valid: false, errors: [{ field: 'draft', message: 'El borrador no es válido.' }] };
  }

  if (draft.schemaVersion !== DRAFT_SCHEMA_VERSION) {
    addError(errors, 'schemaVersion', 'La versión del borrador no es compatible.');
  }

  if (!DRAFT_STATUSES.includes(draft.status)) {
    addError(errors, 'status', 'El estado del borrador no es válido.');
  }

  const listing = draft.listing ?? {};
  if (!String(listing.title ?? '').trim()) {
    addError(errors, 'listing.title', 'El título es obligatorio.');
  }

  if (!positiveNumberOrNull(listing.price)) {
    addError(errors, 'listing.price', 'El precio debe ser mayor que cero.');
  }

  for (const [key, value] of Object.entries(listing.measurements ?? {})) {
    if (!positiveNumberOrNull(value)) {
      addError(errors, `listing.measurements.${key}`, 'La medida debe ser mayor que cero.');
    }
  }

  if (listing.packageSize !== null && !PACKAGE_SIZES.some(({ value }) => value === listing.packageSize)) {
    addError(errors, 'listing.packageSize', 'El tamaño del paquete no es válido.');
  }

  if (listing.buyerPaysShipping !== true) {
    addError(errors, 'listing.buyerPaysShipping', 'El borrador debe conservar que el comprador paga el envío.');
  }

  if (requireComplete) {
    for (const field of ['category', 'brand', 'size', 'condition', 'color', 'material']) {
      if (!String(listing[field] ?? '').trim()) {
        addError(errors, `listing.${field}`, 'Este campo debe confirmarse antes de revisar.');
      }
    }
    if (listing.price === null) addError(errors, 'listing.price', 'El precio debe confirmarse antes de revisar.');
    if (listing.packageSize === null) addError(errors, 'listing.packageSize', 'El paquete debe confirmarse antes de revisar.');
    if (!draft.photos?.length) addError(errors, 'photos', 'Añadí al menos una fotografía.');
  }

  return { valid: errors.length === 0, errors };
}

export function touchDraft(draft, now = new Date().toISOString()) {
  return { ...draft, updatedAt: now };
}
