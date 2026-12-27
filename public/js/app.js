import { $, $$, esc, rm, plural, nameError, hasDate, weekendDate, weekendDays, safeLink, safePhoto, toast, errorText } from './util.js';
import { SITE, VILLAS, WEEKENDS } from './defaults.js';
import { art, icon, star } from './art.js';
import { openStore, isPreview } from './store.js';

const COLORS = ['#36432d', '#8c9873', '#b98f5e', '#7a5838', '#d9a94f', '#a5b08a'];
const state = {
  site: SITE, villas: null, weekends: null, votes: null, rsvps: null,
  people: SITE.expected, touched: false, view: 'cards', slider: {}, total: null, pick: '',
  chosen: new Set(), mine: {}
};
let store;

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const loading = 'Loading…';

// ---------- hero and other editable text ----------
function drawSite() {
  const s = state.site;
  $('#h-heading').textContent = s.heading;
  $('#h-tagline').textContent = $('footer p').textContent = s.tagline;
  $('#h-intro').textContent = s.intro;
  $('#h-people').textContent = s.expected + '+';
  $('#h-target').textContent = rm(s.target);
  $('#h-when').textContent = s.when;
  $('#budget').hidden = $('#nav [href="#budget"]').hidden = !s.showBudget;
  if (!state.touched) state.people = s.expected;
  $('#stops').innerHTML = s.itinerary.map(i => `<li>${star}<small>${esc(i.when)}</small><h3>${esc(i.title)}</h3><p>${esc(i.note)}</p></li>`).join('');
  drawPath();
}

function drawHero(photo) {
  const hero = $('#home'), src = safePhoto(photo);
  $('.heroimg', hero)?.remove();
  hero.classList.toggle('photo', !!src);
  $('.scene', hero).toggleAttribute('hidden', !!src);
  if (!src) return;
  const img = new Image();
  img.className = 'heroimg'; img.alt = ''; img.src = src;
  hero.prepend(img);
}

// Joins the itinerary stars like a constellation, one row at a time.
function drawPath() {
  const box = $('#path').getBoundingClientRect();
  const at = $$('#stops .star').map(s => { const r = s.getBoundingClientRect(); return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 }; });
  $('#path path').setAttribute('d', at.map((p, i) => `${i && p.x > at[i - 1].x ? 'L' : 'M'}${p.x} ${p.y}`).join(''));
}
new ResizeObserver(drawPath).observe($('#path'));

// ---------- stays ----------
const villas = () => (state.villas?.length || state.live ? state.villas || [] : VILLAS).slice().sort(byOrder);
const perHead = v => v.price > 0 ? v.price / state.people : null;
const outLink = (url, label, ic) => safeLink(url)
  ? `<a class="btn line small" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${icon(ic)}${label}</a>`
  : `<span class="btn line small" aria-disabled="true" title="Link to be added">${icon(ic)}${label}</span>`;
