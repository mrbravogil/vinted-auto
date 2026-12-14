import path from 'node:path';
import readXlsxFile from 'read-excel-file/node';

export const BATCH_SCHEMA_VERSION = 1;
export const BATCH_SHEET_NAME = 'products';

export const BATCH_COLUMNS = Object.freeze([
  'row_id', 'image_path', 'short_description', 'generated_title', 'generated_description',
  'generated_attributes', 'user_override_title', 'user_override_description', 'status',
  'error_code', 'error_message', 'provider', 'model', 'prompt_version', 'created_at', 'updated_at',
]);

const CONTROLLED_STATUSES = new Set([
  'pending', 'validating', 'ready-for-generation', 'generating', 'generated', 'awaiting-user-edit',
  'approved-for-vinted', 'preparing-vinted', 'prepared-for-review', 'saved-draft-unverified',
  'completed', 'failed', 'cancelled', 'blocked-human',
]);

const clean = (value) => String(value ?? '').trim();

function safeRelativeImagePath(value) {
  const normalized = clean(value).replaceAll('\\', '/');
  if (!normalized || path.posix.isAbsolute(normalized) || normalized.split('/').includes('..')) return null;
  return normalized;
}

function defaultRow(row) {
  const now = new Date().toISOString();
  return {
    row_id: clean(row.row_id), image_path: clean(row.image_path), short_description: clean(row.short_description),
    generated_title: clean(row.generated_title), generated_description: clean(row.generated_description),
    generated_attributes: clean(row.generated_attributes), user_override_title: clean(row.user_override_title),
    user_override_description: clean(row.user_override_description), status: clean(row.status) || 'pending',
    error_code: clean(row.error_code), error_message: clean(row.error_message), provider: clean(row.provider),
    model: clean(row.model), prompt_version: clean(row.prompt_version), created_at: clean(row.created_at) || now,
    updated_at: clean(row.updated_at) || now,
  };
}

export function validateBatchRow(input, { imageRoot } = {}) {
  const row = defaultRow(input);
  const errors = [];
  if (!row.row_id) errors.push({ field: 'row_id', code: 'required', message: 'row_id es obligatorio.' });
  if (row.row_id && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(row.row_id)) {
    errors.push({ field: 'row_id', code: 'invalid', message: 'row_id contiene caracteres no permitidos.' });
  }
  const imagePath = safeRelativeImagePath(row.image_path);
  if (!imagePath) errors.push({ field: 'image_path', code: 'invalid', message: 'image_path debe ser relativo y estar bajo la raíz autorizada.' });
  else if (!imageRoot) errors.push({ field: 'image_path', code: 'root-required', message: 'La raíz de imágenes debe autorizarse explícitamente.' });
  if (row.status && !CONTROLLED_STATUSES.has(row.status)) errors.push({ field: 'status', code: 'invalid', message: 'status no pertenece al contrato de estados.' });
  return { valid: errors.length === 0, errors, row: { ...row, image_path: imagePath ?? row.image_path } };
}

function xmlEscape(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function columnName(index) {
  let value = index + 1;
  let result = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    value = Math.floor((value - 1) / 26);
  }
  return result;
}

function worksheetXml(rows, columns = BATCH_COLUMNS) {
  const allRows = [columns, ...rows.map((row) => columns.map((column) => row[column] ?? ''))];
  const body = allRows.map((values, rowIndex) => {
    const cells = values.map((value, columnIndex) => {
      const address = `${columnName(columnIndex)}${rowIndex + 1}`;
      return `<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(value)}</t></is></c>`;
    }).join('');
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join('');
  const end = `${columnName(columns.length - 1)}${allRows.length}`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:${end}"/><sheetData>${body}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStored(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const [name, content] of files) {
    const nameBuffer = Buffer.from(name);
    const data = Buffer.from(content);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0, 6);
    header.writeUInt16LE(0, 8);
    header.writeUInt16LE(0, 10);
    header.writeUInt16LE(0, 12);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(data.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(nameBuffer.length, 26);
    header.writeUInt16LE(0, 28);
    localParts.push(header, nameBuffer, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc32(data), 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuffer);
    offset += header.length + nameBuffer.length + data.length;
  }
  const centralDirectory = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4); end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralDirectory.length, 12); end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, centralDirectory, end]);
}

export function exportBatchWorkbook(rows) {
  const normalized = rows.map(defaultRow);
  const extraColumns = [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((column) => !BATCH_COLUMNS.includes(column));
  const columns = [...BATCH_COLUMNS, ...extraColumns];
  const worksheet = worksheetXml(rows.map((row) => ({ ...defaultRow(row), ...row })), columns);
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="products" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', worksheet],
  ];
  return zipStored(files);
}

export async function importBatchWorkbook(input, { imageRoot } = {}) {
  const workbook = await readXlsxFile(input);
  const rowsFromSheet = workbook?.[0]?.data ?? [];
  if (!rowsFromSheet.length) return { schemaVersion: BATCH_SCHEMA_VERSION, rows: [], errors: [{ code: 'sheet-missing', message: 'No hay una hoja de productos.' }], warnings: [] };
  const headers = rowsFromSheet[0].map((header) => String(header ?? '').trim());
  const warnings = headers.filter((header) => !BATCH_COLUMNS.includes(header)).map((column) => ({ column, message: 'Columna desconocida conservada fuera del contrato.' }));
  const rows = [];
  const errors = [];
  for (const [index, values] of rowsFromSheet.slice(1).entries()) {
    const raw = Object.fromEntries(headers.map((header, column) => [header, values[column] ?? '']));
    const result = validateBatchRow(raw, { imageRoot });
    if (!result.valid) errors.push(...result.errors.map((error) => ({ ...error, row: index + 2, row_id: result.row.row_id })));
    rows.push(result.row);
  }
  return { schemaVersion: BATCH_SCHEMA_VERSION, rows, errors, warnings };
}
