export const VINTED_PRODUCT_FIELDS = Object.freeze([
  { key: 'photos', group: 'photos', label: 'Fotos', automation: 'manual-file-selection' },
  { key: 'title', group: 'information', label: 'Título', automation: 'safe' },
  { key: 'description', group: 'information', label: 'Descripción', optional: true, automation: 'safe' },
  { key: 'category', group: 'details', label: 'Categoría', automation: 'manual-until-mapped' },
  { key: 'brand', group: 'details', label: 'Marca', automation: 'safe' },
  { key: 'size', group: 'details', label: 'Talla', automation: 'safe' },
  { key: 'widthCm', group: 'details', label: 'Medida 1', unit: 'cm', recommended: true, automation: 'safe' },
  { key: 'lengthCm', group: 'details', label: 'Medida 2', unit: 'cm', recommended: true, automation: 'safe' },
  { key: 'condition', group: 'details', label: 'Estado', automation: 'safe' },
  { key: 'color', group: 'details', label: 'Color', automation: 'safe' },
  { key: 'material', group: 'details', label: 'Material', recommended: true, automation: 'safe' },
  { key: 'price', group: 'price', label: 'Precio', automation: 'safe' },
  { key: 'packageSize', group: 'shipping', label: 'Tamaño del paquete', automation: 'safe' },
]);

export const VINTED_FORM_GROUPS = Object.freeze([
  { key: 'photos', label: 'Fotos' },
  { key: 'information', label: 'Información sobre el artículo' },
  { key: 'details', label: 'Detalles del artículo' },
  { key: 'price', label: 'Precio' },
  { key: 'shipping', label: 'Envío' },
]);