const chips = v => v.facilities.length ? `<ul class="chips">${v.facilities.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '<span class="hint">Facilities to be added</span>';
const short = v => v.capacity && state.people > v.capacity ? `<span class="warn">Sleeps ${v.capacity}, so ${state.people - v.capacity} short for ${state.people} people</span>` : '';
const where = v => esc(v.location || 'Location to be added');
const sleeps = v => v.capacity ? `Up to ${plural(v.capacity, 'guest')}` : 'Capacity to be confirmed';
const beds = v => v.bedrooms ? plural(v.bedrooms, 'bedroom') : 'Bedrooms to be confirmed';

function pics(v) {
  const list = (v.photos || []).map(safePhoto).filter(Boolean);
  const body = list.length ? list.map((p, i) => `<img src="${esc(p)}" alt="${esc(v.name)}, photo ${i + 1}" loading="lazy">`).join('') : art(v.art);
  return `<div class="pics"><div class="rail" tabindex="${list.length > 1 ? 0 : -1}">${body}</div>${v.placeholder ? '<span class="pill">Placeholder, details to come</span>' : ''}` +
    (list.length > 1 ? `<button type="button" class="go prev" data-go="-1" aria-label="Previous photo">${icon('left')}</button><button type="button" class="go next" data-go="1" aria-label="Next photo">${icon('right')}</button>` : '') + '</div>';
}
const price = v => {
  const p = perHead(v);
  return `<div class="price"><div><small>Total accommodation</small><span>${v.price > 0 ? rm(v.price) : 'To be confirmed'}</span></div><div><small>Per person, ${state.people} people</small>${p ? `<b>${rm(p)}</b>` : '<span>To be confirmed</span>'}</div></div>`;
};
const card = v => `<article class="card">${pics(v)}<div class="body"><h3>${esc(v.name)}</h3>
  <div class="meta"><span>${icon('pin')}${where(v)}</span><span>${icon('guests')}${sleeps(v)}</span><span>${icon('bed')}${beds(v)}</span></div>
  ${chips(v)}${short(v)}${price(v)}
  <div class="links">${outLink(v.tiktok, 'Watch Villa Tour', 'play')}${outLink(v.maps, 'View Location', 'pin')}<button type="button" class="btn small wide" data-detail="${esc(v.id)}">View Details</button></div></div></article>`;

function table(list) {
  const priced = list.filter(v => v.price > 0), low = priced.length > 1 ? Math.min(...priced.map(v => v.price)) : -1;
  const row = (label, f) => `<tr><th scope="row">${label}</th>${list.map(f).join('')}</tr>`;
  const td = x => `<td>${x}</td>`;
  return `<div class="scroll" tabindex="0" role="region" aria-label="Stay comparison"><table class="cmp"><thead><tr><th scope="col"><span class="sr">Detail</span></th>${list.map(v => `<th scope="col">${esc(v.name)}</th>`).join('')}</tr></thead><tbody>` +
    row('Per person', v => `<td class="${v.price === low ? 'best' : ''}">${perHead(v) ? rm(perHead(v)) : 'To be confirmed'}</td>`) +
    row('Total price', v => td(v.price > 0 ? rm(v.price) : 'To be confirmed')) +
    row('Location', v => td(where(v))) +
    row('Guests', v => td(sleeps(v) + (short(v) ? '<br>' + short(v) : ''))) +
    row('Bedrooms', v => td(v.bedrooms || 'To be confirmed')) +
    row('Facilities', v => td(chips(v))) +
    row('Links', v => td(`<div class="acts">${outLink(v.tiktok, 'Watch Villa Tour', 'play')}${outLink(v.maps, 'View Location', 'pin')}</div>`)) +
    row('More', v => td(`<button type="button" class="btn small" data-detail="${esc(v.id)}">View Details</button>`)) + '</tbody></table></div>';
}
function drawVillas() {
  if (!state.villas) return;
  const list = villas();
  $('#villas').innerHTML = !list.length ? '<p class="empty">No stays on the shortlist yet. Check back soon.</p>'
    : state.view === 'cards' ? `<div class="cards">${list.map(card).join('')}</div>` : table(list);
}
function openDetail(id) {
  const v = villas().find(x => x.id === id), d = $('#detail');
  if (!v) return;
  d.innerHTML = `<button type="button" class="x" data-close aria-label="Close">${icon('close')}</button>${pics(v)}<div class="in"><h3>${esc(v.name)}</h3>
    ${v.description ? `<p style="white-space:pre-line">${esc(v.description)}</p>` : '<p class="hint">The organisers have not added a description yet.</p>'}
    <div class="meta"><span>${icon('pin')}${where(v)}</span><span>${icon('guests')}${sleeps(v)}</span><span>${icon('bed')}${beds(v)}</span></div>
    ${chips(v)}${short(v)}${price(v)}<div class="acts">${outLink(v.tiktok, 'Watch Villa Tour', 'play')}${outLink(v.maps, 'View Location', 'pin')}${v.price > 0 && state.site.showBudget ? `<button type="button" class="btn small" data-use="${esc(v.id)}">Use in budget</button>` : ''}</div></div>`;
  d.showModal();
}

// ---------- budget ----------
const midAccom = () => (state.site.accomLow + state.site.accomHigh) / 2;
const accomTotal = () => state.total ?? midAccom() * state.site.expected;
const itemValue = i => Math.min(i.high, Math.max(i.low, state.slider[i.id] ?? Math.round((i.low + i.high) / 2)));

function drawBudgetForm() {
  const s = state.site, priced = villas().filter(v => v.price > 0);
  if (state.pick && !priced.some(v => v.id === state.pick)) { state.pick = ''; state.total = null; }
  if (state.pick) state.total = priced.find(v => v.id === state.pick).price;
  $('#b-villa').innerHTML = `<option value="">No stay chosen, use the estimate</option>` + priced.map(v => `<option value="${esc(v.id)}">${esc(v.name)}, ${rm(v.price)}</option>`).join('');
  $('#b-villa').value = state.pick;
  $('#b-items').innerHTML = s.items.map((i, n) => `<div class="field"><div class="rowl"><label for="b-i${n}">${esc(i.label)}</label><output id="b-o${n}"></output></div><input type="range" id="b-i${n}" data-item="${esc(i.id)}" min="${i.low}" max="${i.high}" step="1" value="${itemValue(i)}"><span class="hint">Estimated at ${rm(i.low)} to ${rm(i.high)} per person</span></div>`).join('');
}
function drawBudget() {
  const s = state.site, n = state.people, acc = accomTotal();
  $$('[data-people]').forEach(i => { if (i !== document.activeElement) i.value = n; });
  if ($('#b-total') !== document.activeElement) $('#b-total').value = acc;
  $('#b-hint').textContent = state.total === null
    ? `Placeholder: ${rm(midAccom())} per person for ${s.expected} people. Our planned range is ${rm(s.accomLow)} to ${rm(s.accomHigh)} each.`
    : `Our planned range is ${rm(s.accomLow)} to ${rm(s.accomHigh)} per person.`;
  const lines = [{ label: 'Accommodation', v: acc / n }, ...s.items.map(i => ({ label: i.label, v: itemValue(i) }))];
  s.items.forEach((i, k) => { $('#b-o' + k).textContent = rm(itemValue(i)); });
  const per = lines.reduce((t, l) => t + l.v, 0), scale = Math.max(per, s.target) * 1.08;
  $('#t-per').textContent = rm(per);
  $('#t-all').textContent = rm(per * n);
  $('#t-goal').innerHTML = `<span style="left:${s.target / scale * 100}%">Target ${rm(s.target)}</span>`;
  $('#t-track').innerHTML = lines.map((l, k) => `<i style="width:${l.v / scale * 100}%;background:${COLORS[k % COLORS.length]}"></i>`).join('');
  const gap = Math.round((s.target - per) * 100) / 100;
  $('#t-verdict').textContent = gap === 0 ? 'Exactly on target.' : gap > 0 ? `${rm(gap)} under the target per person.` : `${rm(-gap)} over the target per person.`;
  $('#t-verdict').style.color = gap < 0 ? 'var(--bad)' : '';
  $('#t-lines').innerHTML = lines.map((l, k) => `<li><i style="background:${COLORS[k % COLORS.length]}"></i><span>${esc(l.label)}</span><b>${rm(l.v)}</b></li>`).join('');
}
function setPeople(n) {
  state.people = Math.min(200, Math.max(1, Math.round(n) || 1));
  state.touched = true;
  drawBudget(); drawVillas();
}

// ---------- weekend votes ----------
const weekends = () => (state.weekends?.length || state.live ? state.weekends || [] : WEEKENDS).slice()
  .sort((a, b) => hasDate(a) && hasDate(b) ? a.start.localeCompare(b.start) : byOrder(a, b));
const interest = () => $('#voteform [name=interest]:checked')?.value;

function drawVoteForm() {
  if (!state.weekends) { $('#v-weeks').innerHTML = '<div class="skel" style="height:78px"></div><div class="skel" style="height:78px"></div>'; return; }
  const list = weekends(), dated = list.filter(hasDate), closed = state.site.votingOpen === false;
  $('#v-weeks').innerHTML = list.map(w => hasDate(w)
    ? `<label class="opt"><input type="checkbox" value="${esc(w.id)}" ${state.chosen.has(w.id) ? 'checked' : ''}><span>${esc(weekendDate(w))}<small>${esc([weekendDays(w), w.label, w.note].filter(Boolean).join(' · '))}</small></span></label>`
    : `<div class="opt off"><span>${esc(w.label)}<small>Date to be confirmed</small></span></div>`).join('') || '<p class="hint">No weekends proposed yet.</p>';
  const off = interest() === 'no';
  $('#v-weeks').classList.toggle('dim', off);
  $$('#v-weeks input').forEach(i => { i.disabled = off || closed; });
  const note = $('#v-note');
  note.className = state.mine.vote ? 'note good' : 'note';
  note.textContent = closed ? 'Voting is closed. Thank you to everyone who answered.'
    : state.mine.vote ? 'Your vote is in. Change anything below and submit again to update it.'
    : !dated.length ? 'The proposed weekends are not confirmed yet. You can tell us if you are interested now, then come back to pick your weekends.' : '';
  note.hidden = !note.textContent;
  $('#v-send').disabled = closed || !store;
  if (!$('#v-send').classList.contains('busy')) $('#v-send').textContent = state.mine.vote ? 'Update my availability' : 'Submit my availability';
}
const bar = (label, sub, n, max, top, badge) => `<li class="${top ? 'top' : ''}"><div class="rowl"><span>${label}${top ? `<span class="tagb">${star}${badge}</span>` : ''}${sub ? `<small>${sub}</small>` : ''}</span><span>${n}</span></div><div class="bg"><i style="width:${max ? n / max * 100 : 0}%"></i></div></li>`;

function drawVoteResults() {
  const t = state.votes;
  const count = k => t ? t.filter(v => v.interest === k).length : '–';
  $('#v-stats').innerHTML = `<div><b>${t ? t.length : '–'}</b><span>${t?.length === 1 ? 'response' : 'responses'} so far</span></div><div><b>${count('yes')}</b><span>interested in joining</span></div><div><b>${count('maybe')}</b><span>still a maybe</span></div>`;
  if (!t || !state.weekends) { $('#v-bars').innerHTML = `<li>${loading}</li>`; return; }
  const list = weekends().map(w => ({ w, n: t.filter(v => v.weekends.includes(w.id)).length }));
  const max = Math.max(0, ...list.map(x => x.n)), ties = list.filter(x => x.n === max).length;
  $('#v-bars').innerHTML = (max ? '' : '<li>No weekends have votes yet. Be the first to pick yours.</li>') +
    list.map(({ w, n }) => bar(esc(hasDate(w) ? weekendDate(w) : w.label), esc(hasDate(w) ? w.label : 'Date to be confirmed'), n, t.length, max > 0 && n === max, ties > 1 ? 'Tied for most' : 'Most available')).join('');
}

// ---------- RSVP ----------
function drawRsvp() {
  const sel = $('#r-villa'), keep = state.rsvpVilla ?? sel.value, list = villas();
  sel.innerHTML = '<option value="">No preference</option>' + list.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('');
  sel.value = list.some(v => v.id === keep) ? keep : '';
  const closed = state.site.rsvpOpen === false, note = $('#r-note');
  note.className = state.mine.rsvp ? 'note good' : 'note';
  note.textContent = closed ? 'RSVPs are closed. Message the organisers if your plans change.' : state.mine.rsvp ? 'Your RSVP is in. Send it again to change your answer.' : '';
  note.hidden = !note.textContent;
  $('#r-send').disabled = closed || !store;
  if (!$('#r-send').classList.contains('busy')) $('#r-send').textContent = state.mine.rsvp ? 'Update my RSVP' : 'Send my RSVP';
  const t = state.rsvps, c = k => t ? t.filter(r => r.status === k).length : '–';
  $('#r-stats').innerHTML = `<div><b>${c('yes')}</b><span>joining</span></div><div><b>${c('maybe')}</b><span>maybe</span></div><div><b>${c('no')}</b><span>can't make it</span></div>`;
  const pref = list.map(v => ({ v, n: (t || []).filter(r => r.villa === v.id && r.status !== 'no').length })).filter(x => x.n), max = Math.max(0, ...pref.map(x => x.n));
  $('#r-pref').innerHTML = !t ? '' : !t.length ? '<p class="note" style="margin-top:28px">No RSVPs yet. Yours could be the first.</p>'
    : pref.length ? `<h3 style="margin-top:36px">Preferred stays</h3><ul class="bars" style="margin-top:18px">${pref.map(x => bar(esc(x.v.name), '', x.n, t.length, x.n === max && pref.length > 1, 'Favourite')).join('')}</ul>` : '';
}

