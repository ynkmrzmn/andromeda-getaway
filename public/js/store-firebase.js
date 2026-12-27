import { firebaseConfig, useEmulators } from './config.js';
import { cleanName, nameKey } from './util.js';
import { SITE, VILLAS, WEEKENDS } from './defaults.js';

const CDN = 'https://www.gstatic.com/firebasejs/12.19.0/';
const LIVE = ['villas', 'weekends', 'voteTallies', 'rsvpTallies'];

export async function create() {
  const [A, U, F] = await Promise.all(['app', 'auth', 'firestore'].map(m => import(`${CDN}firebase-${m}.js`)));

  // The admin signs in on a separate app instance, so an organiser can still vote as themselves.
  function connect(name) {
    const app = A.initializeApp(firebaseConfig, name);
    const auth = U.getAuth(app), db = F.getFirestore(app);
    if (useEmulators && location.hostname === 'localhost') {
      U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
    }
    return { auth, db };
  }
  const pub = connect('public');
  let adm;
  const admin = () => adm ||= connect('admin');

  const rows = snap => snap.docs.map(d => ({ ...d.data(), id: d.id }));

  function watch(emit, fail) {
    const stops = LIVE.map(c => F.onSnapshot(F.collection(pub.db, c), s => emit(c, rows(s)), fail));
    stops.push(F.onSnapshot(F.collection(pub.db, 'settings'), s => {
      const all = Object.fromEntries(rows(s).map(r => [r.id, r]));
      emit('settings', { site: all.site || null, hero: all.hero?.photo || '' });
    }, fail));
    return () => stops.forEach(f => f());
  }

  async function mine() {
    await pub.auth.authStateReady();
    const u = pub.auth.currentUser;
    if (!u) return {};
    const [v, r] = await Promise.all(['votes', 'rsvps'].map(c => F.getDoc(F.doc(pub.db, c, u.uid))));
    return { vote: v.data(), rsvp: r.data() };
  }

  // Writes the private entry, its nameless public tally and the name lock together, or not at all.
  async function submit(kind, entry, tally) {
    await pub.auth.authStateReady();
    const user = pub.auth.currentUser || (await U.signInAnonymously(pub.auth)).user;
    const uid = user.uid, key = nameKey(entry.name), { db } = pub;
    const main = F.doc(db, kind + 's', uid), names = kind + 'Names';
    await F.runTransaction(db, async tx => {
      const old = await tx.get(main);
      let lock;
      try { lock = await tx.get(F.doc(db, names, key)); }
      catch (e) { throw e.code === 'permission-denied' ? new Error('NAME_TAKEN') : e; }
      if (lock.exists() && lock.data().uid !== uid) throw new Error('NAME_TAKEN');
      tx.set(main, { ...entry, name: cleanName(entry.name), nameKey: key, updatedAt: F.serverTimestamp() });
      tx.set(F.doc(db, kind + 'Tallies', uid), tally);
      if (!lock.exists()) tx.set(F.doc(db, names, key), { uid });
      if (old.exists() && old.data().nameKey !== key) tx.delete(F.doc(db, names, old.data().nameKey));
    });
  }

  async function remove(kind, row) {
    const { db } = admin(), b = F.writeBatch(db);
    b.delete(F.doc(db, kind + 's', row.id));
    b.delete(F.doc(db, kind + 'Tallies', row.id));
    if (row.nameKey) b.delete(F.doc(db, kind + 'Names', row.nameKey));
    await b.commit();
  }

  const put = (coll, { id, ...data }) => F.setDoc(F.doc(admin().db, coll, id), data);

  async function checkAdmin(user) {
    const d = await F.getDoc(F.doc(admin().db, 'admins', user.uid));
    if (d.exists()) return;
    await U.signOut(admin().auth);
    throw new Error('NOT_ADMIN');
  }

  return {
    watch, mine,
    submitVote: v => submit('vote', v, { interest: v.interest, weekends: v.weekends }),
    submitRsvp: r => submit('rsvp', r, { status: r.status, villa: r.villa }),

    async adminSession() {
      await admin().auth.authStateReady();
      const u = admin().auth.currentUser;
      if (!u) return null;
      await checkAdmin(u);
      return u.email;
    },
    async signIn(email, password) {
      const { auth } = admin();
      await U.setPersistence(auth, U.browserSessionPersistence);
      const { user } = await U.signInWithEmailAndPassword(auth, email, password);
      await checkAdmin(user);
      return user.email;
    },
    signOut: () => U.signOut(admin().auth),
    // First admin sign-in: copy the starting content into the empty database.
    async seed() {
      const { db } = admin();
      if ((await F.getDoc(F.doc(db, 'settings', 'site'))).exists()) return;
      const b = F.writeBatch(db);
      b.set(F.doc(db, 'settings', 'site'), SITE);
      for (const { id, ...v } of VILLAS) b.set(F.doc(db, 'villas', id), v);
      for (const { id, ...w } of WEEKENDS) b.set(F.doc(db, 'weekends', id), w);
      await b.commit();
    },
    watchResponses(emit, fail) {
      const { db } = admin();
      const tidy = s => rows(s).map(r => ({ ...r, updatedAt: r.updatedAt?.toMillis() || Date.now() }));
      const stops = ['votes', 'rsvps'].map(c => F.onSnapshot(F.collection(db, c), s => emit(c, tidy(s)), fail));
      return () => stops.forEach(f => f());
    },
    saveSite: site => { const { id, ...data } = site; return F.setDoc(F.doc(admin().db, 'settings', 'site'), data); },
    saveHero: photo => F.setDoc(F.doc(admin().db, 'settings', 'hero'), { photo }),
    saveVilla: v => put('villas', v),
    deleteVilla: id => F.deleteDoc(F.doc(admin().db, 'villas', id)),
    saveWeekend: w => put('weekends', w),
    deleteWeekend: id => F.deleteDoc(F.doc(admin().db, 'weekends', id)),
    deleteVote: row => remove('vote', row),
    deleteRsvp: row => remove('rsvp', row)
  };
}
