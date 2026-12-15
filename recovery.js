// FloodFile recovery logic: pure functions over the household case and the
// curated jurisdiction pack. The page (app.js) and the agent actions
// (site-actions.js) both call these, so the manual journey and the assistant
// share one set of rules. No network, no storage, no DOM here.

const DAY = 86400000;
export function addDays(iso, days) {
  if (!iso) return null;
  const d = new Date(iso + 'T00:00:00Z');
  if (isNaN(d)) return null;
  return new Date(d.getTime() + days * DAY).toISOString().slice(0, 10);
}

export function matchPrograms(caseData, pack) {
  return pack.programs.map(p => {
    const missing = []; const reasons = [];
    let label = 'possible';
    for (const [field, allowed] of Object.entries(p.applies_when || {})) {
      const value = caseData[field];
      if (!value) { missing.push(field); reasons.push(`needs your ${field} answer`); }
      else if (!allowed.includes(value)) { label = 'missing'; reasons.push(`your ${field} answer (${value}) rules this out`); }
      else reasons.push(`your ${field} answer (${value}) fits`);
    }
    const anchorDate = caseData[p.deadline.anchor];
    if (!anchorDate) missing.push(p.deadline.anchor);
    const have = new Set((caseData.documents || []).map(d => d.toLowerCase()));
    const neededDocs = p.documents.filter(d =>
      ![...have].some(h => d.toLowerCase().includes(h) || h.includes(d.toLowerCase().split(' ')[0])));
    return {
      ...p,
      label: label === 'missing' ? 'missing' : (missing.length ? 'possible' : 'confirmed'),
      missing_info: [...new Set(missing)],
      due: addDays(anchorDate, p.deadline.offset_days),
      needed_documents: neededDocs,
      reasons,
      deadline_basis: anchorDate
        ? `${p.deadline.anchor.replace('_',' ')} ${anchorDate} + ${p.deadline.offset_days} days`
        : `needs the ${p.deadline.anchor.replace('_',' ')} date — no deadline guessed`,
      expired: !!(addDays(anchorDate, p.deadline.offset_days) &&
        addDays(anchorDate, p.deadline.offset_days) < new Date().toISOString().slice(0,10)),
    };
  }).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
}

export function buildSteps(caseData, programs) {
  const steps = [];
  for (const p of programs) {
    if (p.label === 'missing') continue; // answers rule this program out
    // Dependency resolution: a required document becomes an earlier task,
    // due before the program deadline it feeds.
    for (const doc of p.needed_documents.slice(0, 2)) {
      if (steps.some(x => x.title === `Gather: ${doc}`)) continue;
      const today = new Date().toISOString().slice(0, 10);
      const rawDue = [addDays(p.due, -7), caseData.flood_date].filter(Boolean).sort().pop() || p.due;
      steps.push({
        id: `${p.id}-doc-${steps.length}`,
        title: `Gather: ${doc}`,
        why: `${p.name} needs this before its deadline.`,
        due: rawDue && rawDue < today ? today : rawDue,
        source_url: p.source_url, verified_on: p.verified_on,
        program: p.name, done: false, selected: true,
      });
    }
    if (steps.some(x => x.title === p.next_step)) continue;
    steps.push({
      id: `${p.id}-act`,
      title: p.next_step,
      why: p.deadline.rule,
      due: p.due,
      source_url: p.source_url, verified_on: p.verified_on,
      program: p.name, done: false, selected: true,
    });
  }
  return steps.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
}

export function exportPlan(steps) {
  return steps.map(s =>
    `- [${s.done ? 'x' : ' '}] ${s.title}${s.due ? ` (by ${s.due})` : ''}` +
    `${s.source_url ? `\n  Source: ${s.source_url} (verified ${s.verified_on})` : ''}${s.note ? `\n  Evidence note: ${s.note}` : ''}`).join('\n');
}
