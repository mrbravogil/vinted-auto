import { createDraft, PACKAGE_SIZES, touchDraft } from '../lib/draft-contract.js';
import { createIndexedDbDraftBackend, DraftRepository } from '../lib/draft-repository.js';
import { createPhotoRecord, processPhoto } from '../features/photos/photo-pipeline.js';
import { buildListingSuggestions, formatPrice, reviewReadiness } from '../features/listing/listing-generator.js';
import { buildReviewModel } from '../features/review/review-mapping.js';
import { VINTED_PRODUCT_FIELDS } from '../fixtures/vinted-product-form.js';
import { readBatchFile } from '../features/batch/browser-import.bundle.js';

const elements = Object.fromEntries([...document.querySelectorAll('[id]')].map((element) => [element.id, element]));
const availableFields = VINTED_PRODUCT_FIELDS.map(({ key }) => key);
const fieldBindings = {
  title: ['listing', 'title'],
  description: ['listing', 'description'],
  category: ['listing', 'category'],
  brand: ['listing', 'brand'],
  size: ['listing', 'size'],
  condition: ['listing', 'condition'],
  color: ['listing', 'color'],
  material: ['listing', 'material'],
  price: ['listing', 'price'],
  'package-size': ['listing', 'packageSize'],
  defects: ['listing', 'defects'],
  'width-cm': ['listing', 'measurements', 'widthCm'],
  'length-cm': ['listing', 'measurements', 'lengthCm'],
  'garment-type': ['garmentType'],
};

let repository;
let currentDraft;
let activePhotoIndex = 0;
let previewUrl;

function setStatus(message) {
  elements['status-message'].textContent = message;
}

function setNested(target, path, value) {
  let cursor = target;
  for (const segment of path.slice(0, -1)) cursor = cursor[segment];
  cursor[path.at(-1)] = value;
}

function getNested(target, path) {
  return path.reduce((value, segment) => value?.[segment], target);
}

function inputValue(element, path) {
  const numeric = path.at(-1) === 'price' || path.at(-1).endsWith('Cm');
  if (!numeric) return element.value;
  return element.value === '' ? null : Number(element.value);
}

function populatePackageOptions() {
  for (const option of PACKAGE_SIZES) {
    const node = document.createElement('option');
    node.value = option.value;
    node.textContent = `${option.label}${option.recommended ? ' · recomendado' : ''}`;
    elements['package-size'].append(node);
  }
}

function syncFormFromDraft() {
  for (const [id, path] of Object.entries(fieldBindings)) {
    elements[id].value = getNested(currentDraft, path) ?? '';
  }
}

function syncDraftFromForm() {
  for (const [id, path] of Object.entries(fieldBindings)) {
    setNested(currentDraft, path, inputValue(elements[id], path));
  }
  currentDraft = touchDraft(currentDraft);
}

async function refreshDraftList(selectedId = currentDraft?.id) {
  const drafts = await repository.list();
  elements['draft-select'].replaceChildren();
  for (const draft of drafts) {
    const option = document.createElement('option');
    option.value = draft.id;
    option.textContent = draft.listing.title || draft.garmentType || 'Borrador sin título';
    elements['draft-select'].append(option);
  }
  if (selectedId) elements['draft-select'].value = selectedId;
}

async function saveDraft(message = 'Borrador guardado localmente.') {
  syncDraftFromForm();
  await repository.save(currentDraft);
  await refreshDraftList(currentDraft.id);
  setStatus(message);
  renderReview();
}

async function importBatchFile(file) {
  try {
    const rows = await readBatchFile(file);
    for (const row of rows) {
      const draft = createDraft({ id: `batch-${row.row_id}`, now: new Date().toISOString() });
      draft.status = row.status || 'awaiting-user-edit';
      draft.imagePath = row.image_path;
      draft.garmentType = '';
      draft.listing = {
        ...draft.listing,
        title: row.user_override_title || row.generated_title || '',
        description: row.user_override_description || row.generated_description || row.short_description || '',
      };
      await repository.save(draft);
    }
    await refreshDraftList(`batch-${rows[0]?.row_id}`);
    await loadDraft(`batch-${rows[0]?.row_id}`);
    setStatus(`${rows.length} filas importadas como borradores locales. Revisá las sugerencias antes de preparar Vinted.`);
  } catch (error) {
    setStatus(`No se pudo importar el Excel: ${error.message}`);
  }
}

