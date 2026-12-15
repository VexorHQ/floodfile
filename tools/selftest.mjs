// Usability self-test (automated, NOT real users): runs four synthetic
// household cases through the exact logic the page uses and measures
// time-to-plan, sourced-step coverage, and deadline coverage.
// Run: node tools/selftest.mjs  -> writes evidence.json + prints a table.
import { readFileSync, writeFileSync } from 'node:fs';
import { matchPrograms, buildSteps } from '../recovery.js';

const packs = ['us-federal', 'us-florida', 'us-texas'].map(id =>
  JSON.parse(readFileSync(new URL(`../packs/${id}.json`, import.meta.url))));
const florida = packs[1];
const texas = packs[2];

const cases = [
  { name: 'Owner with NFIP, Brevard example', pack: florida, answers: 7,
    case: { location: 'Brevard County, Florida', urgent: 'Insurance claim', housing: 'owner',
      insurance: 'nfip', flood_date: '2026-11-16', declaration_date: '2026-11-27', documents: ['Photos of damage'] } },
  { name: 'Renter, no insurance', pack: florida, answers: 6,
    case: { location: 'Palm Bay, Florida', urgent: 'A place to sleep', housing: 'renter',
      insurance: 'none', flood_date: '2026-11-16', declaration_date: '2026-11-27', documents: [] } },
  { name: 'Texas owner, no insurance', pack: texas, answers: 6,
    case: { location: 'Galveston County, Texas', urgent: 'Money for repairs', housing: 'owner',
      insurance: 'none', flood_date: '2026-11-16', declaration_date: '2026-11-27', documents: [] } },
  { name: 'Unsure, no declaration date yet', pack: packs[0], answers: 4,
    case: { location: 'Cocoa, Florida', urgent: 'Money for repairs', housing: 'owner',
      insurance: 'unsure', flood_date: '2026-11-16', documents: [] } },
];

const results = cases.map(({ name, pack, answers, case: c }) => {
  const t0 = performance.now();
  const programs = matchPrograms(c, pack);
  const steps = buildSteps(c, programs);
  const ms = performance.now() - t0;
  return {
    case: name, pack: pack.pack_id, answers_needed: answers,
    plan_ms: Math.round(ms * 10) / 10,
    programs_matched: programs.length,
    confirmed: programs.filter(p => p.label === 'confirmed').length,
    possible: programs.filter(p => p.label === 'possible').length,
    steps: steps.length,
    steps_with_source: steps.filter(s => s.source_url).length,
    steps_with_deadline: steps.filter(s => s.due).length,
    first_step: steps[0]?.title ?? null, first_due: steps[0]?.due ?? null,
  };
});

const evidence = {
  generated_on: new Date().toISOString().slice(0, 10),
  method: 'Automated self-test of the shipped matching/checklist logic on synthetic cases. Not a user study; no real households were tested.',
  packs: packs.map(p => ({ pack_id: p.pack_id, jurisdiction: p.jurisdiction,
    programs: p.programs.length, verified_on: p.verified_on,
    all_sourced: p.programs.every(x => x.source_url && x.verified_on) })),
  cases: results,
};
writeFileSync(new URL('../evidence.json', import.meta.url), JSON.stringify(evidence, null, 1));
for (const r of results)
  console.log(`${r.case}: ${r.answers_needed} answers -> plan in ${r.plan_ms}ms, ` +
    `${r.programs_matched} programs (${r.confirmed} confirmed/${r.possible} possible), ` +
    `${r.steps} steps, ${r.steps_with_source}/${r.steps} sourced, ${r.steps_with_deadline}/${r.steps} with deadline`);
console.log('wrote evidence.json');
