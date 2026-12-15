// FloodFile recovery modules — local-first, no uploads. Photos stay as
// in-browser previews + file names; nothing leaves this device.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('floodfile:' + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem('floodfile:' + k, JSON.stringify(v)); },
};
const money = n => '$' + Math.round(n).toLocaleString('en-US');

// --- Damage inventory -------------------------------------------------
let inventory = store.get('inventory', []);
function renderInventory() {
  const total = inventory.reduce((a, i) => a + (+i.value || 0), 0);
  $('#invList').innerHTML = inventory.map((i, x) => `<li><div class="grow"><strong>${esc(i.item)}</strong>
    <div class="meta">${esc(i.room)} · ${esc(i.condition)}${i.photo ? ' · photo: ' + esc(i.photo) : ' · no photo yet'}</div></div>
    <strong>${money(i.value)}</strong><button data-inv-del="${x}" aria-label="Remove item">remove</button></li>`).join('')
    || '<li class="hint">No items yet. Photograph everything before you throw it away.</li>';
  $('#invTotal').textContent = inventory.length
    ? `${inventory.length} items · estimated replacement value ${money(total)} · ${inventory.filter(i=>i.photo).length} with photos`
    : '';
  document.querySelectorAll('[data-inv-del]').forEach(b => b.onclick = () => { inventory.splice(+b.dataset.invDel, 1); store.set('inventory', inventory); renderInventory(); renderDashboard(); });
}
$('#invAdd')?.addEventListener('click', () => {
  const item = $('#invItem').value.trim(); if (!item) return;
  inventory.push({ item, room: $('#invRoom').value.trim() || 'Unspecified room',
    condition: $('#invCond').value, value: Math.max(0, +$('#invValue').value || 0),
    photo: $('#invPhoto').files?.[0]?.name || '' });
  store.set('inventory', inventory);
  $('#invItem').value = ''; $('#invValue').value = ''; $('#invPhoto').value = '';
  renderInventory(); renderDashboard();
});

// --- Document vault ----------------------------------------------------
const DOCS = ['Government photo ID','Proof you live at the address (utility bill / lease)',
  'Insurance policy declarations page','Photos or video of damage','Receipts for emergency spending',
  'Bank details for direct deposit','Mortgage or landlord contact','Social Security cards for household'];
let docs = store.get('docs', {});
function renderDocs() {
  $('#docList').innerHTML = DOCS.map((d, i) => `<li><label class="done-lab"><input type="checkbox" data-doc="${i}" ${docs[d]?'checked':''} style="width:auto"> ${esc(d)}</label>
    ${docs[d] ? '<span class="tag confirmed">have it</span>' : '<span class="tag missing">missing</span>'}</li>`).join('');
  const have = DOCS.filter(d => docs[d]).length;
  $('#docSummary').textContent = `${have} of ${DOCS.length} documents ready.` +
    (have < DOCS.length ? ` Missing: ${DOCS.filter(d=>!docs[d]).join('; ')}.` : ' Vault complete.');
  document.querySelectorAll('[data-doc]').forEach(c => c.onchange = () => { docs[DOCS[+c.dataset.doc]] = c.checked; store.set('docs', docs); renderDocs(); renderDashboard(); });
}

// --- Eligibility simulator ---------------------------------------------
function simulate() {
  const own = $('#simHousing').value, ins = $('#simInsurance').value,
        declared = $('#simDeclared').checked, income = Math.max(0, +$('#simIncome').value || 0);
  const rows = [
    ['NFIP flood claim', ins === 'nfip' ? 95 : ins === 'other' ? 35 : 5, 'Needs an NFIP policy in force at flood time.'],
    ['FEMA Individual Assistance', declared ? (own === 'owner' ? 80 : 70) : 15, 'Needs a federal disaster declaration for your county.'],
    ['SBA disaster loan', income > 0 ? 65 : 30, 'Loan, not a grant — repayment ability is assessed.'],
    ['State / local recovery program', declared ? 55 : 25, 'Varies by jurisdiction pack; check verified sources.'],
  ];
  const assume = 'Based on: ' + (own==='owner'?'homeowner':'renter') + ', ' +
    (ins==='nfip'?'NFIP policy':ins==='other'?'other insurance':'no insurance') + ', ' +
    (declared?'federal declaration for your county':'no federal declaration') +
    (income>0?', income '+money(income):'') + '.';
  $('#simOut').innerHTML = '<li class="hint">'+esc(assume)+'</li>' + rows.map(([n, p, why]) => `<li><div class="grow"><strong>${n}</strong>
    <div class="meta">${why}</div><div class="prog"><span style="width:${p}%"></span></div></div><strong>${p}%</strong></li>`).join('')
    + '<li class="hint">Simulation only — programs decide eligibility. Percentages are planning signals, not promises.</li>';
}
['simHousing','simInsurance','simDeclared','simIncome'].forEach(id => document.getElementById(id)?.addEventListener('change', simulate));

