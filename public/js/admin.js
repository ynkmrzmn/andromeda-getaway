import { $, $$, esc, rm, plural, hasDate, weekendDate, weekendDays, safeLink, safePhoto, isTikTok, isMaps, toast, errorText, newId } from './util.js';
import { SITE, FACILITIES } from './defaults.js';
import { art, icon } from './art.js';
import { isPreview } from './store.js';

const TABS = { overview: 'Overview', stays: 'Stays', weekends: 'Weekends', budget: 'Budget', responses: 'Responses', text: 'Site text' };
const ANSWER = { yes: 'Yes', maybe: 'Maybe', no: 'No' };
const data = { site: SITE, hero: '', villas: [], weekends: [], votes: null, rsvps: null };
let store, root, tab = 'overview', stops = [], draft = null;

export async function start(el, ready) {
  root = el;
  const css = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/admin.css' });
  await new Promise(r => { css.onload = css.onerror = r; document.head.append(css); });
  root.innerHTML = '<div class="login"><p>Loading…</p></div>';
  store = await ready;
  let who = null;
  try { who = await store.adminSession(); } catch (e) { console.warn(e); }
  who ? open(who) : login();
}

// ---------- sign-in ----------
function login() {
  root.innerHTML = `<div class="login"><form novalidate><h1>Organiser sign-in</h1>
    ${isPreview ? '<p class="note">Preview mode has no real accounts. Open the dashboard to try it. The live site asks for an admin email and password.</p>'
      : `<div class="field"><label for="a-mail">Email</label><input id="a-mail" type="email" autocomplete="username"></div>
         <div class="field"><label for="a-pass">Password</label><input id="a-pass" type="password" autocomplete="current-password"></div>`}
    <span class="err" role="alert"></span><button class="btn">${isPreview ? 'Open the dashboard' : 'Sign in'}</button><a href="#home">Back to the site</a></form></div>`;
  $('form', root).addEventListener('submit', async e => {
    e.preventDefault();
    const b = $('.btn', root), err = $('.err', root);
    err.textContent = '';
    if (!isPreview && !($('#a-mail').value && $('#a-pass').value)) { err.textContent = 'Enter your email and password.'; return; }
    b.disabled = true; b.classList.add('busy');
    try { await open(await store.signIn($('#a-mail')?.value.trim(), $('#a-pass')?.value)); }
    catch (x) { console.error(x); err.textContent = errorText(x); b.disabled = false; b.classList.remove('busy'); }
  });
}

async function open(who) {
  await store.seed();
  root.innerHTML = `<div class="abar"><div class="wrap"><h1>Andromeda dashboard</h1><div class="acts"><a href="#home">View site</a><button type="button" data-out>Sign out</button></div>
    <div class="tabs" role="tablist">${Object.entries(TABS).map(([k, v]) => `<button type="button" role="tab" data-tab="${k}">${v}</button>`).join('')}</div></div></div>
    <div class="wrap apage" id="apage"></div><dialog id="adlg"></dialog>`;
  root.firstChild.title = who;
  root.onclick = click;
  const fail = e => { console.error(e); toast(errorText(e), true); };
  const got = (k, v) => {
    if (k === 'settings') { data.site = { ...SITE, ...v.site }; data.hero = v.hero; }
    else if (k in data) data[k] = v;
    // Do not redraw a form that someone is filling in.
    if (!['budget', 'text'].includes(tab)) draw();
  };
  show(tab);
  stops = [store.watch(got, fail), store.watchResponses(got, fail)];
}

function show(t) {
  tab = t;
  draft = structuredClone(data.site);
  $$('[data-tab]', root).forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
  draw();
}
const VIEWS = { overview, stays, weekends, budget, responses, text };
const calcHome = () => $('#budget .wrap').append($('.calc'));
function draw() { const p = $('#apage'); if (p) { calcHome(); const q = $('#find')?.value; p.innerHTML = VIEWS[tab](); $('#calcslot')?.append($('.calc')); if (q && $('#find')) { $('#find').value = q; filter(); $('#find').focus(); } } }

