export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ENT[c]);

export const cleanName = s => String(s).normalize('NFC').replace(/[’‘`]/g, "'").replace(/\s+/g, ' ').trim();
// Must match nameKey() in firestore.rules
export const nameKey = s => cleanName(s).toLowerCase().replace(/[ ./'-]+/g, '');
export function nameError(s) {
  const n = cleanName(s);
  if (!n) return 'Enter your name.';
  if (nameKey(n).length < 2 || !/\p{L}/u.test(n)) return 'Enter your full name, at least two letters.';
  if (n.length > 60) return 'Keep the name under 60 characters.';
  return '';
}

export const rm = v => 'RM' + (Math.round(v * 100) / 100).toLocaleString('en-MY', {
  minimumFractionDigits: Math.abs(v - Math.round(v)) < .005 ? 0 : 2, maximumFractionDigits: 2
});
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmt = (d, o) => d.toLocaleDateString('en-GB', o);
export const hasDate = w => /^\d{4}-\d\d-\d\d$/.test(w.start || '');
export function weekendDate(w) {
  if (!hasDate(w)) return 'Date to be confirmed';
  const a = day(w.start), full = { day: 'numeric', month: 'short', year: 'numeric' };
  if (!w.end || w.end === w.start) return fmt(a, full);
  const b = day(w.end);
  if (a.getFullYear() !== b.getFullYear()) return `${fmt(a, full)} – ${fmt(b, full)}`;
  if (a.getMonth() !== b.getMonth()) return `${fmt(a, { day: 'numeric', month: 'short' })} – ${fmt(b, full)}`;
  return `${a.getDate()}–${fmt(b, full)}`;
}
export function weekendDays(w) {
  if (!hasDate(w)) return '';
  const o = { weekday: 'short' }, a = fmt(day(w.start), o);
  return w.end && w.end !== w.start ? `${a} to ${fmt(day(w.end), o)}` : a;
}

const host = u => { try { const x = new URL(u); return x.protocol === 'https:' ? x.hostname : ''; } catch { return ''; } };
export const safeLink = u => host(u) ? u : '';
export const isTikTok = u => /(^|\.)tiktok\.com$/.test(host(u));
export const isMaps = u => /(^|\.)(google\.[a-z.]+|goo\.gl)$/.test(host(u));
export const safePhoto = u => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u) || host(u) ? u : '';

export function toast(text, bad = false) {
  const t = $('#toast');
  t.textContent = text;
  t.className = bad ? 'show bad' : 'show';
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.className = ''; }, 4500);
}

export function errorText(e) {
  const c = String(e?.code || e?.message || '');
  if (c.includes('NAME_TAKEN')) return 'This name has already been submitted from another device. If that was you, make the change on that device, or ask the organiser to clear the earlier entry.';
  if (c.includes('permission-denied')) return 'The database refused this. The form may have just been closed, or the security rules have not been deployed yet.';
  if (c.includes('unavailable') || c.includes('network') || c.includes('offline')) return 'No connection to the database. Check your internet and try again.';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found') || c.includes('invalid-email')) return 'That email and password do not match an admin account.';
  if (c.includes('NOT_ADMIN')) return 'This account exists but has no admin access. Add its user ID to the admins collection in Firestore.';
  if (c.includes('too-many-requests')) return 'Too many attempts. Wait a few minutes, then try again.';
  if (c.includes('operation-not-allowed') || c.includes('configuration-not-found')) return 'This sign-in method is not switched on in Firebase Authentication yet.';
  if (c.includes('resource-exhausted')) return 'The database has reached its free daily limit. Try again tomorrow.';
  if (c.includes('TOO_LARGE')) return 'Those photos are too large together. Remove one and try again.';
  return 'Something went wrong. Please try again.';
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