// --- Repair estimator ----------------------------------------------------
function estimate() {
  const area = Math.max(0, +$('#estArea').value || 0), level = +$('#estLevel').value, rate = Math.max(0, +$('#estRate').value || 0);
  const low = area * rate * level, high = low * 1.45;
  $('#estOut').textContent = area ? `Rough repair range: ${money(low)} – ${money(high)} for ${area} sq ft. Get two written contractor quotes before signing anything; never pay the full amount up front.` : '';
}
['estArea','estLevel','estRate'].forEach(id => document.getElementById(id)?.addEventListener('input', estimate));

// --- Volunteer board -----------------------------------------------------
let board = store.get('board', []);
function renderBoard() {
  $('#boardList').innerHTML = board.map((b, x) => `<li><div class="grow"><strong>${esc(b.kind)}: ${esc(b.what)}</strong>
    <div class="meta">${esc(b.where)} · ${esc(b.contact)} · ${esc(b.status)}</div></div>
    <button data-board-done="${x}">${b.status === 'open' ? 'mark matched' : 'reopen'}</button></li>`).join('')
    || '<li class="hint">No needs or offers yet. This board is stored only in this browser — share your plan link to coordinate.</li>';
  document.querySelectorAll('[data-board-done]').forEach(btn => btn.onclick = () => {
    const b = board[+btn.dataset.boardDone]; b.status = b.status === 'open' ? 'matched' : 'open';
    store.set('board', board); renderBoard(); renderDashboard();
  });
}
$('#boardAdd')?.addEventListener('click', () => {
  const what = $('#boardWhat').value.trim(); if (!what) return;
  board.push({ kind: $('#boardKind').value, what, where: $('#boardWhere').value.trim(),
    contact: $('#boardContact').value.trim(), status: 'open' });
  store.set('board', board); $('#boardWhat').value = ''; renderBoard(); renderDashboard();
});

// --- Multi-case profiles -------------------------------------------------
let cases = store.get('cases', {});
function renderCases() {
  $('#caseList').innerHTML = Object.keys(cases).map(n => `<li><div class="grow"><strong>${esc(n)}</strong>
    <div class="meta">saved ${esc(cases[n].saved)}</div></div>
    <button data-case-load="${esc(n)}">load</button><button data-case-del="${esc(n)}">delete</button></li>`).join('')
    || '<li class="hint">No saved household cases yet.</li>';
  document.querySelectorAll('[data-case-load]').forEach(b => b.onclick = () => {
    const c = cases[b.dataset.caseLoad]; if (!c) return;
    for (const k of ['case','steps','inventory','docs','board']) if (c.data[k] !== undefined) store.set(k, c.data[k]);
    location.reload();
  });
  document.querySelectorAll('[data-case-del]').forEach(b => b.onclick = () => { delete cases[b.dataset.caseDel]; store.set('cases', cases); renderCases(); });
}
$('#caseSave')?.addEventListener('click', () => {
  const name = $('#caseName').value.trim(); if (!name) return;
  cases[name] = { saved: new Date().toISOString().slice(0, 10),
    data: Object.fromEntries(['case','steps','inventory','docs','board'].map(k => [k, store.get(k, k === 'case' ? {} : k === 'docs' ? {} : [])])) };
  store.set('cases', cases); $('#caseName').value = ''; renderCases();
});