// ---------- submitting ----------
function fault(id, text, field) {
  $('#' + id).textContent = text;
  field?.setAttribute('aria-invalid', !!text);
  return !!text;
}
async function send(btn, work, done) {
  const label = btn.textContent;
  btn.disabled = true; btn.classList.add('busy'); btn.textContent = 'Sending…';
  try { await work(); btn.classList.remove('busy'); done(); }
  catch (e) { console.error(e); btn.classList.remove('busy'); btn.disabled = false; btn.textContent = label; toast(errorText(e), true); return e; }
}
$('#voteform').addEventListener('submit', async e => {
  e.preventDefault();
  if (!store || $('#v-send').disabled) return;
  const name = $('#v-name'), want = interest(), ids = weekends().filter(w => hasDate(w)).map(w => w.id);
  const picked = want === 'no' ? [] : ids.filter(i => state.chosen.has(i));
  const bad = [fault('v-name-e', nameError(name.value), name), fault('v-int-e', want ? '' : 'Choose yes, maybe or no.'),
    fault('v-week-e', want && want !== 'no' && ids.length && !picked.length ? 'Choose at least one weekend, or answer No above.' : '')];
  if (bad.some(Boolean)) { $('#voteform [aria-invalid=true], #voteform .err:not(:empty)')?.scrollIntoView({ block: 'center' }); return; }
  const vote = { name: name.value, interest: want, weekends: picked };
  const err = await send($('#v-send'), () => store.submitVote(vote), () => { state.mine.vote = vote; clearDraft('vote'); toast('Vote saved. Thank you!'); drawVoteForm(); });
  if (String(err?.message).includes('NAME_TAKEN')) fault('v-name-e', errorText(err), name);
});
$('#rsvpform').addEventListener('submit', async e => {
  e.preventDefault();
  if (!store || $('#r-send').disabled) return;
  const name = $('#r-name'), status = $('#rsvpform [name=status]:checked')?.value;
  if ([fault('r-name-e', nameError(name.value), name), fault('r-st-e', status ? '' : 'Choose an answer.')].some(Boolean)) { $('#rsvpform .err:not(:empty)').scrollIntoView({ block: 'center' }); return; }
  const rsvp = { name: name.value, status, villa: $('#r-villa').value, comment: $('#r-comment').value.trim() };
  const err = await send($('#r-send'), () => store.submitRsvp(rsvp), () => { state.mine.rsvp = rsvp; clearDraft('rsvp'); toast('RSVP saved. See you there, hopefully!'); drawRsvp(); });
  if (String(err?.message).includes('NAME_TAKEN')) fault('r-name-e', errorText(err), name);
});

