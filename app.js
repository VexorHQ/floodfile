import { matchPrograms, buildSteps, exportPlan } from './recovery.js';

const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('floodfile:' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('floodfile:' + k, JSON.stringify(v)); },
  del(k) { localStorage.removeItem('floodfile:' + k); },
};

const _c=store.get('case',{}),_s=store.get('steps',[]);
const state = { case: (_c&&typeof _c==='object'&&!Array.isArray(_c))?_c:{}, steps: Array.isArray(_s)?_s.filter(x=>x&&x.id&&x.title):[], pack: null, packId: ['us-federal','us-florida','us-texas'].includes(store.get('packId'))?store.get('packId'):'us-federal' };
const trace = [];

const CHIPS = {
  urgentChips: ['urgent', ['A place to sleep', 'Food and water', 'Insurance claim', 'Money for repairs', 'Replacing belongings']],
  housingChips: ['housing', [['owner', 'I own'], ['renter', 'I rent']]],
  insuranceChips: ['insurance', [['nfip', 'NFIP flood policy'], ['other', 'Other insurance'], ['none', 'No insurance'], ['unsure', 'Not sure']]],
};
for (const [id, [field, options]] of Object.entries(CHIPS)) {
  const box = document.getElementById(id);
  for (const opt of options) {
    const [value, label] = Array.isArray(opt) ? opt : [opt, opt];
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = label;
    b.setAttribute('aria-pressed', state.case[field] === value);
    b.onclick = () => {
      state.case[field] = state.case[field] === value ? '' : value;
      [...box.children].forEach(c => c.setAttribute('aria-pressed', c === b && state.case[field] === value));
      $('#moreFields').hidden = false;
      save();
      if (state.steps.length) buildPlan(); // changed answer updates the plan live
    };
    box.append(b);
  }
}