async function createNewDraft() {
  currentDraft = createDraft();
  currentDraft.garmentType = '';
  await repository.save(currentDraft);
  await refreshDraftList(currentDraft.id);
  syncFormFromDraft();
  await renderPhoto();
  renderReview();
  setStatus('Nuevo borrador creado localmente.');
}

async function loadDraft(id) {
  currentDraft = await repository.get(id);
  activePhotoIndex = 0;
  syncFormFromDraft();
  await renderPhoto();
  renderReview();
  setStatus('Borrador cargado desde el almacenamiento local.');
}

function fitCanvas(bitmap) {
  const canvas = elements['photo-preview'];
  const maximumWidth = 720;
  const maximumHeight = 720;
  const ratio = Math.min(maximumWidth / bitmap.width, maximumHeight / bitmap.height, 1);
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  canvas.style.display = 'block';
  elements['photo-empty'].hidden = true;
}

function activePhotoBlob() {
  const photo = currentDraft?.photos?.[activePhotoIndex];
  if (!photo) return null;
  const approved = photo.variants.find(({ id }) => id === photo.approvedVariantId);
  return approved?.blob ?? photo.original.blob;
}

async function renderPhoto() {
  const blob = activePhotoBlob();
  elements['apply-photo'].disabled = !blob;
  if (!blob) {
    elements['photo-preview'].style.display = 'none';
    elements['photo-empty'].hidden = false;
    elements['photo-quality'].textContent = 'El original siempre se conserva.';
    return;
  }

  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(blob);
  const bitmap = await createImageBitmap(blob);
  fitCanvas(bitmap);
  bitmap.close?.();
  const photo = currentDraft.photos[activePhotoIndex];
  const approved = photo.variants.find(({ id }) => id === photo.approvedVariantId);
  elements['photo-quality'].textContent = approved
    ? qualityMessage(approved.quality)
    : `${photo.original.width} × ${photo.original.height}px · original sin modificar.`;
}

function qualityMessage(quality) {
  const warnings = quality.warnings.length ? `Avisos: ${quality.warnings.join(', ')}.` : 'Sin avisos automáticos.';
  return `${quality.width} × ${quality.height}px · luz ${quality.averageLuminance} · nitidez ${quality.sharpness}. ${warnings}`;
}

async function addPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const photo = createPhotoRecord({
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type,
    size: file.size,
    width: bitmap.width,
    height: bitmap.height,
    originalUrl: '',
  });
  bitmap.close?.();
  photo.original.blob = file;
  currentDraft.photos.push(photo);
  activePhotoIndex = currentDraft.photos.length - 1;
  await saveDraft('Fotografía original guardada localmente.');
  await renderPhoto();
}

async function applyPhotoTransforms() {
  const photo = currentDraft.photos[activePhotoIndex];
  if (!photo) return;
  const transforms = {
    rotation: Number(elements.rotation.value),
    exposure: Number(elements.exposure.value),
    contrast: Number(elements.contrast.value),
  };
  elements['apply-photo'].disabled = true;
  setStatus('Procesando una variante sin modificar el original…');
  try {
    const result = await processPhoto(photo.original.blob, transforms);
    const variant = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      blob: result.blob,
      width: result.width,
      height: result.height,
      transforms: result.transforms,
      quality: result.quality,
    };
    photo.variants.push(variant);
    photo.approvedVariantId = variant.id;
    await saveDraft('Variante creada y aprobada; el original permanece intacto.');
    await renderPhoto();
  } catch (error) {
    setStatus(`No se pudo procesar la fotografía: ${error.message}`);
  } finally {
    elements['apply-photo'].disabled = false;
  }
}