// ---------- views ----------
const sorted = () => [...data.weekends].sort((a, b) => hasDate(a) && hasDate(b) ? a.start.localeCompare(b.start) : (a.order ?? 0) - (b.order ?? 0));
const picksOf = id => (data.votes || []).filter(v => v.weekends.includes(id));
const weekName = id => { const w = data.weekends.find(x => x.id === id); return w ? hasDate(w) ? weekendDate(w) : w.label : 'Removed weekend'; };
const villaName = id => id ? data.villas.find(v => v.id === id)?.name || 'Removed stay' : '';
const count = (rows, k, v) => rows ? rows.filter(r => r[k] === v).length : '–';

function overview() {
  const { votes, rsvps, site } = data, list = sorted().map(w => ({ w, n: picksOf(w.id).length })), max = Math.max(0, ...list.map(x => x.n));
  const todo = [!data.weekends.some(hasDate) && ['weekends', 'Set the dates for the proposed weekends, so people can vote on them.'],
    !data.villas.some(v => !v.placeholder) && ['stays', 'Replace the placeholder stays with real ones.']].filter(Boolean);
  return `<h2>Overview</h2>${todo.length ? `<div class="box"><h3>Before you share the link</h3>${todo.map(([t, s]) => `<div class="split"><span>${s}</span><button type="button" class="btn line small" data-tab="${t}">Open ${TABS[t].toLowerCase()}</button></div>`).join('')}</div>` : ''}
    <div class="box"><h3>Headcount</h3><div class="nums"><div><b>${count(rsvps, 'status', 'yes')}</b><span>RSVP: joining</span></div><div><b>${count(rsvps, 'status', 'maybe')}</b><span>RSVP: maybe</span></div><div><b>${count(votes, 'interest', 'yes')}</b><span>interested, from votes</span></div><div><b>${votes ? votes.length : '–'}</b><span>votes in total</span></div><div><b>${site.expected}+</b><span>batchmates expected</span></div></div></div>
    <div class="box"><h3>Availability by weekend</h3><ul class="bars">${list.map(({ w, n }) => `<li class="${max && n === max ? 'top' : ''}"><div class="rowl"><span>${esc(weekName(w.id))}<small>${hasDate(w) ? esc(w.label) : 'Date to be confirmed'}${max && n === max ? ' · most available' : ''}</small></span><span>${n}</span></div><div class="bg"><i style="width:${votes?.length ? n / votes.length * 100 : 0}%"></i></div></li>`).join('') || '<li>No weekends yet.</li>'}</ul></div>
    <div class="box"><h3>Forms</h3>${toggle('votingOpen', 'Weekend voting is open')}${toggle('rsvpOpen', 'RSVPs are open')}</div>`;
}
const toggle = (k, label) => `<label class="switch"><input type="checkbox" data-toggle="${k}" ${data.site[k] === false ? '' : 'checked'}>${label}</label>`;

function stays() {
  const list = [...data.villas].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return `<div class="split"><h2>Stays</h2><button type="button" class="btn" data-villa="">Add a stay</button></div>
    ${list.length ? `<ul class="items">${list.map(v => { const p = safePhoto(v.photos?.[0] || ''); return `<li><div class="thumb">${p ? `<img src="${esc(p)}" alt="">` : art(v.art)}</div><div><b>${esc(v.name)}</b><small>${v.placeholder ? 'Placeholder. ' : ''}${esc(v.location || 'No location')} · ${v.price > 0 ? `${rm(v.price)}, ${rm(v.price / data.site.expected)} each for ${data.site.expected}` : 'No price'}</small></div><div class="acts"><button type="button" class="btn line small" data-villa="${esc(v.id)}">Edit</button><button type="button" class="txt del" data-delvilla="${esc(v.id)}">Delete</button></div></li>`; }).join('')}</ul>` : '<p class="empty">No stays yet. Add the first one.</p>'}`;
}
function weekends() {
  const list = sorted();
  return `<div class="split"><h2>Proposed weekends</h2><button type="button" class="btn" data-week="">Add a weekend</button></div><p class="hint">People can only vote on weekends that have a date.</p>
    ${list.length ? `<ul class="items">${list.map(w => `<li><div style="color:var(--brown)">${icon(hasDate(w) ? 'check' : 'arrow')}</div><div><b>${esc(weekendDate(w))}</b><small>${esc([w.label, weekendDays(w), w.note, plural(picksOf(w.id).length, 'vote')].filter(Boolean).join(' · '))}</small></div><div class="acts"><button type="button" class="btn line small" data-week="${esc(w.id)}">Edit</button><button type="button" class="txt del" data-delweek="${esc(w.id)}">Delete</button></div></li>`).join('')}</ul>` : '<p class="empty">No weekends yet. Add the first one.</p>'}`;
}
const num = (id, label, v, min = 0) => `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="number" min="${min}" step="1" inputmode="numeric" value="${v ?? ''}"></div>`;
const inp = (id, label, v, max = 120, extra = '') => `<div class="field"><label for="${id}">${label}</label><input id="${id}" maxlength="${max}" value="${esc(v ?? '')}" ${extra}></div>`;