function save() { store.set('case', state.case); store.set('steps', state.steps); store.set('packId', state.packId); }
function esc(s) { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function fmtDate(iso) {
  if (!iso) return 'date needed';
  return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

async function ensurePack() {
  if (!state.pack) {
    const r = await fetch(`packs/${state.packId}.json`);
    if (!r.ok) throw new Error('pack load failed: ' + r.status);
    state.pack = await r.json();
  }
  return state.pack;
}
function packError(err){ console.error(err); const n=$('#intakeNote'); if(n) n.textContent='Could not load the aid pack. Check your connection and try again.'; $('#intake').hidden=false; }

async function boot() {
  const sel = $('#packSelect');
  if (sel) { sel.value = state.packId; sel.onchange = async () => { state.packId = sel.value; state.pack = null; save(); await ensurePack(); if (state.steps.length) buildPlan(); }; }
  await ensurePack();
  const form = $('#intakeForm');
  for (const k of ['location', 'flood_date', 'declaration_date', 'damage']) {
    if (state.case[k]) form.elements[k].value = state.case[k];
  }
  if (state.case.documents) form.elements.documents.value = state.case.documents.join('\n');
  if (state.steps.length) { $('#intake').hidden = false; $('#moreFields').hidden = false; buildPlan(false); }
}

// The no-key journey: the same three narrow agents, run deterministically in
// this browser over the curated pack. The chat assistant below runs the same
// network through the official browser runtime with the visitor's own key.
async function buildPlan(announce = true) {
  try { await ensurePack(); } catch(e){ packError(e); return; }
  trace.length = 0;
  const c = state.case;
  const missing = ['location', 'housing', 'insurance', 'flood_date'].filter(k => !c[k]);
  trace.push({ from: 'recovery_desk', to: 'intake_agent',
    did: `Structured the case${c.location ? ' for ' + c.location : ''}`,
    used: 'your answers on this page',
    recommends: missing.length ? `still missing: ${missing.join(', ')}` : 'case is complete enough to match programs' });
  const programs = matchPrograms(c, state.pack);
  trace.push({ from: 'recovery_desk', to: 'aid_deadlines_agent',
    did: `Matched ${programs.length} programs in the ${state.pack.jurisdiction} pack`,
    used: `curated sources, verified ${state.pack.verified_on}`,
    recommends: 'labels show confirmed / possible / missing information — nothing is promised' });
  const fresh = buildSteps(c, programs);
  trace.push({ from: 'recovery_desk', to: 'checklist_agent',
    did: `Built ${fresh.length} steps; required documents became earlier tasks`,
    used: 'program deadlines and dependencies',
    recommends: 'you approve every step — edit or reject any of them' });
  // Keep the household's own edits/done marks across rebuilds.
  const prior = new Map(state.steps.map(s => [s.id, s]));
  state.steps = fresh.map(s => ({ ...s, done: prior.get(s.id)?.done || false, selected: prior.get(s.id)?.selected ?? true, note: prior.get(s.id)?.note || '' }))
    .concat(state.steps.filter(s => s.id.startsWith('own-')));
  save();
  render({ ...c }, programs);
  if (announce) $('#plan').scrollIntoView({ behavior: 'smooth' });
}

function render(caseData, programs) {
  $('#plan').hidden = false;
  $('#planSummary').textContent =
    `${caseData.location || 'Your household'} · most urgent: ${caseData.urgent || 'not set yet'} · ` +
    `pack: ${state.pack.jurisdiction}, verified ${fmtDate(state.pack.verified_on)}`;
  renderNext();
  $('#programs').innerHTML = programs.map(p => `
    <article class="program">
      <h4>${esc(p.name)}<span class="tag ${p.label}">${p.label === 'missing' ? 'doesn\'t fit your answers' : p.label === 'confirmed' ? 'confirmed match' : 'possible eligibility'}</span></h4>
      <p>${esc(p.summary)}</p>
      <p class="deadline">${esc(p.deadline.label)}: ${p.due ? 'by ' + fmtDate(p.due) : 'date needed'}${p.expired ? ' <span class="tag missing">date passed — check the source for exceptions</span>' : ''}</p>
      <p class="meta">Why: ${esc((p.reasons||[]).join('; '))}. Deadline basis: ${esc(p.deadline_basis||p.deadline.rule)}.</p>
      <p class="meta">${esc(p.deadline.rule)}${p.missing_info.length ? ` · Still needed: ${esc(p.missing_info.join(', '))}` : ''}</p>
      <p class="meta">Source: <a href="${esc(p.source_url)}" rel="noopener">${esc(new URL(p.source_url).hostname)}</a> · verified ${fmtDate(p.verified_on)}</p>
    </article>`).join('');
  renderSteps(); renderTrace();
}

function renderNext(){
  const next3 = state.steps.filter(s => !s.done).slice(0, 3);
  const el = $('#nextAction'); if(!el) return;
  el.innerHTML = next3.length ? `<div class="next"><p class="sample-tag">Do these next</p>
    <ol class="next3">${next3.map(n => `<li><strong>${esc(n.title)}</strong>
    <div class="meta">By ${fmtDate(n.due)} · ${esc(n.program || 'Your step')} ·
    ${n.source_url ? `<a href="${esc(n.source_url)}" rel="noopener">official source</a> (verified ${fmtDate(n.verified_on)})` : 'your own step'}</div></li>`).join('')}</ol></div>`
    : `<div class="next"><p><strong>All steps done, or none match yet.</strong> If nothing matched, that means no program in this pack fits your answers so far — not that no help exists. Try the other jurisdiction pack above, or call FEMA's helpline 1-800-621-3362.</p></div>`;
}
function renderSteps() {
  $('#checklist').innerHTML = state.steps.map((s, i) => `
    <li class="${s.done ? 'done' : ''}">
      <div class="grow">
        <span class="title"><strong>${esc(s.title)}</strong></span>
        <div class="meta">By ${fmtDate(s.due)} · ${esc(s.program || 'Your step')}${s.why ? ' · ' + esc(s.why) : ''}
        ${s.source_url ? ` · <a href="${esc(s.source_url)}" rel="noopener">source</a>` : ''}</div>
        <label class="share-lab"><input type="checkbox" data-i="${i}" data-k="selected" ${s.selected ? 'checked' : ''} style="width:auto"> include in share</label>
        <label class="meta done-lab"><input type="checkbox" data-i="${i}" data-k="done" ${s.done ? 'checked' : ''} style="width:auto"> done</label>
        <input class="note" data-note="${i}" value="${esc(s.note||'')}" placeholder="Evidence note — photo, receipt, who you called…" aria-label="Evidence note for this step">
      </div>
      <button data-del="${i}" aria-label="Reject this step">reject</button>
    </li>`).join('') || '<li class="hint">No steps yet.</li>';
  $('#checklist').querySelectorAll('input[type=checkbox]').forEach(cb => cb.onchange = () => {
    state.steps[+cb.dataset.i][cb.dataset.k] = cb.checked; save(); renderSteps(); renderNext();
  });
  $('#checklist').querySelectorAll('[data-note]').forEach(n => n.onchange = () => { state.steps[+n.dataset.note].note = n.value.trim(); save(); });
  const doneN = state.steps.filter(x=>x.done).length;
  const prog = $('#progress'); if (prog) prog.innerHTML = state.steps.length ? `<div class="prog" role="progressbar" aria-valuenow="${doneN}" aria-valuemax="${state.steps.length}" aria-label="Checklist progress"><span style="width:${Math.round(doneN/state.steps.length*100)}%"></span></div><p class="meta">${doneN} of ${state.steps.length} steps done — progress stays in this browser.</p>` : '';
  $('#checklist').querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    state.steps.splice(+b.dataset.del, 1); save(); renderSteps(); renderNext();
  });
}

