// Secret Santa : la vraie fonction Netlify tourne ici avec une fausse base et de faux téléphones.
// Rien ne sort de la page : fetch et web-push sont remplacés.
const results = [];
const eq = (a, b, m) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' attendu ' + JSON.stringify(b) + ', obtenu ' + JSON.stringify(a)); };
const ok = (x, m) => { if (!x) throw new Error(m || 'condition fausse'); };
const test = async (name, fn) => { try { await fn(); results.push({ name, ok: true }); } catch (e) { results.push({ name, ok: false, err: String((e && e.message) || e) }); } };

let subs, sent, recus, info;
window.Netlify = { env: { get: (k) => k === 'VAPID_PRIVATE_KEY' ? 'cle-de-test' : 'sb_test' } };
window.faussePush = async (sub, payload, o) => { recus.push(Object.assign({ person: sub.person, ttl: o.TTL }, JSON.parse(payload))); };
const rep = (status, data) => new Response(data === undefined ? null : JSON.stringify(data), { status });
const vraiFetch = window.fetch.bind(window);
window.fetch = async (url, o) => {
  const u = new URL(url), table = u.pathname.split('/').pop(), m = (o && o.method) || 'GET';
  if (table === 'qg_push' && m === 'GET') return rep(200, subs);
  if (table === 'qg_items' && m === 'GET') return rep(200, info ? [{ id: 'santa', data: info }] : []);
  if (table === 'qg_push_sent' && m === 'POST') { const e = JSON.parse(o.body).event; if (sent.has(e)) return rep(409, {}); sent.add(e); return rep(201); }
  throw new Error('appel inattendu ' + m + ' ' + url);
};
const L = await import('../netlify/lib/santa.mjs');
const { default: santa } = await import('../netlify/functions/santa.mjs');
const J = L.JOUEURS;
const jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());
const abonne = (person) => ({ endpoint: person, person, sub: { endpoint: person, person }, sent_day: jour, sent_count: 5 });
const raz = (row, noms) => { subs = (noms || J).map(abonne); sent = new Set(); recus = []; info = row; };
const appel = async (b) => { const r = await santa(new Request('https://x.test/', { method: 'POST', body: JSON.stringify(b) })); return [r.status, await r.json()]; };
const LANCE = { id: 'santa', status: 'open' };

await test('tirage : 3 duos et 1 trio, chacun une seule fois, sur 400 clés', async () => {
  for (let i = 0; i < 400; i++) { const { duos } = await L.tirage('k' + i); eq(duos.map((d) => d.length), [2, 2, 2, 3]); eq(duos.flat().sort(), [...J].sort()); }
});
await test('tirage : 9 personnes différentes à gâter, jamais soi ni son duo, sur 400 clés', async () => {
  for (let i = 0; i < 400; i++) {
    const { duos, cibles } = await L.tirage('c' + i);
    eq(Object.values(cibles).sort(), [...J].sort());
    J.forEach((n) => { const d = duos.find((x) => x.includes(n)); ok(cibles[n] !== n && !d.includes(cibles[n]), n + ' gâte ' + cibles[n]); });
  }
});
await test('tirage : stable pour une clé, différent d’une clé à l’autre, sans clé il refuse', async () => {
  eq(await L.tirage('a'), await L.tirage('a'));
  ok(JSON.stringify(await L.tirage('a')) !== JSON.stringify(await L.tirage('b')));
  let refus = false; try { await L.tirage(''); } catch (e) { refus = true; } ok(refus);
});
await test('tirage : équilibré (chacun peut tomber sur tout le monde, à peu près autant)', async () => {
  const n = {}; for (let i = 0; i < 1600; i++) { const x = (await L.tirage('r' + i)).cibles.Romain; n[x] = (n[x] || 0) + 1; }
  eq(Object.keys(n).length, 8); Object.keys(n).forEach((x) => ok(n[x] > 140 && n[x] < 260, x + ' ' + n[x]));
});
await test('règle : la vérification refuse un tirage faux', () => {
  const duos = [['Alice', 'Axel'], ['Bastien', 'Clement'], ['Elodie', 'Fabrice'], ['Karla', 'Margaud', 'Romain']];
  const bon = { Alice: 'Bastien', Axel: 'Clement', Bastien: 'Elodie', Clement: 'Fabrice', Elodie: 'Karla', Fabrice: 'Margaud', Karla: 'Alice', Margaud: 'Axel', Romain: 'Romain' };
  ok(!L.valide(duos, bon), 'soi-même'); ok(!L.valide(duos, Object.assign({}, bon, { Romain: 'Karla' })), 'son trio'); ok(!L.valide(duos, Object.assign({}, bon, { Romain: 'Bastien' })), 'deux fois la même');
});
await test('avant le lancement : rien ne sort et rien ne part', async () => {
  raz(null); eq((await appel({ nom: 'Romain' }))[0], 403); eq((await appel({ prevenir: true }))[0], 403); eq(recus.length, 0); eq(sent.size, 0);
  raz({ id: 'santa', status: 'none' }); eq((await appel({ nom: 'Romain' }))[0], 403);
});
await test('vérification : dit que tout va bien sans rien révéler', async () => {
  raz(null); eq(await appel({ verifier: true }), [200, { ok: true, joueurs: 9, equipes: [2, 2, 2, 3] }]);
});
await test('après le lancement : chacun a son duo et sa personne, cohérents entre eux', async () => {
  raz(LANCE); const { duos, cibles } = await L.tirage('cle-de-test');
  for (const n of J) { const [s, r] = await appel({ nom: n }); eq(s, 200); eq(r.cible, cibles[n]); eq(r.duos, duos); ok(!r.duo.includes(n) && !r.duo.includes(r.cible)); eq(Object.keys(r), ['duo', 'cible', 'duos']); }
  eq((await appel({ nom: 'Manu' }))[0], 400); eq((await appel({}))[0], 400);
});
await test('notification : les 9 joueurs une seule fois, même plafond atteint, jamais Manu', async () => {
  raz(LANCE, J.concat('Manu')); eq((await appel({ prevenir: true }))[1].sent, 9); eq((await appel({ prevenir: true }))[1].skipped, 'déjà envoyée');
  eq(recus.map((x) => x.person).sort(), [...J].sort()); ok(recus.every((x) => x.title === 'Secret Santa' && x.ttl === 43200));
});
await test('les autres notifications respectent toujours le plafond de 5 par jour', async () => {
  const { sendToBand } = await import('../netlify/lib/push.mjs');
  raz(null); const r = await sendToBand(() => ({ title: 't', body: 'b' })); eq([r.sent, r.capped, 'reached' in r], [0, 9, false]);
});

document.getElementById('summary').textContent = results.filter((x) => x.ok).length + ' / ' + results.length + ' tests passent';
document.getElementById('list').innerHTML = results.map((x) => '<li>' + (x.ok ? 'ok : ' : 'ÉCHEC : ') + x.name + '</li>').join('');
await vraiFetch('/resultat', { method: 'POST', body: JSON.stringify(results) });