// Unsent answers survive a refresh.
const DRAFT = 'andromeda-draft-';
const clearDraft = k => { try { sessionStorage.removeItem(DRAFT + k); } catch { /* storage blocked */ } };
const saveDraft = (k, v) => { try { sessionStorage.setItem(DRAFT + k, JSON.stringify(v)); } catch { /* storage blocked */ } };
const readDraft = k => { try { return JSON.parse(sessionStorage.getItem(DRAFT + k)); } catch { return null; } };
function fillVote(v) {
  $('#v-name').value = v.name || '';
  $$('#voteform [name=interest]').forEach(r => { r.checked = r.value === v.interest; });
  state.chosen = new Set(v.weekends || []);
}
function fillRsvp(r) {
  $('#r-name').value = r.name || '';
  $$('#rsvpform [name=status]').forEach(x => { x.checked = x.value === r.status; });
  state.rsvpVilla = r.villa || '';
  $('#r-comment').value = r.comment || '';
}
$('#voteform').addEventListener('input', e => {
  if (e.target.type === 'checkbox') { state.chosen[e.target.checked ? 'add' : 'delete'](e.target.value); fault('v-week-e', ''); }
  if (e.target.name === 'interest') { fault('v-int-e', ''); fault('v-week-e', ''); drawVoteForm(); }
  if (e.target.id === 'v-name') fault('v-name-e', '', e.target);
  saveDraft('vote', { name: $('#v-name').value, interest: interest(), weekends: [...state.chosen] });
});
$('#rsvpform').addEventListener('input', e => {
  if (e.target.name === 'status') fault('r-st-e', '');
  if (e.target.id === 'r-name') fault('r-name-e', '', e.target);
  state.rsvpVilla = $('#r-villa').value;
  saveDraft('rsvp', { name: $('#r-name').value, status: $('#rsvpform [name=status]:checked')?.value, villa: state.rsvpVilla, comment: $('#r-comment').value });
});

