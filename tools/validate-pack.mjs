import { readFileSync } from 'node:fs';
const file = process.argv[2];
if (!file) { console.error('usage: node tools/validate-pack.mjs packs/<region>.json'); process.exit(2); }
const pack = JSON.parse(readFileSync(file, 'utf8'));
const errors = [];
for (const k of ['pack_id','jurisdiction','version','verified_on','programs'])
  if (!pack[k]) errors.push(`missing ${k}`);
const ids = new Set();
for (const p of pack.programs || []) {
  for (const k of ['id','name','provider','summary','source_url','verified_on','deadline','documents','next_step'])
    if (!p[k]) errors.push(`${p.id || '?'}: missing ${k}`);
  if (ids.has(p.id)) errors.push(`duplicate id ${p.id}`); ids.add(p.id);
  if (p.source_url && !/^https:\/\//.test(p.source_url)) errors.push(`${p.id}: source_url must be https`);
  if (p.deadline && !['flood_date','declaration_date'].includes(p.deadline.anchor))
    errors.push(`${p.id}: bad deadline anchor`);
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK: ${pack.pack_id} — ${pack.programs.length} programs, verified ${pack.verified_on}`);
