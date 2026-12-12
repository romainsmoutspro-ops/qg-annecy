// Le QG : logique sans affichage (programme, idées à voter, comptes, roue, spots, tutoriel).
// Tout ici est pur : pas de DOM, pas de réseau. C'est ce que vérifient les tests (tests/run.html).
(function (root) {
  const L = {};

  // ---------------------------------------------------------------- versions
  // Version de l'appli : sert au service worker pour savoir qui doit recharger.
  L.APP_VERSION = 6;
  // Version du tutoriel. On l'augmente quand on veut que tout le monde le revoie une fois.
  L.TUTORIAL_VERSION = 2;
  // seen : dernière version vue enregistrée sur le profil (serveur) ; local : copie sur ce téléphone.
  L.needsTutorial = (seen, local, version) => Math.max(Number(seen) || 0, Number(local) || 0) < (version || L.TUTORIAL_VERSION);
  // Les 5 étapes : [élément mis en avant (data-tuto), titre, texte].
  L.TUTO = [
    ['bande', 'La bande', 'Touche un pote pour voir quand il arrive et ce qu’il ramène.'],
    ['publier', 'Publier', 'Photo, dinguerie, dépense ou idée : tout part du +.'],
    ['programme', 'Le programme', 'Ajoute un créneau à l’heure que tu veux. Les nouvelles idées s’ouvrent chez tout le monde pour le vote.'],
    ['tricount', 'Les comptes', 'Qui doit quoi. Les parts s’ajustent à la personne.'],
    ['moi', 'Moi', 'Ta fiche, l’adresse du QG, le wifi, les spots autour et la roue.']
  ];

  // ---------------------------------------------------------------- petits outils
  L.cents = (v) => {
    const x = parseFloat(String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.'));
    return isFinite(x) ? Math.round(x * 100) : 0;
  };
  L.uniq = (list) => Array.from(new Set((list || []).filter(Boolean)));
  L.setMember = (list, name, on) => { const l = (list || []).filter((n) => n !== name); return on ? l.concat(name) : l; };
  L.waLinkOk = (u) => /^https:\/\/(chat\.whatsapp\.com|wa\.me)\/\S+$/.test(String(u || '').trim());

  // ---------------------------------------------------------------- programme
  // Anciens moments de la v1 -> heures du nouveau programme.
  L.SLOT_TIMES = { matin: '10:00', midi: '12:30', aprem: '15:00', soir: '19:30' };
  // Les idées de la v1 sans jour reçoivent un jour et une heure plausibles ; la bande vote ensuite.
  L.LEGACY_PLACEMENT = {
    i1: ['2026-12-12', '18:30'], // Marché de Noël et vin chaud sur les quais
    i2: ['2026-12-12', '15:00'], // Balade dans la vieille ville et le long des canaux
    i3: ['2026-12-13', '20:00'], // Fondue ou raclette géante
    i4: ['2026-12-12', '12:30'], // Resto savoyard, réservé pour dix
    i5: ['2026-12-12', '22:30'], // Tournée des bars, quai Perrière
    imwiz4ysm0car: ['2026-12-12', '16:30'] // Château du Père Noël (ouvert le samedi)
  };
  L.LEGACY_DEFAULT = ['2026-12-12', '15:00'];
  L.timeOk = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || ''));

  // Convertit les créneaux (proposals) et les idées (ideas) de la v1 en événements.
  // done : identifiants déjà convertis (« p:… », « i:… »), pour ne jamais recréer
  // un événement retiré depuis. Idempotent : relancer ne change rien.
  L.migrateProgram = (input) => {
    const proposals = input.proposals || {}, ideas = input.ideas || [], events = input.events || [];
    const done = new Set(input.done || []), have = new Set(events.map((e) => e.id));
    const days = input.days || null; // clés AAAA-MM-JJ valides (sinon tout est accepté)
    const dayOk = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && (!days || days.includes(d));
    const puts = [], marks = [];
    Object.keys(proposals).sort().forEach((pid) => {
      const key = 'p:' + pid; if (done.has(key)) return;
      marks.push(key);
      const pr = proposals[pid] || {}, m = /^(\d{4}-\d{2}-\d{2})-(matin|midi|aprem|soir)$/.exec(pid);
      const id = 'legacy-p-' + pid;
      if (!m || !String(pr.title || '').trim() || have.has(id)) return;
      puts.push({ id, day: m[1], time: L.SLOT_TIMES[m[2]], title: String(pr.title).trim(), kind: 'plan', by: pr.by || '', going: L.uniq(pr.going), votes: [], seen: [], createdAt: 1, legacy: key });
    });
    ideas.slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach((x) => {
      if (!x || !x.id) return;
      const key = 'i:' + x.id; if (done.has(key)) return;
      marks.push(key);
      const id = 'legacy-i-' + x.id;
      if (!String(x.text || '').trim() || have.has(id)) return;
      const place = L.LEGACY_PLACEMENT[x.id];
      const hasDay = !!(x.day && dayOk(x.day));
      const day = hasDay ? x.day : place ? place[0] : L.LEGACY_DEFAULT[0];
      const time = hasDay && L.SLOT_TIMES[x.moment] ? L.SLOT_TIMES[x.moment] : place ? place[1] : L.LEGACY_DEFAULT[1];
      puts.push({ id, day, time, title: String(x.text).trim(), kind: 'idea', by: x.by || '', going: [], votes: L.uniq(x.votes), seen: [], createdAt: Number(x.at) || 0, legacy: key });
    });
    return { puts, marks };
  };

  L.sortEvents = (list) => list.slice().sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.time < b.time ? -1 : a.time > b.time ? 1 : (a.kind === 'plan' ? -1 : 1)));

  // Idées proposées par les autres que la personne n'a ni vues ni votées, de la plus ancienne à la plus récente.
  L.pendingIdeas = (events, me) => (events || [])
    .filter((e) => e && e.kind === 'idea' && me && e.by !== me && !(e.seen || []).includes(me) && !(e.votes || []).includes(me))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || (a.id < b.id ? -1 : 1))
    .map((e) => e.id);

  // Réponse dans la fenêtre de vote : « Je suis chaud » = vote + vu, « Bof » = vu seulement.
  L.answerIdea = (ev, me, hot) => Object.assign({}, ev, { seen: L.setMember(ev.seen, me, true), votes: hot ? L.setMember(ev.votes, me, true) : (ev.votes || []) });

  // ---------------------------------------------------------------- photos et vidéos
  // Un post porte ses images et vidéos dans media : [{ type: 'image' | 'video', src, path, poster,
  // posterPath, w, h, dur }]. Les posts d'avant la v4 n'ont qu'une photo (src, path).
  L.photoMedia = (p) => (p && p.media && p.media.length ? p.media : [{ type: 'image', src: p && p.src, path: (p && p.path) || '' }]).filter((x) => x && x.src);
  // Posts du fil, du plus récent au plus ancien. L'ancienne version créait une ligne par photo :
  // celles envoyées d'un coup (même personne, même légende, même lieu, moins de 30 s d'écart)
  // sont réunies en un seul post, sans rien changer dans la base.
  L.SAME_POST_MS = 30000;
  L.photoPosts = (photos) => {
    const out = [], lastBy = {};
    (photos || []).slice().sort((a, b) => (a.at || 0) - (b.at || 0)).forEach((p) => {
      const old = !(p.media && p.media.length), prev = lastBy[p.by];
      const same = prev && old && prev.old && p.at > 1e12 && (prev.caption || '') === (p.caption || '') && (prev.place || '') === (p.place || '') && p.at - prev.lastAt <= L.SAME_POST_MS;
      if (same) {
        prev.ids.push(p.id); prev.media = prev.media.concat(L.photoMedia(p)); prev.lastAt = p.at;
        prev.likes = L.uniq(prev.likes.concat(p.likes || []));
        return;
      }
      const post = { id: p.id, ids: [p.id], by: p.by, at: p.at || 0, lastAt: p.at || 0, caption: p.caption || '', place: p.place || '', likes: L.uniq(p.likes), media: L.photoMedia(p), old };
      lastBy[p.by] = post; out.push(post);
    });
    return out.sort((a, b) => b.at - a.at);
  };
  // « une photo », « 3 photos », « une vidéo », « 2 photos et une vidéo »
  L.mediaLabel = (media) => {
    const v = (media || []).filter((x) => x.type === 'video').length, p = (media || []).length - v;
    const say = (n, w) => (n === 1 ? 'une ' + w : n + ' ' + w + 's');
    return [p ? say(p, 'photo') : '', v ? say(v, 'vidéo') : ''].filter(Boolean).join(' et ') || 'une photo';
  };
  // Tous les fichiers d'un post (à retirer du stockage quand on le supprime).
  L.mediaPaths = (media) => L.uniq((media || []).reduce((a, x) => a.concat(x.path, x.posterPath), []));

  // ---------------------------------------------------------------- comptes
  // Répartition d'une dépense en centimes : les montants tapés restent fixes, le reste se partage
  // entre les autres. diff > 0 : il manque de l'argent ; diff < 0 : il y en a de trop.
  L.split = (amount, forWho, custom, names) => {
    const amt = parseFloat(String(amount == null ? '' : amount).replace(/\s/g, '').replace(',', '.'));
    const A = amt > 0 ? Math.round(amt * 100) : 0;
    const c = custom || {}, list = forWho || [];
    const inc = (names || list).filter((n) => list.includes(n));
    const lockedN = inc.filter((n) => c[n] != null && String(c[n]).trim() !== '');
    const freeN = inc.filter((n) => !lockedN.includes(n));
    const shareC = {};
    let lockedSum = 0;
    lockedN.forEach((n) => { shareC[n] = Math.max(0, L.cents(c[n])); lockedSum += shareC[n]; });
    const rest = A - lockedSum;
    if (freeN.length) {
      const base = Math.floor(Math.max(0, rest) / freeN.length); let extra = Math.max(0, rest) - base * freeN.length;
      freeN.forEach((n) => { shareC[n] = base + (extra > 0 ? 1 : 0); if (extra > 0) extra -= 1; });
    }
    const diff = freeN.length ? (rest < 0 ? rest : 0) : rest;
    return { A, inc, lockedN, freeN, shareC, diff };
  };
  // Message pour le formulaire : null si la répartition tombe juste.
  L.splitError = (sp, eur) => {
    if (!sp.A) return 'Il manque le montant.';
    if (!sp.inc.length) return 'Coche au moins une personne.';
    if (sp.diff > 0) return 'Il manque ' + eur(sp.diff / 100) + ' dans la répartition.';
    if (sp.diff < 0) return 'Il y a ' + eur(-sp.diff / 100) + ' de trop dans la répartition.';
    return null;
  };
  // Parts à enregistrer : seulement si quelqu'un a une part ajustée (sinon parts égales, comme avant).
  L.sharesOf = (sp) => {
    if (!sp.lockedN.length) return null;
    const out = {}; sp.inc.forEach((n) => { out[n] = sp.shareC[n] / 100; }); return out;
  };
  // Pour rouvrir une dépense : les parts différentes de la part la plus fréquente redeviennent « ajustées ».
  L.customFromShares = (shares, fmt) => {
    const custom = {}; if (!shares) return custom;
    const names = Object.keys(shares), count = {};
    names.forEach((n) => { const c = Math.round(shares[n] * 100); count[c] = (count[c] || 0) + 1; });
    const mode = Number(Object.keys(count).sort((a, b) => count[b] - count[a] || Number(a) - Number(b))[0]);
    names.forEach((n) => { const c = Math.round(shares[n] * 100); if (c !== mode) custom[n] = fmt ? fmt(c) : (c / 100).toFixed(2).replace('.', ','); });
    return custom;
  };

  // Qui doit quoi. Le plan se calcule sur les dépenses seules (en centimes), puis chaque
  // remboursement se déduit de sa ligne : un remboursement partiel laisse le reste dû à la même personne.
  L.triData = (names, expenses, payments) => {
    const paid = {}, owed = {}, bal = {};
    names.forEach((n) => { paid[n] = 0; owed[n] = 0; });
    let total = 0;
    (expenses || []).forEach((e) => {
      const amount = Number(e.amount) || 0; total += amount;
      if (e.shares && Object.keys(e.shares).length) {
        if (e.payer in paid) paid[e.payer] += amount;
        Object.keys(e.shares).forEach((n) => { if (n in owed) owed[n] += Number(e.shares[n]) || 0; });
        return;
      }
      const list = e.for && e.for.length ? e.for : (e.forWho && e.forWho.length ? e.forWho : names);
      const who = list.filter((n) => n in owed); if (!who.length) return;
      if (e.payer in paid) paid[e.payer] += amount;
      who.forEach((n) => { owed[n] += amount / who.length; });
    });
    const settle = (c) => {
      const debt = names.filter((n) => c[n] < 0).map((n) => ({ n, v: -c[n] })).sort((a, b) => b.v - a.v || (a.n < b.n ? -1 : 1));
      const cred = names.filter((n) => c[n] > 0).map((n) => ({ n, v: c[n] })).sort((a, b) => b.v - a.v || (a.n < b.n ? -1 : 1));
      const out = []; let di = 0, ci = 0;
      while (di < debt.length && ci < cred.length) {
        const a = Math.min(debt[di].v, cred[ci].v);
        out.push({ from: debt[di].n, to: cred[ci].n, c: a });
        debt[di].v -= a; cred[ci].v -= a;
        if (debt[di].v <= 0) di++; if (cred[ci].v <= 0) ci++;
      }
      return out;
    };
    const base = {}; names.forEach((n) => { bal[n] = paid[n] - owed[n]; base[n] = Math.round(bal[n] * 100); });
    const plan = settle(base);
    (payments || []).forEach((r) => {
      const amount = Number(r.amount) || 0;
      if (r.from in bal) bal[r.from] += amount; if (r.to in bal) bal[r.to] -= amount;
      let left = Math.round(amount * 100);
      plan.forEach((t) => { if (left > 0 && t.from === r.from && t.to === r.to) { const m = Math.min(t.c, left); t.c -= m; left -= m; } });
    });
    // Ce qui n'a pas pu se déduire d'une ligne (remboursement hors plan) : on recalcule le reste.
    const rest = {}; names.forEach((n) => { rest[n] = Math.round(bal[n] * 100); });
    plan.forEach((t) => { if (t.from in rest) rest[t.from] += t.c; if (t.to in rest) rest[t.to] -= t.c; });
    settle(rest).forEach((x) => { const t = plan.find((y) => y.from === x.from && y.to === x.to); if (t) t.c += x.c; else plan.push(x); });
    const transfers = plan.filter((t) => t.c > 2);
    return { names, paid, owed, bal, total, transfers };
  };

  // ---------------------------------------------------------------- la roue
  // Tirage uniforme (r1 dans [0,1[), puis on choisit l'angle final pour que la flèche (en haut)
  // tombe dans la part du nom tiré. r2 décale un peu dans la part pour faire naturel.
  L.wheelSpin = (n, prevRot, r1, r2, turns) => {
    const win = Math.min(n - 1, Math.floor(r1 * n)), a = 360 / n;
    const c = (win + 0.5) * a + (r2 - 0.5) * a * 0.6;
    const rot = Math.ceil(((prevRot || 0) + (turns == null ? 1800 : turns) + c) / 360) * 360 - c;
    return { win, rot };
  };
  // Part qui se trouve sous la flèche pour une rotation donnée (sens horaire, part 0 commence en haut).
  L.wheelIndexAt = (rot, n) => {
    const a = 360 / n, at = (((-rot) % 360) + 360) % 360;
    return Math.min(n - 1, Math.floor(at / a));
  };

  // ---------------------------------------------------------------- spots
  // Le QG : 12 rue des Jardins. Toutes les distances partent d'ici.
  L.QG = { lat: 45.8890, lng: 6.1225, address: '12 rue des Jardins, 74000 Annecy' };
  L.CATS = [['all', 'Tout', '#3f51e6'], ['noel', 'Noël', '#d42a6a'], ['courses', 'Courses', '#0f7a5c'], ['manger', 'Fromage et resto', '#c2571c'], ['voir', 'À voir', '#5a48d6'], ['neige', 'Neige', '#1d5fc4']];
  // Sélection pour le week-end du 11 au 14 déc. 2026.
  // Pour plus tard : la même forme ({ id, cat, name, addr, lat, lng, desc }) pourra venir d'une API
  // de lieux interrogée autour de l'adresse du QG (voir L.spotSources), sans toucher à l'affichage.
  L.STATIC_SPOTS = [
    { id: 'n1', cat: 'noel', name: 'Marché de Noël et patinoire', addr: 'Jardins de l’Europe, 74000 Annecy', lat: 45.9000, lng: 6.1335, desc: 'Plus de 200 chalets du quartier du Lac aux Jardins de l’Europe, patinoire au Sommet. Ven. et sam. jusqu’à 21 h 30.' },
    { id: 'n2', cat: 'noel', name: 'Illuminations de la vieille ville', addr: 'Porte Sainte-Claire, 74000 Annecy', lat: 45.8979, lng: 6.1213, desc: 'Tous les soirs de 17 h à minuit sur Notre-Dame-de-Liesse, le Conservatoire et la tour de l’Horloge.' },
    { id: 'n3', cat: 'noel', name: 'Marché des créateurs', addr: 'Impérial Palace, allée de l’Impérial, 74000 Annecy', lat: 45.9060, lng: 6.1435, desc: 'Artisans du coin, du vendredi 11 au dimanche 13. Pile notre week-end.' },
    { id: 'n4', cat: 'noel', name: 'Château du Père Noël', addr: 'Allée du Château, 74290 Menthon-Saint-Bernard', lat: 45.8555, lng: 6.2010, desc: 'Marché, patinoire et fondue au château. Samedi 10 h 30 – 23 h. Payant.' },
    { id: 'c1', cat: 'courses', name: 'Carrefour City', addr: '14 avenue de Chambéry, 74000 Annecy', lat: 45.8950, lng: 6.1172, desc: 'Le dépannage : du lundi au samedi 7 h – 21 h, dimanche 9 h – 13 h.' },
    { id: 'c2', cat: 'courses', name: 'Monoprix', addr: '65 rue Carnot, 74000 Annecy', lat: 45.9036, lng: 6.1265, desc: 'En plein centre, au centre Courier.' },
    { id: 'c3', cat: 'courses', name: 'Carrefour', addr: '134 avenue de Genève, 74000 Annecy', lat: 45.9190, lng: 6.1110, desc: 'Le gros plein de la raclette. Ouvert le dimanche matin.' },
    { id: 'c4', cat: 'courses', name: 'Marché de la vieille ville', addr: 'Rue Sainte-Claire, 74000 Annecy', lat: 45.8990, lng: 6.1232, desc: 'Vendredi et dimanche, 6 h – 13 h. Le samedi, c’est boulevard Taine.' },
    { id: 'r1', cat: 'manger', name: 'Crèmerie du Lac', addr: '3 rue du Lac, 74000 Annecy', lat: 45.8993, lng: 6.1283, desc: 'Reblochon, beaufort d’alpage et tout pour la fondue.' },
    { id: 'r2', cat: 'manger', name: 'Fromagerie Pierre Gay', addr: '47 rue Carnot, 74000 Annecy', lat: 45.9030, lng: 6.1256, desc: 'L’autre grande fromagerie de la ville, avec sa cave d’affinage.' },
    { id: 'r3', cat: 'manger', name: 'Rue Sainte-Claire', addr: 'Rue Sainte-Claire, 74000 Annecy', lat: 45.8984, lng: 6.1222, desc: 'Arcades, fondues et raclettes. Réserver pour dix, ou attendre pour dix.' },
    { id: 'r4', cat: 'manger', name: 'Thônes, pays du reblochon', addr: '74230 Thônes', lat: 45.8818, lng: 6.3248, desc: 'Le reblochon fermier à la source.' },
    { id: 'v1', cat: 'voir', name: 'Palais de l’Isle', addr: 'Passage de l’Île, 74000 Annecy', lat: 45.8987, lng: 6.1266, desc: 'L’ancienne prison posée sur le Thiou. LA carte postale d’Annecy.' },
    { id: 'v2', cat: 'voir', name: 'Pont des Amours', addr: 'Pont des Amours, 74000 Annecy', lat: 45.9013, lng: 6.1336, desc: 'Cliché assumé. Photo de groupe obligatoire.' },
    { id: 's1', cat: 'neige', name: 'La Clusaz', addr: '74220 La Clusaz', lat: 45.9045, lng: 6.4235, k: 1.5, desc: 'Ouverture du domaine prévue le samedi 12. Premier week-end de ski de la saison.' },
    { id: 's2', cat: 'neige', name: 'Le Semnoz', addr: 'Le Semnoz, 74320 Leschaux', lat: 45.8085, lng: 6.1040, k: 2.2, desc: 'Remontées fermées jusqu’au 18 déc. (prévu). Raquettes et luge si la neige est là.' }
  ];
  // Sources de spots. Aujourd'hui une liste écrite à la main ; demain, par exemple :
  //   places: async (qg) => (await fetch('/.netlify/functions/spots?lat=' + qg.lat + '&lng=' + qg.lng)).json()
  // La fonction renverrait la même forme de données, et l'écran n'aurait rien à changer.
  L.spotSources = { static: () => L.STATIC_SPOTS };
  L.distKm = (a, from) => {
    const Q = from || L.QG, r = Math.PI / 180;
    const dLat = (a.lat - Q.lat) * r, dLng = (a.lng - Q.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(Q.lat * r) * Math.cos(a.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  };
  L.NEAR_KM = 2.5;
  L.spotTime = (sp, from) => {
    const d = L.distKm(sp, from);
    if (d < 0.15) return { walk: true, min: 0, label: 'Sur place' };
    if (d <= L.NEAR_KM) { const min = Math.max(2, Math.round(d * 15.6)); return { walk: true, min, label: '≈ ' + min + ' min à pied' }; }
    const min = Math.round(d * (sp.k || 1.35) * 1.333 + 4);
    return { walk: false, min, label: '≈ ' + min + ' min en voiture' };
  };
  // Liens d'itinéraire. Waze n'a de sens qu'en voiture.
  L.routeLinks = (sp, walk) => {
    const dest = encodeURIComponent(sp.addr ? (sp.id === 'home' ? sp.addr : sp.name + ', ' + sp.addr) : sp.lat + ',' + sp.lng);
    const out = [
      { key: 'google', name: 'Google Maps', url: 'https://www.google.com/maps/dir/?api=1&destination=' + dest + '&travelmode=' + (walk ? 'walking' : 'driving') },
      { key: 'apple', name: 'Plans (Apple)', url: 'https://maps.apple.com/?daddr=' + dest + '&dirflg=' + (walk ? 'w' : 'd') }
    ];
    if (!walk) out.push({ key: 'waze', name: 'Waze', url: 'https://waze.com/ul?q=' + dest + '&navigate=yes' });
    return out;
  };

  // ---------------------------------------------------------------- Secret Santa
  // Les joueurs (mêmes prénoms que netlify/lib/santa.mjs) et le rendez-vous. Le tirage, lui, se fait
  // sur le serveur : rien ici ne permet de le deviner.
  L.SANTA = { players: ['Alice', 'Axel', 'Bastien', 'Clement', 'Elodie', 'Fabrice', 'Karla', 'Margaud', 'Romain'], day: '2026-12-13', time: '18:30' };

  // ---------------------------------------------------------------- notification « propose tes idées »
  // L'orga ne peut la planifier que pendant le week-end (heure de Paris).
  L.ANNONCE_WINDOW = { start: Date.parse('2026-12-11T08:00:00+01:00'), end: Date.parse('2026-12-14T20:00:00+01:00') };
  L.annonceTimeOk = (ms) => isFinite(ms) && ms >= L.ANNONCE_WINDOW.start && ms <= L.ANNONCE_WINDOW.end;

  if (typeof module === 'object' && module.exports) module.exports = L;
  root.QGLogic = L;
})(typeof window !== 'undefined' ? window : globalThis);