// ---------- clicks and navigation ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button,a');
  if (!t) return;
  if (t.dataset.step) setPeople(state.people + Number(t.dataset.step));
  if (t.dataset.view) {
    state.view = t.dataset.view;
    $$('#views button').forEach(b => b.setAttribute('aria-pressed', b === t));
    drawVillas();
  }
  if (t.dataset.detail) openDetail(t.dataset.detail);
  if (t.dataset.go) { const r = $('.rail', t.parentNode); r.scrollBy({ left: r.clientWidth * t.dataset.go, behavior: 'smooth' }); }
  if ('close' in t.dataset) t.closest('dialog').close();
  if (t.dataset.use) {
    state.pick = t.dataset.use;
    drawBudgetForm(); drawBudget();
    $('#detail').close();
    $('#budget').scrollIntoView();
  }
  if (t.closest('#nav')) menu(false);
});
$('#detail').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$$('[data-people]').forEach(i => {
  i.addEventListener('input', () => { if (i.value > 0) setPeople(i.value); });
  i.addEventListener('blur', () => { i.value = state.people; });
});
$('#calc').addEventListener('submit', e => e.preventDefault());
$('#calc').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.item) state.slider[t.dataset.item] = Number(t.value);
  if (t.id === 'b-villa') { state.pick = t.value; state.total = t.value ? villas().find(v => v.id === t.value).price : null; }
  if (t.id === 'b-total') { state.total = Math.min(999999, Math.max(0, Number(t.value) || 0)); state.pick = ''; $('#b-villa').value = ''; }
  if (!t.dataset.people && t.id !== 'people2') drawBudget();
});
$('#b-total').addEventListener('blur', drawBudget);