function budget() {
  const s = draft;
  return `<h2>Estimated budget</h2><div class="box">${toggle('showBudget', 'Show "What it might cost" to voters')}<p class="hint">While this is off, only admins see the calculator below.</p></div>
    <div id="calcslot"></div><h3>Starting figures</h3><form class="box" data-form="budget"><div class="grid2">${num('g-exp', 'Expected participants', s.expected, 1)}${num('g-tar', 'Target per person (RM)', s.target, 1)}${num('g-al', 'Accommodation from (RM)', s.accomLow)}${num('g-ah', 'Accommodation up to (RM)', s.accomHigh)}</div>
    <h3>Other costs per person</h3><div id="g-items" style="display:grid;gap:14px">${s.items.map((i, n) => `<div class="lineitem">${inp('gl' + n, 'Name', i.label, 60)}${num('ga' + n, 'From (RM)', i.low)}${num('gb' + n, 'Up to (RM)', i.high)}<button type="button" class="txt del" data-delitem="${n}">Remove</button></div>`).join('')}</div>
    <div class="acts"><button type="button" class="btn line small" data-additem>Add a cost</button></div><span class="err" role="alert"></span><div><button class="btn">Save budget</button></div></form>`;
}
function readBudget() {
  const n = id => { const v = $('#' + id).value; return v === '' ? NaN : Number(v); };
  Object.assign(draft, { expected: n('g-exp'), target: n('g-tar'), accomLow: n('g-al'), accomHigh: n('g-ah') });
  draft.items = draft.items.map((i, k) => ({ id: i.id, label: $('#gl' + k).value.trim(), low: n('ga' + k), high: n('gb' + k) }));
}
function text() {
  const s = draft, area = (id, label, v, max) => `<div class="field"><label for="${id}">${label}</label><textarea id="${id}" maxlength="${max}">${esc(v)}</textarea></div>`;
  return `<h2>Site text and itinerary</h2><form class="box" data-form="text"><h3>Homepage</h3>${inp('x-h', 'Heading', s.heading, 60)}${inp('x-t', 'Tagline', s.tagline, 120)}${area('x-i', 'Introduction', s.intro, 500)}${inp('x-w', 'Proposed timing', s.when, 40)}
    <h3>Tentative itinerary</h3><div style="display:grid;gap:14px">${s.itinerary.map((i, n) => `<div class="lineitem plan">${inp('xw' + n, 'When', i.when, 40)}${inp('xt' + n, 'Activity', i.title, 60)}${inp('xn' + n, 'Note', i.note, 140)}<div class="acts"><button type="button" class="txt" data-up="${n}" ${n ? '' : 'disabled'}>Move up</button><button type="button" class="txt del" data-delstop="${n}">Remove</button></div></div>`).join('')}</div>
    <div class="acts"><button type="button" class="btn line small" data-addstop>Add an activity</button></div><span class="err" role="alert"></span><div><button class="btn">Save text</button></div></form>
    <div class="box"><h3>Homepage photo</h3><p class="hint">Replaces the drawn villa scene. A wide landscape photo works best.</p>${safePhoto(data.hero) ? `<img src="${esc(safePhoto(data.hero))}" alt="Current homepage photo" style="border-radius:14px;max-height:220px;object-fit:cover;width:100%">` : ''}
    <div class="acts"><label class="btn line small">Upload a photo<input type="file" accept="image/*" id="heropick" class="sr"></label>${data.hero ? '<button type="button" class="txt del" data-nohero>Use the drawing instead</button>' : ''}</div></div>`;
}
function readText() {
  Object.assign(draft, { heading: $('#x-h').value.trim(), tagline: $('#x-t').value.trim(), intro: $('#x-i').value.trim(), when: $('#x-w').value.trim() });
  draft.itinerary = draft.itinerary.map((_, n) => ({ when: $('#xw' + n).value.trim(), title: $('#xt' + n).value.trim(), note: $('#xn' + n).value.trim() }));
}

