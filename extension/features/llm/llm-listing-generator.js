const text = (value) => String(value ?? '').trim();

const ALLOWED_ATTRIBUTES = new Set([
  'category', 'brand', 'size', 'widthCm', 'lengthCm', 'condition', 'color', 'material', 'price', 'packageSize',
]);

export function buildLlmRequest(row) {
  const request = {
    rowId: text(row.row_id),
    shortDescription: text(row.short_description),
    imageData: row.imageData ?? null,
    requestedFields: [...ALLOWED_ATTRIBUTES],
    instruction: 'Devuelve JSON estructurado. No inventes datos; usa missing_fields y warnings cuando no haya evidencia suficiente.',
  };
  return request;
}

function normalizeOutput(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { valid: false, error: 'La salida no es un objeto.' };
  if (typeof raw.title !== 'string' || typeof raw.description !== 'string') {
    return { valid: false, error: 'title y description deben ser texto.' };
  }
  if (!raw.attributes || typeof raw.attributes !== 'object' || Array.isArray(raw.attributes)) {
    return { valid: false, error: 'attributes debe ser un objeto.' };
  }
  const attributes = Object.fromEntries(Object.entries(raw.attributes).filter(([key]) => ALLOWED_ATTRIBUTES.has(key)));
  const unknownAttributes = Object.keys(raw.attributes).filter((key) => !ALLOWED_ATTRIBUTES.has(key));
  const missingFields = Array.isArray(raw.missing_fields) ? raw.missing_fields.map(text).filter(Boolean) : [];
  const warnings = Array.isArray(raw.warnings) ? raw.warnings.map(text).filter(Boolean) : [];
  if (unknownAttributes.length) warnings.push(`Atributos desconocidos ignorados: ${unknownAttributes.join(', ')}`);
  return {
    valid: true,
    value: {
      title: text(raw.title),
      description: text(raw.description),
      attributes,
      missing_fields: missingFields,
      warnings,
      model_metadata: raw.model_metadata ?? {},
      suggested: true,
    },
  };
}

export function validateLlmOutput(raw) {
  return normalizeOutput(raw);
}

function fallback(row) {
  const description = text(row.short_description);
  return {
    title: description || 'Producto pendiente de descripción',
    description,
    attributes: {},
    missing_fields: description ? [] : ['title', 'description'],
    warnings: ['llm-provider-not-configured'],
    model_metadata: { provider: 'deterministic-fallback', model: 'rules-v1' },
  };
}

export async function generateListing(row, { provider = null } = {}) {
  const request = buildLlmRequest(row);
  let raw;
  let source = 'fallback';
  try {
    if (provider) {
      raw = await provider.generate(request);
      source = 'llm';
    } else {
      raw = fallback(row);
    }
  } catch (error) {
    return { status: 'failed', output: null, error: { code: 'provider-error', message: error.message } };
  }

  const validated = validateLlmOutput(raw);
  if (!validated.valid) return { status: 'failed', output: null, error: { code: 'invalid-provider-output', message: validated.error } };
  const output = validated.value;
  const overrideTitle = text(row.user_override_title);
  const overrideDescription = text(row.user_override_description);
  if (overrideTitle) { output.title = overrideTitle; output.title_source = 'user_override'; }
  else output.title_source = source;
  if (overrideDescription) { output.description = overrideDescription; output.description_source = 'user_override'; }
  else output.description_source = source;
  return { status: 'generated', output };
}
