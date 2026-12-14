import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const photoPath = process.argv[2];
if (!photoPath) {
  console.error('Uso: node scripts/verify-photo.mjs <ruta-de-foto>');
  process.exit(2);
}

await stat(photoPath);
const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const extensionRoot = path.join(repositoryRoot, 'extension');
const mimeTypes = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const relative = pathname === '/' ? 'workbench/index.html' : pathname.replace(/^\//, '');
    const target = path.resolve(extensionRoot, relative);
    if (!target.startsWith(`${extensionRoot}${path.sep}`)) throw new Error('Invalid path');
    const content = await readFile(target);
    response.writeHead(200, { 'content-type': mimeTypes[path.extname(target)] ?? 'application/octet-stream' });
    response.end(content);
  } catch {
    response.writeHead(404);
    response.end('Not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(`http://127.0.0.1:${port}/workbench/index.html`);
  await page.setInputFiles('#photo-input', photoPath);
  await page.waitForFunction(() => !document.querySelector('#apply-photo').disabled);

  const values = {
    'garment-type': 'Camiseta a rayas',
    category: 'Camisetas',
    brand: 'Sin marca',
    size: 'M',
    condition: 'Muy buen estado',
    color: 'Blanco y negro',
    material: 'Algodón',
    'width-cm': '48',
    'length-cm': '61',
    price: '18',
    defects: 'Sin defectos visibles',
  };
  for (const [id, value] of Object.entries(values)) await page.fill(`#${id}`, value);
  await page.selectOption('#package-size', 'small');
  await page.click('#generate-copy');
  await page.click('#apply-photo');
  await page.waitForFunction(() => document.querySelector('#photo-quality').textContent.includes('nitidez'));
  await page.click('#save-draft');

  const result = {
    title: await page.inputValue('#title'),
    photoQuality: await page.textContent('#photo-quality'),
    reviewSummary: (await page.textContent('#review-summary')).replace(/\s+/g, ' ').trim(),
    status: await page.textContent('#status-message'),
  };
  console.log(JSON.stringify(result, null, 2));

  if (!result.reviewSummary.includes('11 campos seguros') || !result.reviewSummary.includes('0 pendientes')) {
    throw new Error('La revisión local no quedó completa.');
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