const time = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const VOTE_COLS = [['Name', r => r.name], ['Interested', r => ANSWER[r.interest]], ['Weekends', r => sorted().filter(w => r.weekends.includes(w.id)).map(w => weekName(w.id)).join('; ')], ['Updated', r => time(r.updatedAt)]];
const RSVP_COLS = [['Name', r => r.name], ['Status', r => ANSWER[r.status]], ['Preferred stay', r => villaName(r.villa)], ['Comments', r => r.comment], ['Updated', r => time(r.updatedAt)]];
function responses() {
  const block = (title, kind, rows, cols) => `<div class="split"><h3>${title}${rows ? `, ${rows.length}` : ''}</h3><button type="button" class="btn line small" data-csv="${kind}" ${rows?.length ? '' : 'disabled'}>Export CSV</button></div>
    ${!rows ? '<div class="skel" style="height:120px"></div>' : !rows.length ? '<p class="empty">Nothing here yet.</p>' : `<div class="scroll"><table class="resp"><thead><tr>${cols.map(c => `<th>${c[0]}</th>`).join('')}<th></th></tr></thead><tbody>${[...rows].sort((a, b) => a.name.localeCompare(b.name)).map(r => `<tr data-name="${esc(r.name.toLowerCase())}">${cols.map(c => `<td data-l="${c[0]}">${esc(c[1](r)) || '–'}</td>`).join('')}<td data-l=""><button type="button" class="txt del" data-delresp="${kind}" data-id="${esc(r.id)}">Delete</button></td></tr>`).join('')}</tbody></table></div>`}`;
  return `<div class="split"><h2>Responses</h2><div class="find"><label class="sr" for="find">Find a name</label><input id="find" type="search" placeholder="Find a name"></div></div>${block('Weekend votes', 'votes', data.votes, VOTE_COLS)}${block('RSVPs', 'rsvps', data.rsvps, RSVP_COLS)}`;
}
const filter = () => { const q = $('#find').value.trim().toLowerCase(); $$('tr[data-name]', root).forEach(r => { r.hidden = !r.dataset.name.includes(q); }); };