function renderTrace() {
  $('#trace').innerHTML = trace.map(t =>
    `<li><b>${esc(t.from)}</b> → <b>${esc(t.to)}</b>: ${esc(t.did)}.<br>
     <span class="meta">Used: ${esc(t.used)}. Recommends: ${esc(t.recommends)}.</span></li>`).join('')
    || '<li class="hint">Run a plan and the handoffs will appear here.</li>';
}

$('#newStep').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('#addStepBtn').click();}});
document.getElementById('navPlan')?.addEventListener('click',e=>{ if($('#plan').hidden){ e.preventDefault(); $('#intake').hidden=false; $('#intake').scrollIntoView({behavior:'smooth'}); }});
if(store.get('share')) $('#revokeBtn').hidden=false;
$('#startBtn').onclick = () => { $('#intake').hidden = false; $('#intake').scrollIntoView({ behavior: 'smooth' }); };
$('#exampleBtn').onclick = () => {
  const today = new Date(); const iso = d => d.toISOString().slice(0, 10);
  state.case = {
    location: 'Brevard County, Florida (example)', urgent: 'Insurance claim', housing: 'owner',
    insurance: 'nfip', flood_date: iso(new Date(today - 1 * 86400000)),
    declaration_date: iso(new Date(today)),
    damage: 'Kitchen and living room flooded; fridge, sofa, and flooring lost.',
    documents: ['Photos of damage'],
  };
  state.steps = []; state.packId='us-florida'; state.pack=null; const _sel=$('#packSelect'); if(_sel)_sel.value='us-florida'; save();
  $('#intake').hidden = false; $('#moreFields').hidden = false;
  const form = $('#intakeForm');
  for (const k of ['location', 'flood_date', 'declaration_date', 'damage']) form.elements[k].value = state.case[k];
  form.elements.documents.value = state.case.documents.join('\n');
  document.querySelectorAll('.chip').forEach(ch => ch.setAttribute('aria-pressed',
    Object.values(state.case).includes(ch.textContent) ||
    (ch.textContent === 'I own' && state.case.housing === 'owner') ||
    (ch.textContent === 'NFIP flood policy' && state.case.insurance === 'nfip')));
  buildPlan();
};

$('#intakeForm').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  Object.assign(state.case, {
    location: f.location.value.trim(), flood_date: f.flood_date.value,
    declaration_date: f.declaration_date.value, damage: f.damage.value.trim(),
    documents: f.documents.value.split('\n').map(s => s.trim()).filter(Boolean),
  });
  const today=new Date().toISOString().slice(0,10);
  const note=$('#intakeNote');
  if(state.case.flood_date && state.case.flood_date>today){ note.textContent='Flood date is in the future — check it before building.'; return; }
  if(state.case.declaration_date && state.case.flood_date && state.case.declaration_date<state.case.flood_date){ note.textContent='Declaration date is before the flood date — deadlines use the declaration date, so double-check it.'; }
  else note.textContent='';
  save(); buildPlan();
};

$('#addStepBtn').onclick = () => {
  const title = $('#newStep').value.trim();
  if (!title) return;
  state.steps.push({ id: 'own-' + Date.now(), title, due: null, program: 'Your step', done: false, selected: true });
  $('#newStep').value = ''; save(); renderSteps(); renderNext();
};

