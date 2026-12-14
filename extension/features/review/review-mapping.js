import { PACKAGE_SIZES } from '../../lib/draft-contract.js';
import { VINTED_PRODUCT_FIELDS } from '../../fixtures/vinted-product-form.js';
import { formatPrice } from '../listing/listing-generator.js';

export function extractFixtureFields(html) {
  const fields = [];
  const pattern = /data-vinted-field=["']([^"']+)["']/g;
  for (const match of html.matchAll(pattern)) {
    if (!fields.includes(match[1])) fields.push(match[1]);
  }
  return fields;
}

function fieldValue(draft, key) {
  const listing = draft?.listing ?? {};
  switch (key) {
    case 'photos': return draft?.photos ?? [];
    case 'widthCm': return listing.measurements?.widthCm ?? null;
    case 'lengthCm': return listing.measurements?.lengthCm ?? null;
    default: return listing[key] ?? null;
  }
}

function hasValue(value, { optional = false } = {}) {
  if (optional && (value === '' || value === null || value === undefined)) return true;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'number') return Number.isFinite(value) && value > 0;
  return value !== null && value !== undefined && String(value).trim() !== '';
}

function displayValue(key, value) {
  if (key === 'photos') return `${value.length} fotos aprobadas`;
  if (key === 'price') return formatPrice(value);
  if (key === 'packageSize') {
    return PACKAGE_SIZES.find(({ value: option }) => option === value)?.label ?? 'Sin confirmar';
  }
  if (key === 'widthCm' || key === 'lengthCm') return value ? `${value} cm` : 'Sin confirmar';
  return value || 'Sin confirmar';
}

function statusFor(field, value, available) {
  if (!available) return 'pending';
  if (field.automation === 'manual-file-selection' || field.automation === 'manual-until-mapped') return 'manual';
  return hasValue(value, field) ? 'safe' : 'pending';
}

export function buildReviewModel(draft, { availableFields = [] } = {}) {
  const available = new Set(availableFields);
  const fields = VINTED_PRODUCT_FIELDS.map((field) => {
    const value = fieldValue(draft, field.key);
    const status = statusFor(field, value, available.has(field.key));
    return {
      key: field.key,
      group: field.group,
      label: field.label,
      status,
      value,
      displayValue: displayValue(field.key, value),
      reason: status === 'manual'
        ? (field.key === 'photos' ? 'Firefox requiere selección del usuario.' : 'La categoría todavía no tiene un mapeo inequívoco.')
        : status === 'pending'
          ? 'Falta un valor confirmado o el campo no está disponible.'
          : 'El campo y su valor están confirmados.',
    };
  });

  const count = (status) => fields.filter((field) => field.status === status).length;
  return {
    fields,
    summary: {
      safeCount: count('safe'),
      manualCount: count('manual'),
      pendingCount: count('pending'),
    },
    shipping: {
      packageSize: draft?.listing?.packageSize ?? null,
      buyerPays: draft?.listing?.buyerPaysShipping === true,
    },
    actions: [
      { key: 'review-draft', label: 'Editar borrador local' },
      { key: 'prepare-safe-fields', label: `Preparar ${count('safe')} campos seguros` },
      { key: 'stop', label: 'Detener integración' },
    ],
    deliveryBoundary: 'La publicación y el envío permanecen fuera de esta herramienta.',
  };
}