async function exportCsv(kind) {
  const cols = kind === 'votes' ? VOTE_COLS : RSVP_COLS;
  // A leading apostrophe stops spreadsheet apps from running a typed-in formula.
  const cell = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const csv = '\ufeff' + [cols.map(c => cell(c[0])), ...data[kind].map(r => cols.map(c => cell(c[1](r))))].map(r => r.join(',')).join('\r\n');
  const name = `andromeda-${kind}.csv`;
  if (window.claude?.use) { // hosted preview
    const d = await window.claude.use('downloads');
    if (!d) throw new Error('downloads unavailable');
    await d.save({ filename: name, data: csv });
    return;
  }
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// ---------- dialogs ----------
const dlg = () => $('#adlg');
function ask(title, body, yes, act) {
  const d = dlg();
  d.className = 'small';
  d.innerHTML = `<div class="in"><h3>${esc(title)}</h3><p>${esc(body)}</p><div class="acts"><button type="button" class="btn bad" id="yes">${esc(yes)}</button><button type="button" class="btn line" data-x>Cancel</button></div></div>`;
  if (!d.open) d.showModal();
  $('#yes').onclick = e => run(e.target, act, 'Done.');
}
async function run(btn, act, said) {
  btn.disabled = true; btn.classList.add('busy');
  try { await act(); if (dlg().open) dlg().close(); toast(said); return true; }
  catch (e) { console.error(e); toast(errorText(e), true); return false; }
  finally { btn.disabled = false; btn.classList.remove('busy'); }
}

// Shrinks a photo in the browser, so it fits in a Firestore document (1 MB limit).
async function shrink(file, side, bytes) {
  const img = await createImageBitmap(file).catch(() => null);
  if (!img) throw new Error('not an image');
  for (let k = side, q = .82; ; k *= .85, q = Math.max(.6, q - .05)) {
    const f = Math.min(1, k / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * f); c.height = Math.round(img.height * f);
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL('image/jpeg', q);
    if (out.length < bytes) return out;
  }
}

function editVilla(id) {
  const old = data.villas.find(v => v.id === id);
  const v = old ? structuredClone(old) : { id: newId(), order: Math.max(0, ...data.villas.map(x => x.order ?? 0)) + 1, art: data.villas.length % 3, name: '', location: '', price: null, capacity: null, bedrooms: null, facilities: [], description: '', tiktok: '', maps: '', photos: [] };
  const d = dlg(), extra = v.facilities.filter(f => !FACILITIES.includes(f));
  d.className = '';
  d.innerHTML = `<form class="in" novalidate><div class="split"><h3>${old ? 'Edit stay' : 'Add a stay'}</h3><button type="button" class="txt" data-x>Close</button></div>
    <div class="grid2">${inp('v-n', 'Property name', v.placeholder ? '' : v.name, 80, v.placeholder ? `placeholder="${esc(v.name)}"` : '')}${inp('v-l', 'Location', v.location, 100)}</div>
    <div class="grid2">${num('v-p', 'Total price (RM)', v.price)}${num('v-c', 'Maximum guests', v.capacity)}${num('v-b', 'Bedrooms', v.bedrooms)}</div>
    <fieldset><legend class="lab">Facilities</legend><div class="checks" style="margin-top:9px">${FACILITIES.map(f => `<label><input type="checkbox" value="${esc(f)}" ${v.facilities.includes(f) ? 'checked' : ''}>${esc(f)}</label>`).join('')}</div></fieldset>
    ${inp('v-x', 'Other facilities <span class="hint">separate with commas</span>', extra.join(', '), 200)}
    <div class="field"><label for="v-d">Description <span class="hint">optional</span></label><textarea id="v-d" maxlength="1500">${esc(v.description)}</textarea></div>
    <div class="grid2">${inp('v-t', 'TikTok video link', v.tiktok, 500, 'type="url" placeholder="https://"')}${inp('v-m', 'Google Maps link', v.maps, 800, 'type="url" placeholder="https://"')}</div>
    <div class="field"><span class="lab">Photos <span class="hint">up to 6, the first one is the cover</span></span><div class="photos" id="v-ph"></div>
      <div class="acts" style="align-items:end"><label class="btn line small">Upload photos<input type="file" accept="image/*" multiple id="v-file" class="sr"></label><input id="v-url" style="flex:1 1 220px;width:auto" placeholder="or paste a direct image link" aria-label="Direct image link"><button type="button" class="btn line small" id="v-addurl">Add link</button></div></div>
    <span class="err" role="alert"></span><div class="acts"><button class="btn">Save stay</button><button type="button" class="btn line" data-x>Cancel</button></div></form>`;
  const err = $('.err', d);
  const photos = () => { $('#v-ph').innerHTML = v.photos.map((p, i) => `<figure><img src="${esc(safePhoto(p))}" alt="Photo ${i + 1}"><div>${i ? `<button type="button" class="txt" data-first="${i}">Cover</button>` : ''}<button type="button" class="txt del" data-delphoto="${i}">Remove</button></div></figure>`).join(''); };
  const room = () => { if (v.photos.length < 6) return true; err.textContent = 'Six photos is the limit. Remove one first.'; return false; };
  photos();
  $('#v-ph').onclick = e => {
    const b = e.target.dataset;
    if (b.first) v.photos.unshift(v.photos.splice(b.first, 1)[0]);
    if (b.delphoto) v.photos.splice(b.delphoto, 1);
    photos();
  };
  $('#v-file').onchange = async e => {
    err.textContent = '';
    for (const f of [...e.target.files]) {
      if (!room()) break;
      try { v.photos.push(await shrink(f, 1200, 140000)); photos(); }
      catch { err.textContent = `${f.name} could not be read. Use a JPG or PNG photo.`; }
    }
    e.target.value = '';
  };
  $('#v-addurl').onclick = () => {
    const u = $('#v-url').value.trim();
    err.textContent = '';
    if (!safeLink(u)) { err.textContent = 'The image link must start with https://'; return; }
    if (room()) { v.photos.push(u); $('#v-url').value = ''; photos(); }
  };
  $('form', d).onsubmit = e => {
    e.preventDefault();
    const val = i => $('#' + i).value.trim(), n = i => val(i) === '' ? null : Number(val(i));
    Object.assign(v, { name: val('v-n'), location: val('v-l'), price: n('v-p'), capacity: n('v-c'), bedrooms: n('v-b'), description: val('v-d'), tiktok: val('v-t'), maps: val('v-m'), placeholder: false });
    v.facilities = [...new Set([...$$('.checks input:checked', d).map(i => i.value), ...val('v-x').split(',').map(s => s.trim()).filter(Boolean)])];
    err.textContent = !v.name ? 'Enter the property name.'
      : [v.price, v.capacity, v.bedrooms].some(x => x !== null && !(x >= 0 && x < 1e6)) ? 'Prices, guests and bedrooms must be zero or more.'
      : v.tiktok && !isTikTok(v.tiktok) ? 'The TikTok link must be an https:// link to tiktok.com.'
      : v.maps && !isMaps(v.maps) ? 'The map link must be an https:// Google Maps link.' : '';
    if (!err.textContent) run($('.btn:not(.line)', $('form', d).lastChild), () => store.saveVilla(v), 'Stay saved.');
  };
  d.showModal();
}

function editWeek(id) {
  const old = data.weekends.find(w => w.id === id);
  const w = old || { id: newId(), order: Math.max(0, ...data.weekends.map(x => x.order ?? 0)) + 1, label: 'Weekend option ' + (data.weekends.length + 1), start: '', end: '', note: '' };
  const d = dlg(), n = old ? picksOf(w.id).length : 0;
  d.className = 'small';
  d.innerHTML = `<form class="in" novalidate><h3>${old ? 'Edit weekend' : 'Add a weekend'}</h3>${n ? `<p class="note">${plural(n, 'person has', 'people have')} chosen this weekend. If you change the date their votes will move to the new one. To offer a different date, add a new weekend.</p>` : ''}
    ${inp('w-l', 'Label', w.label, 60)}<div class="grid2">${inp('w-s', 'First day', w.start, 10, 'type="date"')}${inp('w-e', 'Last day', w.end, 10, 'type="date"')}</div><p class="hint">Leave the dates empty until they are confirmed.</p>${inp('w-n', 'Note <span class="hint">optional</span>', w.note, 80)}
    <span class="err" role="alert"></span><div class="acts"><button class="btn">Save weekend</button><button type="button" class="btn line" data-x>Cancel</button></div></form>`;
  $('#w-s').onchange = () => { if ($('#w-e').value < $('#w-s').value) $('#w-e').value = $('#w-s').value; };
  $('form', d).onsubmit = e => {
    e.preventDefault();
    const x = { ...w, label: $('#w-l').value.trim(), start: $('#w-s').value, end: $('#w-e').value, note: $('#w-n').value.trim() };
    $('.err', d).textContent = !x.label ? 'Enter a label.' : x.end && !x.start ? 'Enter the first day.' : x.end && x.end < x.start ? 'The last day is before the first day.' : '';
    if (!$('.err', d).textContent) run($('.btn', d), () => store.saveWeekend(x), 'Weekend saved.');
  };
  d.showModal();
}

// ---------- events ----------
async function click(e) {
  const t = e.target.closest('button');
  if (e.target === dlg()) return dlg().close();
  if (!t) return;
  const s = t.dataset;
  if (s.tab) show(s.tab);
  else if ('x' in s) dlg().close();
  else if ('out' in s) { stops.forEach(f => f()); stops = []; tab = 'overview'; calcHome(); await store.signOut(); login(); }
  else if ('villa' in s) editVilla(s.villa);
  else if ('week' in s) editWeek(s.week);
  else if (s.delvilla) ask('Delete this stay?', `${villaName(s.delvilla)} will be removed from the site, photos included. This cannot be undone.`, 'Delete stay', () => store.deleteVilla(s.delvilla));
  else if (s.delweek) ask('Delete this weekend?', `${weekName(s.delweek)} will be removed, along with its ${plural(picksOf(s.delweek).length, 'vote')}. This cannot be undone.`, 'Delete weekend', () => store.deleteWeekend(s.delweek));
  else if (s.delresp) {
    const r = data[s.delresp].find(x => x.id === s.id), vote = s.delresp === 'votes';
    ask('Delete this response?', `${r.name}'s ${vote ? 'vote' : 'RSVP'} will be removed, and the name can be used again. This cannot be undone.`, 'Delete response', () => vote ? store.deleteVote(r) : store.deleteRsvp(r));
  }
  else if (s.csv) exportCsv(s.csv).catch(x => { console.warn(x); toast('The file was not saved.', true); });
  else if ('additem' in s) { readBudget(); draft.items.push({ id: newId(), label: '', low: 0, high: 0 }); draw(); }
  else if (s.delitem) { readBudget(); draft.items.splice(s.delitem, 1); draw(); }
  else if ('addstop' in s) { readText(); draft.itinerary.push({ when: '', title: '', note: '' }); draw(); }
  else if (s.delstop) { readText(); draft.itinerary.splice(s.delstop, 1); draw(); }
  else if (s.up) { readText(); const n = Number(s.up); draft.itinerary.splice(n - 1, 0, draft.itinerary.splice(n, 1)[0]); draw(); }
  else if ('nohero' in s) { if (await run(t, () => store.saveHero(''), 'Back to the drawing.')) { data.hero = ''; readText(); draw(); } }
}
document.addEventListener('submit', async e => {
  const kind = e.target.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const err = $('.err', e.target), b = $('.btn:not(.line)', e.target);
  if (kind === 'budget') {
    readBudget();
    const ok = x => Number.isFinite(x) && x >= 0 && x < 1e5;
    err.textContent = !(ok(draft.expected) && draft.expected >= 1 && draft.expected <= 200) ? 'Expected participants must be between 1 and 200.'
      : !(ok(draft.target) && draft.target > 0) ? 'Enter a target above zero.'
      : [[draft.accomLow, draft.accomHigh], ...draft.items.map(i => [i.low, i.high])].some(([a, c]) => !ok(a) || !ok(c) || c < a) ? 'Each range needs two amounts, with the second at least as high as the first.'
      : draft.items.some(i => !i.label) ? 'Give every cost a name.' : '';
  } else {
    readText();
    err.textContent = !draft.heading ? 'Enter a heading.' : draft.itinerary.some(i => !i.title) ? 'Give every activity a name, or remove it.' : '';
  }
  // Only this form's fields change, so the open/closed switches stay as they are.
  const mine = kind === 'budget' ? ['expected', 'target', 'accomLow', 'accomHigh', 'items'] : ['heading', 'tagline', 'intro', 'when', 'itinerary'];
  if (!err.textContent) run(b, () => store.saveSite({ ...data.site, ...Object.fromEntries(mine.map(k => [k, structuredClone(draft[k])])) }), 'Saved.');
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.toggle) {
    try { await store.saveSite({ ...data.site, [t.dataset.toggle]: t.checked }); toast('Saved.'); }
    catch (x) { t.checked = !t.checked; toast(errorText(x), true); }
  }
  if (t.id === 'heropick' && t.files[0]) {
    try { const p = await shrink(t.files[0], 1920, 700000); await store.saveHero(p); data.hero = p; readText(); draw(); toast('Homepage photo saved.'); }
    catch (x) { console.error(x); toast(x.message === 'not an image' ? 'That file could not be read. Use a JPG or PNG photo.' : errorText(x), true); }
  }
});
document.addEventListener('input', e => { if (e.target.id === 'find') filter(); });