// --- Deadline calendar (.ics) ---------------------------------------------
$('#icsBtn')?.addEventListener('click', () => {
  const steps = store.get('steps', []).filter(s => s.due && !s.done);
  const ev = steps.map(s => ['BEGIN:VEVENT', 'UID:' + s.id + '@floodfile',
    'DTSTART;VALUE=DATE:' + s.due.replaceAll('-', ''),
    'SUMMARY:FloodFile — ' + s.title.replace(/[\n,;]/g, ' '),
    s.source_url ? 'DESCRIPTION:Official source ' + s.source_url : '', 'BEGIN:VALARM', 'TRIGGER:-P3D', 'ACTION:DISPLAY', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  const ics = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FloodFile//EN', ...ev, 'END:VCALENDAR'].join('\r\n');
  download(ics, 'floodfile-deadlines.ics', 'text/calendar');
  $('#icsNote').textContent = steps.length ? `${steps.length} deadlines exported with 3-day reminders.` : 'Build a plan first — no dated steps yet.';
});
function download(text, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// --- Full packet export ----------------------------------------------------
$('#packetBtn')?.addEventListener('click', () => {
  const steps = store.get('steps', []);
  const md = ['# FloodFile recovery packet', '',
    '## Checklist', ...steps.map(s => `- [${s.done?'x':' '}] ${s.title}${s.due?' (by '+s.due+')':''}${s.note?'\n  Evidence: '+s.note:''}`),
    '', '## Damage inventory', ...inventory.map(i => `- ${i.item} (${i.room}, ${i.condition}) — ${money(i.value)}${i.photo?' — photo '+i.photo:''}`),
    `Total estimated: ${money(inventory.reduce((a,i)=>a+(+i.value||0),0))}`,
    '', '## Documents', ...DOCS.map(d => `- [${docs[d]?'x':' '}] ${d}`),
    '', 'Planning aid only — confirm deadlines on official sources.'].join('\n');
  download(md, 'floodfile-packet.md', 'text/markdown');
});

// --- Dashboard -------------------------------------------------------------
function renderDashboard() {
  const steps = store.get('steps', []), done = steps.filter(s => s.done).length;
  const upcoming = steps.filter(s => s.due && !s.done).sort((a,b)=>a.due<b.due?-1:1)[0];
  const have = DOCS.filter(d => docs[d]).length;
  const cards = [
    [steps.length ? Math.round(done/steps.length*100) + '%' : '—', 'checklist complete'],
    [money(inventory.reduce((a,i)=>a+(+i.value||0),0)), 'documented damage'],
    [have + '/' + DOCS.length, 'documents ready'],
    [upcoming ? upcoming.due : '—', upcoming ? 'next deadline: ' + upcoming.title : 'no dated steps yet'],
    [board.filter(b=>b.status==='open').length, 'open volunteer needs/offers'],
    [Object.keys(cases).length, 'saved household cases'],
  ];
  $('#dashOut').innerHTML = cards.map(([v,l]) => `<div><strong>${esc(v)}</strong><span>${esc(l)}</span></div>`).join('');
}

renderInventory(); renderDocs(); simulate(); estimate(); renderBoard(); renderCases(); renderDashboard();
const pp=$('#packetPrintBtn'); if(pp) pp.addEventListener('click',()=>window.print());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// --- Next 3 actions + case check (JarvisAI round) -----------------------
function nextActions() {
  const steps = store.get('steps', []).filter(s => !s.done)
    .sort((a,b) => (a.due||'9999') < (b.due||'9999') ? -1 : 1)
    .map(s => [s.title, s.due ? 'due ' + s.due : 'no date yet', s.source_url || '']);
  const missingDocs = DOCS.filter(d => !docs[d]).map(d => ['Get: ' + d, 'document vault', '']);
  const noPhoto = inventory.filter(i => !i.photo).map(i => ['Photograph: ' + i.item, 'evidence before disposal', '']);
  return [...steps, ...missingDocs, ...noPhoto].slice(0, 3);
}
function renderNext3() {
  const n = nextActions();
  $('#next3').innerHTML = n.length ? n.map(([t, why, url], i) =>
    `<li><div class="grow"><strong>${i+1}. ${esc(t)}</strong><div class="meta">${esc(why)}${url ? ' · <a href="'+esc(url)+'" rel="noopener">official source</a>' : ''}</div></div></li>`).join('')
    : '<li class="hint">Build a plan or add inventory — your next actions will rank here by deadline.</li>';
  $('#savedNote').textContent = 'Saved on this device · works offline after first load · nothing uploaded.';
  const miss = DOCS.filter(d => !docs[d]);
  $('#packetMissing').textContent = miss.length
    ? 'Before export, still missing: ' + miss.join('; ') + '.'
    : 'Evidence index complete: all vault documents marked ready.';
}
$('#caseCheckBtn')?.addEventListener('click', () => {
  const t0 = performance.now();
  const steps = store.get('steps', []), soon = steps.filter(s => s.due && !s.done)
    .sort((a,b)=>a.due<b.due?-1:1).slice(0,3);
  const findings = [
    ...DOCS.filter(d=>!docs[d]).map(d => ['Missing document', d]),
    ...inventory.filter(i=>!i.photo).map(i => ['Missing photo evidence', i.item + ' (' + i.room + ')']),
    ...soon.map(s => ['Upcoming deadline ' + s.due, s.title + (s.source_url ? ' — source: ' + s.source_url : '')]),
  ];
  $('#caseCheckOut').innerHTML = (findings.length ? findings.map(([k,v]) =>
    `<li><div class="grow"><strong>${esc(k)}</strong><div class="meta">${esc(v)}</div></div></li>`).join('')
    : '<li class="hint">No gaps found in documents, photos, or dated steps.</li>')
    + `<li class="hint">Checked locally in ${Math.max(1,Math.round(performance.now()-t0))} ms. Proposed changes need your approval — nothing was changed.</li>`;
});
function renderReadiness(){
  const steps=store.get('steps',[]), done=steps.filter(s=>s.done).length;
  const withPhoto=inventory.filter(i=>i.photo).length, withValue=inventory.filter(i=>+i.value>0).length;
  const have=DOCS.filter(d=>docs[d]).length;
  const parts=[
    ['Documents ready', have, DOCS.length, '#mod-vault'],
    ['Damage items photographed', withPhoto, inventory.length, '#mod-inventory'],
    ['Damage items valued', withValue, inventory.length, '#mod-inventory'],
    ['Checklist steps done', done, steps.length, '#plan'],
  ];
  const scored=parts.filter(p=>p[2]>0);
  const pct=scored.length?Math.round(scored.reduce((a,p)=>a+p[1]/p[2],0)/scored.length*100):0;
  $('#readiness').innerHTML='<p class="ready-head"><strong>'+pct+'%</strong> ready to file, across '+(scored.length||'no')+' tracked areas.</p>'
    +parts.map(([label,n,d,href])=>'<div class="ready-row"><a href="'+href+'">'+label+'</a><span>'+(d?n+' / '+d:'nothing tracked yet')+'</span><div class="prog" role="progressbar" aria-label="'+label+'" aria-valuenow="'+(d?Math.round(n/d*100):0)+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+(d?Math.round(n/d*100):0)+'%"></span></div></div>').join('')
    +'<p class="meta">Readiness counts only what you marked here. It does not predict whether a program approves a claim.</p>';
}
const _rd = renderDashboard;
renderDashboard = function(){ _rd(); renderNext3(); renderReadiness(); };
renderNext3();

// Calm background toggle: static 3D frame, remembered on this device.
(function(){
  const btn = document.getElementById('bgToggle'); if (!btn) return;
  const on = () => { try { return localStorage.getItem('floodfile:calm-bg') === '1'; } catch { return false; } };
  btn.setAttribute('aria-pressed', String(on()));
  btn.onclick = () => {
    try { localStorage.setItem('floodfile:calm-bg', on() ? '0' : '1'); } catch {}
    location.reload();
  };
})();
renderReadiness();

// --- Data portability + erasure ------------------------------------------
(function(){
  const note = $('#dataNote'); if (!note) return;
  const keys = () => Object.keys(localStorage).filter(k => k.startsWith('floodfile:'));
  $('#backupBtn')?.addEventListener('click', () => {
    const data = Object.fromEntries(keys().map(k => [k, localStorage.getItem(k)]));
    download(JSON.stringify({ app:'FloodFile', version:1, exported:new Date().toISOString(), data }, null, 2),
      'floodfile-backup.json', 'application/json');
    note.textContent = 'Backup downloaded. It has your case data, not your LLM API key.';
  });
  $('#restoreFile')?.addEventListener('change', async e => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('too large');
      const parsed = JSON.parse(await file.text());
      if (parsed?.app !== 'FloodFile' || parsed.version !== 1 || !parsed.data || typeof parsed.data !== 'object') throw new Error('not a FloodFile backup');
      const entries = Object.entries(parsed.data);
      if (!entries.length || entries.some(([k,v]) => !k.startsWith('floodfile:') || typeof v !== 'string')) throw new Error('invalid entries');
      if (!confirm('Restore this backup? It replaces the FloodFile data currently on this device.')) { e.target.value=''; return; }
      keys().forEach(k => localStorage.removeItem(k));
      entries.forEach(([k,v]) => localStorage.setItem(k, v));
      note.textContent = 'Backup restored. Reloading…';
      setTimeout(() => location.reload(), 500);
    } catch { note.textContent = 'That file is not a valid FloodFile backup. Nothing was changed.'; e.target.value=''; }
  });
  $('#eraseBtn')?.addEventListener('click', () => {
    if (!confirm('Erase all FloodFile case data on this device? Download a backup first if you may need it.')) return;
    keys().forEach(k => localStorage.removeItem(k));
    note.textContent = 'FloodFile data erased on this device. Reloading…';
    setTimeout(() => location.reload(), 500);
  });
})();
