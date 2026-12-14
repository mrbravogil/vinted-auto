import { validateDraft } from '../../lib/draft-contract.js';

const text = (value) => String(value ?? '').trim();

function numberOrNull(value) {
  if (value === '' || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function normalizeListing(listing = {}) {
  return {
    title: text(listing.title),
    description: text(listing.description),
    category: text(listing.category),
    brand: text(listing.brand),
    size: text(listing.size),
    measurements: {
      widthCm: numberOrNull(listing.measurements?.widthCm),
      lengthCm: numberOrNull(listing.measurements?.lengthCm),
    },
    condition: text(listing.condition),
    color: text(listing.color),
    material: text(listing.material),
    price: numberOrNull(listing.price),
    packageSize: listing.packageSize ?? null,
    buyerPaysShipping: listing.buyerPaysShipping !== false,
    defects: text(listing.defects),
    privateNotes: text(listing.privateNotes),
  };
}

function lowerFirst(value) {
  if (!value) return '';
  return value.charAt(0).toLocaleLowerCase('es-ES') + value.slice(1);
}

function measurementSentence({ widthCm, lengthCm }) {
  if (widthCm && lengthCm) return `Medidas: ${widthCm} cm de ancho y ${lengthCm} cm de largo.`;
  if (widthCm) return `Medida: ${widthCm} cm de ancho.`;
  if (lengthCm) return `Medida: ${lengthCm} cm de largo.`;
  return '';
}

function collectMissing(listing, garmentType) {
  const missing = [];
  if (!text(garmentType)) missing.push('garmentType');
  for (const field of ['category', 'brand', 'size', 'condition', 'color', 'material']) {
    if (!listing[field]) missing.push(field);
  }
  if (!listing.measurements.widthCm) missing.push('measurements.widthCm');
  if (!listing.measurements.lengthCm) missing.push('measurements.lengthCm');
  if (listing.price === null) missing.push('price');
  if (!listing.packageSize) missing.push('packageSize');
  return missing;
}

export function buildListingSuggestions(draft, { garmentType = '' } = {}) {
  const listing = normalizeListing(draft?.listing);
  const type = text(garmentType);
  const titleParts = [type, listing.brand, lowerFirst(listing.color)].filter(Boolean);
  const titleBase = titleParts.join(' ');
  const title = listing.size && titleBase ? `${titleBase}, talla ${listing.size}` : titleBase;

  const description = [
    [type, listing.brand ? `de ${listing.brand}` : ''].filter(Boolean).join(' ') + (type ? '.' : ''),
    listing.condition ? `Estado: ${listing.condition}.` : '',
    listing.material ? `Material: ${listing.material}.` : '',
    listing.color ? `Color: ${listing.color}.` : '',
    measurementSentence(listing.measurements),
    listing.defects ? `Detalles declarados: ${listing.defects}.` : '',
  ].filter(Boolean).join(' ');

  return {
    title: {
      value: title,
      confirmed: listing.title === title && Boolean(title),
      sources: ['garmentType', 'brand', 'color', 'size'].filter((field) => {
        if (field === 'garmentType') return Boolean(type);
        return Boolean(listing[field]);
      }),
    },
    description: {
      value: description,
      confirmed: listing.description === description && Boolean(description),
      sources: ['condition', 'material', 'color', 'measurements', 'defects'],
    },
    missingFields: collectMissing(listing, type),
  };
}

export function reviewReadiness(draft, options = {}) {
  const suggestions = buildListingSuggestions(draft, options);
  const normalized = normalizeListing(draft?.listing);
  const effective = {
    ...draft,
    listing: {
      ...normalized,
      title: normalized.title || suggestions.title.value,
      description: normalized.description || suggestions.description.value,
    },
  };
  const validation = validateDraft(effective, { requireComplete: true });
  const errors = [...validation.errors];

  const approvedPhotos = (draft?.photos ?? []).filter(({ approvedVariantId }) => approvedVariantId);
  if (!approvedPhotos.length && !errors.some(({ field }) => field === 'photos')) {
    errors.push({ field: 'photos', message: 'Aprobá al menos una fotografía antes de revisar.' });
  }

  return {
    ready: errors.length === 0,
    errors,
    suggestions,
  };
}

export function formatPrice(value) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return 'Sin confirmar';
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(Number(value)).replace(/[\u00a0\u202f]/g, ' ');
}