$('#shareBtn').onclick = () => {
  const selected = state.steps.filter(s => s.selected);
  if (!selected.length) { $('#shareOut').hidden = false; $('#shareOut').textContent = 'Tick at least one step first.'; return; }
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify({ location: state.case.location, steps: selected }))));
  const link = `${location.origin}${location.pathname}#share=${payload}`;
  store.set('share', link);
  $('#shareOut').hidden = false;
  $('#shareOut').innerHTML = `Share link (selected steps only, stored in the link itself):<br><a href="${esc(link)}">${esc(link)}</a><br><button class="btn" id="copyShare" type="button">Copy link</button>`;
  document.querySelector('#copyShare').onclick=async e=>{try{await navigator.clipboard.writeText(link);e.target.textContent='Copied';}catch{e.target.textContent='Copy failed — long-press the link';}};
  $('#revokeBtn').hidden = false;
};
$('#revokeBtn').onclick = () => {
  store.del('share');
  $('#shareOut').hidden = false;
  $('#shareOut').textContent = 'Share revoked in this browser. Links already sent still contain their copy — send a fresh one if plans change.';
  $('#revokeBtn').hidden = true;
};
const printBtn = $('#printBtn'); if (printBtn) printBtn.onclick = () => window.print();
$('#exportBtn').onclick = async () => {
  const md = `# FloodFile recovery plan\n${state.case.location || ''}\n\n` +
    exportPlan(state.steps) +
    `\n\nEvery action has a source, a deadline, and a next step. Confirm deadlines on official sources.`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
  a.download = 'floodfile-plan.md'; document.body.append(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
};

// A shared link renders its selected steps read-only.
if (typeof location !== 'undefined' && location.hash.startsWith('#share=')) {
  try {
    const data = JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(7)))));
    state.steps = data.steps; state.case = { location: data.location };
    boot().catch(packError).then(() => { $('#intake').hidden = true; render(state.case, []); ['shareBtn','addStepBtn','newStep'].forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=true;}); document.querySelectorAll('#checklist [data-del],#checklist input').forEach(el=>el.disabled=true); $('#planSummary').textContent = 'Shared plan (selected steps only) · ' + (data.location || ''); });
  } catch { boot().catch(packError); }
} else boot().catch(packError);

/**
 * The page object the agent actions wrap (site-actions.js) and site.js reads.
 * Same operations the buttons above call; read-only, so the assistant can
 * answer from the real case without changing the household's plan.
 */
export class App {
  static page = {
    async getCaseState() {
      await ensurePack();
      return { case: { ...state.case }, steps: state.steps.map(s => ({ ...s })),
               pack: { jurisdiction: state.pack.jurisdiction, verified_on: state.pack.verified_on } };
    },
    async listAidPrograms() {
      await ensurePack();
      return matchPrograms(state.case, state.pack);
    },
    async buildChecklist() {
      await ensurePack();
      return buildSteps(state.case, matchPrograms(state.case, state.pack));
    },
    exportPlan() {
      return { markdown: exportPlan(state.steps) };
    },
  };
}

// Evidence section: measured self-test results, labeled as what they are.
fetch('evidence.json').then(r => r.json()).then(ev => {
  const el = $('#evidenceOut'); if (!el) return;
  el.innerHTML = ev.cases.map(r => `<article class="program">
    <h4>${esc(r.case)}</h4>
    <p>${r.answers_needed} answers → a plan in under a second of computation:
    ${r.programs_matched} programs checked (${r.confirmed} confirmed match, ${r.possible} possible),
    ${r.steps} checklist steps, ${r.steps_with_source}/${r.steps} with an official source,
    ${r.steps_with_deadline}/${r.steps} with a deadline.</p>
    <p class="meta">First step: ${esc(r.first_step || '—')}${r.first_due ? ' (by ' + fmtDate(r.first_due) + ')' : ''}</p>
  </article>`).join('') +
  `<p class="meta">${esc(ev.method)} Packs: ${ev.packs.map(p => `${esc(p.jurisdiction)} — ${p.programs} programs, verified ${fmtDate(p.verified_on)}`).join(' · ')}.</p>`;
}).catch(() => { const el = $('#evidenceOut'); if (el) el.innerHTML = '<p class="hint">Evidence file not loaded; see EVIDENCE.md.</p>'; });
