import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const skillUrl = new URL('../skills/vinted-batch-preparer/SKILL.md', import.meta.url);

test('batch skill has canonical traceability and safety gates', async () => {
  const skill = await readFile(skillUrl, 'utf8');

  assert.match(skill, /^---\nname: vinted-batch-preparer/m);
  assert.match(skill, /Plan de origen:.*docs\/implementations\/vinted-batch-excel\/plan\.md/);
  assert.match(skill, /dry-run/);
  assert.match(skill, /No pulses `Publicar`/);
  assert.match(skill, /prepared-for-review/);
  assert.match(skill, /confirmación humana/);
  assert.doesNotMatch(skill, /cookies.*leer|leer.*cookies/i);
});
