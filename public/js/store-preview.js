// Preview mode: the same functions as store-firebase.js, kept in this browser only.
import { cleanName, nameKey } from './util.js';
import { SITE, VILLAS, WEEKENDS } from './defaults.js';

const KEY = 'andromeda-preview';

export async function create() {
  let data = { site: SITE, hero: '', villas: VILLAS, weekends: WEEKENDS, votes: [], rsvps: [] };
  try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* storage blocked */ }
  const listeners = new Set();
  let me = 'this-browser';

  function changed() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); }
    catch (e) { if (e.name === 'QuotaExceededError') throw new Error('TOO_LARGE'); }
    listeners.forEach(f => f());
  }
  const copy = v => JSON.parse(JSON.stringify(v));
  const listen = f => { listeners.add(f); f(); return () => listeners.delete(f); };

  function submit(list, entry) {
    const key = nameKey(entry.name);
    if (data[list].some(r => r.nameKey === key && r.id !== me)) throw new Error('NAME_TAKEN');
    data[list] = [...data[list].filter(r => r.id !== me), { ...entry, name: cleanName(entry.name), nameKey: key, updatedAt: Date.now(), id: me }];
    changed();
  }
  const put = (list, row) => {
    const i = data[list].findIndex(r => r.id === row.id);
    data[list] = i < 0 ? [...data[list], row] : data[list].map(r => r.id === row.id ? row : r);
    changed();
  };
  const drop = (list, id) => { data[list] = data[list].filter(r => r.id !== id); changed(); };

  return {
    watch: emit => listen(() => {
      const d = copy(data);
      emit('settings', { site: d.site, hero: d.hero });
      emit('villas', d.villas);
      emit('weekends', d.weekends);
      emit('voteTallies', d.votes.map(({ interest, weekends }) => ({ interest, weekends })));
      emit('rsvpTallies', d.rsvps.map(({ status, villa }) => ({ status, villa })));
    }),
    mine: async () => copy({ vote: data.votes.find(r => r.id === me), rsvp: data.rsvps.find(r => r.id === me) }),
    submitVote: async v => submit('votes', v),
    submitRsvp: async r => submit('rsvps', r),
    adminSession: async () => null,
    signIn: async () => 'Preview admin',
    signOut: async () => {},
    seed: async () => {},
    watchResponses: emit => listen(() => { emit('votes', copy(data.votes)); emit('rsvps', copy(data.rsvps)); }),
    saveSite: async s => { data.site = s; changed(); },
    saveHero: async p => { data.hero = p; changed(); },
    saveVilla: async v => put('villas', v),
    deleteVilla: async id => drop('villas', id),
    saveWeekend: async w => put('weekends', w),
    deleteWeekend: async id => drop('weekends', id),
    deleteVote: async r => drop('votes', r.id),
    deleteRsvp: async r => drop('rsvps', r.id)
  };
}
