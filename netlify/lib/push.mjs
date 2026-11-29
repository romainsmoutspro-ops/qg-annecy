// QG Annecy : boîte à outils commune aux fonctions de notification.
// Les téléphones abonnés sont dans la table privée qg_push de Supabase ; on y accède avec la clé
// secrète du projet (variable SUPABASE_SERVICE_ROLE_KEY dans Netlify, jamais dans le code).
import webpush from 'web-push';

export const SUPABASE_URL = 'https://ggwtnupalbfjckppcntr.supabase.co';
export const VAPID_PUBLIC_KEY = 'BPkbU_jEfisJcR4epQjGswd4Y_UYtJyIQ4b2a_6eb9rsenDxOQmvOhcEb9Cj-LtfsWjRA_g4weE-_VZ3o0sclVw';
const VAPID_SUBJECT = 'https://operation-reblochon-annecy.netlify.app';
export const MAX_PER_DAY = 5;

export const env = (k) => {
  try { if (globalThis.Netlify && globalThis.Netlify.env) { const v = globalThis.Netlify.env.get(k); if (v) return v; } } catch (e) { /* rien */ }
  return process.env[k] || '';
};
export const ready = () => !!(env('VAPID_PRIVATE_KEY') && env('SUPABASE_SERVICE_ROLE_KEY'));
export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

// Jour en cours à Paris, au format AAAA-MM-JJ (le plafond quotidien suit l'heure française).
export const parisDay = (d) => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d || new Date());
export const eur = (n) => (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' €';
export const cut = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

function headers(extra) {
  const key = env('SUPABASE_SERVICE_ROLE_KEY');
  const h = { apikey: key, 'Content-Type': 'application/json' };
  if (!key.startsWith('sb_')) h.Authorization = 'Bearer ' + key; // anciennes clés (JWT) : il faut aussi l'en-tête Authorization
  return Object.assign(h, extra || {});
}
export async function db(path, opts) {
  opts = opts || {};
  return fetch(SUPABASE_URL + '/rest/v1/' + path, Object.assign({}, opts, { headers: headers(opts.headers) }));
}

// Lit des éléments de la base partagée (photos, dingueries, dépenses, infos…).
export async function getItems(kind, ids) {
  const list = ids.map((x) => '"' + String(x).replace(/"/g, '') + '"').join(',');
  const r = await db('qg_items?select=id,data&kind=eq.' + encodeURIComponent(kind) + '&id=in.(' + encodeURIComponent(list) + ')');
  if (!r.ok) throw new Error('lecture ' + r.status);
  return (await r.json()).map((row) => row.data);
}

// Un événement ne part qu'une fois : le premier appel le réserve, les suivants sont ignorés.
export async function claim(event) {
  const r = await db('qg_push_sent', { method: 'POST', body: JSON.stringify({ event }), headers: { Prefer: 'return=minimal' } });
  if (r.status === 409) return false;
  if (!r.ok) throw new Error('réservation ' + r.status);
  return true;
}

// Envoie à chaque téléphone abonné. message(person) renvoie { title, body, tag } ou null pour l'ignorer.
// Plafond : MAX_PER_DAY notifications par téléphone et par jour (heure de Paris).
export async function sendToBand(message) {
  const r = await db('qg_push?select=endpoint,person,sub,sent_day,sent_count');
  if (!r.ok) throw new Error('abonnés ' + r.status);
  const subs = await r.json();
  const today = parisDay();
  const vapid = { subject: VAPID_SUBJECT, publicKey: VAPID_PUBLIC_KEY, privateKey: env('VAPID_PRIVATE_KEY') };
  const stats = { sent: 0, capped: 0, skipped: 0, removed: 0, failed: 0 };
  await Promise.all(subs.map(async (s) => {
    const msg = message(s.person);
    if (!msg) { stats.skipped++; return; }
    const count = s.sent_day === today ? s.sent_count : 0;
    if (count >= MAX_PER_DAY) { stats.capped++; return; }
    const payload = JSON.stringify({ title: msg.title || 'QG Annecy', body: msg.body || '', tag: msg.tag || '', url: msg.url || './' });
    try {
      await webpush.sendNotification(s.sub, payload, { TTL: 6 * 3600, urgency: 'normal', vapidDetails: vapid });
      stats.sent++;
      await db('qg_push?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'PATCH', body: JSON.stringify({ sent_day: today, sent_count: count + 1 }), headers: { Prefer: 'return=minimal' } });
    } catch (e) {
      // 404 / 410 : le téléphone s'est désabonné ou a réinstallé l'appli, on l'oublie.
      if (e && (e.statusCode === 404 || e.statusCode === 410)) {
        stats.removed++;
        await db('qg_push?endpoint=eq.' + encodeURIComponent(s.endpoint), { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      } else stats.failed++;
    }
  }));
  return stats;
}
