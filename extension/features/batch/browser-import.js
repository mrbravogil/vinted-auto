import readXlsxFile from 'read-excel-file/browser';

const COLUMNS = [
  'row_id', 'image_path', 'short_description', 'generated_title', 'generated_description',
  'generated_attributes', 'user_override_title', 'user_override_description', 'status',
  'error_code', 'error_message', 'provider', 'model', 'prompt_version', 'created_at', 'updated_at',
];

export async function readBatchFile(file) {
  const workbook = await readXlsxFile(file);
  const rows = workbook?.[0]?.data ?? [];
  if (!rows.length) throw new Error('El Excel no contiene filas.');
  const headers = rows[0].map((value) => String(value ?? '').trim());
  if (!headers.includes('row_id') || !headers.includes('image_path')) {
    throw new Error('El Excel necesita las columnas row_id e image_path.');
  }
  return rows.slice(1).map((values) => {
    const raw = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']));
    return Object.fromEntries(COLUMNS.map((column) => [column, String(raw[column] ?? '').trim()]));
  }).filter((row) => row.row_id || row.image_path);
}