function generateCopy() {
  syncDraftFromForm();
  const suggestions = buildListingSuggestions(currentDraft, { garmentType: currentDraft.garmentType });
  if (suggestions.title.value) currentDraft.listing.title = suggestions.title.value;
  if (suggestions.description.value) currentDraft.listing.description = suggestions.description.value;
  currentDraft.suggestions = suggestions;
  syncFormFromDraft();
  renderReview();
  setStatus(suggestions.missingFields.length
    ? `Textos preparados sin inventar datos. Faltan: ${suggestions.missingFields.join(', ')}.`
    : 'Título y descripción preparados con los datos confirmados.');
}

function tagLabel(status) {
  return { safe: 'Se completará', manual: 'Revisión manual', pending: 'Pendiente' }[status];
}

function renderReview() {
  if (!currentDraft) return;
  syncDraftFromForm();
  const model = buildReviewModel(currentDraft, { availableFields });
  elements['review-fields'].replaceChildren();
  for (const field of model.fields) {
    const row = document.createElement('div');
    row.className = 'review-row';
    const content = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = field.label;
    const detail = document.createElement('small');
    detail.textContent = `${field.displayValue} · ${field.reason}`;
    const tag = document.createElement('span');
    tag.className = `tag ${field.status}`;
    tag.textContent = tagLabel(field.status);
    content.append(label, detail);
    row.append(content, tag);
    elements['review-fields'].append(row);
  }

  const readiness = reviewReadiness(currentDraft, { garmentType: currentDraft.garmentType });
  const packageLabel = model.shipping.packageSize
    ? PACKAGE_SIZES.find(({ value }) => value === model.shipping.packageSize)?.label
    : 'sin confirmar';
  const summaryTitle = document.createElement('strong');
  summaryTitle.textContent = `${model.summary.safeCount} campos seguros · ${model.summary.manualCount} manuales · ${model.summary.pendingCount} pendientes`;
  const readinessLine = document.createElement('span');
  readinessLine.textContent = readiness.ready
    ? 'La ficha local está lista para una revisión final.'
    : `${readiness.errors.length} validaciones siguen abiertas.`;
  const shippingLine = document.createElement('span');
  shippingLine.textContent = `Paquete: ${packageLabel} · ${model.shipping.buyerPays ? 'el comprador paga el envío' : 'condición de envío inválida'}.`;
  elements['review-summary'].replaceChildren(summaryTitle, document.createElement('br'), readinessLine, document.createElement('br'), shippingLine);
}

function bindEvents() {
  elements['new-draft'].addEventListener('click', createNewDraft);
  elements['batch-input'].addEventListener('change', (event) => {
    const [file] = event.target.files;
    if (file) importBatchFile(file);
    event.target.value = '';
  });
  elements['save-draft'].addEventListener('click', () => saveDraft());
  elements['draft-select'].addEventListener('change', (event) => loadDraft(event.target.value));
  elements['photo-input'].addEventListener('change', (event) => {
    const [file] = event.target.files;
    if (file) addPhoto(file);
    event.target.value = '';
  });
  elements['apply-photo'].addEventListener('click', applyPhotoTransforms);
  elements['generate-copy'].addEventListener('click', generateCopy);
  elements['refresh-review'].addEventListener('click', renderReview);
  elements.exposure.addEventListener('input', () => { elements['exposure-value'].value = Number(elements.exposure.value).toFixed(2); });
  elements.contrast.addEventListener('input', () => { elements['contrast-value'].value = Number(elements.contrast.value).toFixed(2); });
  for (const id of Object.keys(fieldBindings)) {
    elements[id].addEventListener('input', renderReview);
  }
}

async function start() {
  populatePackageOptions();
  bindEvents();
  const backend = await createIndexedDbDraftBackend();
  repository = new DraftRepository(backend);
  const drafts = await repository.list();
  if (!drafts.length) {
    await createNewDraft();
  } else {
    await refreshDraftList(drafts[0].id);
    await loadDraft(drafts[0].id);
  }
}

start().catch((error) => {
  setStatus(`No se pudo iniciar el almacenamiento local: ${error.message}`);
  console.error(error);
});