const top = $('#top');
const menu = open => { top.classList.toggle('open', open); $('#menu').setAttribute('aria-expanded', open); };
$('#menu').addEventListener('click', () => menu(!top.classList.contains('open')));
addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
const onScroll = () => top.classList.toggle('solid', scrollY > 60);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

let adminPage;
async function route() {
  const on = location.hash === '#admin' || (/\/admin\/?$/.test(location.pathname) && !location.hash);
  $('#site').hidden = on;
  $('#admin').hidden = !on;
  ((on && $('#calcslot')) || $('#budget .wrap')).append($('.calc'));
  if (!on) { drawPath(); if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView(); return; }
  scrollTo(0, 0);
  try { adminPage ||= (await import('./admin.js')).start($('#admin'), ready); }
  catch (e) { console.error(e); toast(errorText(e), true); }
}
addEventListener('hashchange', route);

// ---------- start ----------
function drawAll() { drawSite(); drawVillas(); drawBudgetForm(); drawBudget(); drawVoteForm(); drawVoteResults(); drawRsvp(); }
function failed(e) {
  console.error(e);
  if (failed.shown) return;
  failed.shown = true;
  const text = errorText(e);
  if (!state.villas) $('#villas').innerHTML = `<div class="empty"><p>The stays could not be loaded. ${esc(text)}</p><p style="margin-top:16px"><button type="button" class="btn" onclick="location.reload()">Try again</button></p></div>`;
  if (!state.votes) { $('#v-bars').innerHTML = '<li>The results could not be loaded.</li>'; $('#v-weeks').innerHTML = '<p class="hint">The weekends could not be loaded.</p>'; }
  toast(text, true);
}
const HANDLERS = {
  settings({ site, hero }) { state.live = !!site; state.site = { ...SITE, ...site }; drawHero(hero); drawAll(); },
  villas(r) { state.villas = r; drawVillas(); drawBudgetForm(); drawBudget(); drawRsvp(); },
  weekends(r) { state.weekends = r; drawVoteForm(); drawVoteResults(); },
  voteTallies(r) { state.votes = r; drawVoteResults(); },
  rsvpTallies(r) { state.rsvps = r; drawRsvp(); }
};
const ready = openStore();
$('#preview').hidden = !isPreview;
drawAll();
{ const v = readDraft('vote'), r = readDraft('rsvp'); if (v) fillVote(v); if (r) fillRsvp(r); }
route();
ready.then(async s => {
  s.watch((k, rows) => HANDLERS[k](rows), failed);
  try {
    state.mine = await s.mine();
    if (state.mine.vote && !readDraft('vote')) fillVote(state.mine.vote);
    if (state.mine.rsvp && !readDraft('rsvp')) fillRsvp(state.mine.rsvp);
  } catch (e) { console.warn(e); }
  store = s;
  drawVoteForm(); drawRsvp();
}).catch(failed);
