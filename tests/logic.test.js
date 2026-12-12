// Tests de qg-logic.js. Lancement : python tests/run.py (Chrome sans fenêtre) ou ouvrir tests/run.html.
(function () {
  const L = window.QGLogic;
  const T = window.QGTest;
  const { test, eq, ok } = T;
  const eur = (n) => n.toFixed(2).replace('.', ',') + ' €';
  const DAYS = ['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'];

  // ------------------------------------------------------------ migration du programme
  const legacyIdeas = [
    { id: 'i1', text: 'Marché de Noël et vin chaud sur les quais', by: '', votes: ['Romain', 'Alice', 'Axel', 'Elodie'], at: 1 },
    { id: 'i5', text: 'Tournée des bars, quai Perrière', by: '', votes: [], at: 5 },
    { id: 'imx0rb6hufcdu', text: 'Marché de Noël à Annecy', by: 'Romain', votes: ['Alice', 'Axel', 'Elodie'], at: 1795891298466, day: '2026-12-11', moment: 'soir' },
    { id: 'imwiz4ysm0car', text: 'Le château du Père Noël', by: 'Margaud', votes: ['Margaud', 'Alice'], at: 1794816054310 },
    { id: 'ivide', text: '   ', by: 'Bastien', votes: [], at: 9 }
  ];
  const legacyProposals = {
    '2026-12-11-soir': { by: 'Romain', going: ['Romain'], title: 'Fondue ou raclette à l’Airbnb' },
    '2026-12-11-aprem': { by: 'Romain', going: ['Romain', 'Romain'], title: 'Faire les courses' },
    'nimportequoi': { title: 'Clé illisible' }
  };

  test('migration : chaque créneau devient un événement calé, aux heures par défaut', () => {
    const r = L.migrateProgram({ proposals: legacyProposals, ideas: [], events: [], done: [], days: DAYS });
    const soir = r.puts.find((e) => e.id === 'legacy-p-2026-12-11-soir');
    const aprem = r.puts.find((e) => e.id === 'legacy-p-2026-12-11-aprem');
    eq(soir.kind, 'plan'); eq(soir.day, '2026-12-11'); eq(soir.time, '19:30'); eq(soir.by, 'Romain'); eq(soir.going, ['Romain']);
    eq(aprem.time, '15:00'); eq(aprem.going, ['Romain'], 'doublons retirés');
    eq(r.puts.length, 2, 'clé illisible ignorée');
    ok(r.marks.includes('p:nimportequoi'), 'mais marquée comme traitée');
  });

  test('migration : heures par défaut Matin 10:00, Midi 12:30, Après-midi 15:00, Soir 19:30', () => {
    const r = L.migrateProgram({ proposals: { '2026-12-12-matin': { title: 'a' }, '2026-12-12-midi': { title: 'b' }, '2026-12-12-aprem': { title: 'c' }, '2026-12-12-soir': { title: 'd' } }, days: DAYS });
    eq(r.puts.map((e) => e.time), ['15:00', '10:00', '12:30', '19:30']);
  });

  test('migration : les idées gardent auteur, votes et ordre, et reçoivent un jour', () => {
    const r = L.migrateProgram({ proposals: {}, ideas: legacyIdeas, events: [], done: [], days: DAYS });
    const byId = {}; r.puts.forEach((e) => { byId[e.id] = e; });
    eq(byId['legacy-i-i1'].votes, ['Romain', 'Alice', 'Axel', 'Elodie']);
    eq(byId['legacy-i-i1'].kind, 'idea'); eq(byId['legacy-i-i1'].day, '2026-12-12'); eq(byId['legacy-i-i1'].time, '18:30');
    eq(byId['legacy-i-imx0rb6hufcdu'].day, '2026-12-11'); eq(byId['legacy-i-imx0rb6hufcdu'].time, '19:30', 'moment soir');
    eq(byId['legacy-i-imx0rb6hufcdu'].by, 'Romain');
    eq(byId['legacy-i-imwiz4ysm0car'].day, '2026-12-12'); eq(byId['legacy-i-imwiz4ysm0car'].time, '16:30');
    eq(byId['legacy-i-imwiz4ysm0car'].createdAt, 1794816054310);
    ok(!byId['legacy-i-ivide'], 'idée vide ignorée');
    r.puts.forEach((e) => { eq(e.seen, [], 'seen vide : chacun revote'); ok(L.timeOk(e.time)); });
  });

  test('migration : idempotente (rien de neuf au deuxième passage, rien de recréé après retrait)', () => {
    const r1 = L.migrateProgram({ proposals: legacyProposals, ideas: legacyIdeas, events: [], done: [], days: DAYS });
    const r2 = L.migrateProgram({ proposals: legacyProposals, ideas: legacyIdeas, events: r1.puts, done: r1.marks, days: DAYS });
    eq(r2.puts.length, 0); eq(r2.marks.length, 0);
    // Un événement retiré du programme n'est pas recréé, car il est marqué comme fait.
    const left = r1.puts.filter((e) => e.id !== 'legacy-i-i5');
    eq(L.migrateProgram({ proposals: legacyProposals, ideas: legacyIdeas, events: left, done: r1.marks, days: DAYS }).puts.length, 0);
    // Deux téléphones qui migrent en même temps : mêmes identifiants, même contenu.
    const other = L.migrateProgram({ proposals: legacyProposals, ideas: legacyIdeas, events: [], done: [], days: DAYS });
    eq(JSON.stringify(other.puts), JSON.stringify(r1.puts));
  });

  test('migration : une idée ajoutée par l’ancienne version après coup est reprise', () => {
    const r1 = L.migrateProgram({ proposals: {}, ideas: legacyIdeas, events: [], done: [], days: DAYS });
    const late = legacyIdeas.concat({ id: 'itard', text: 'Luge de nuit', by: 'Karla', votes: ['Karla'], at: 1796000000000, day: '2026-12-13', moment: 'matin' });
    const r2 = L.migrateProgram({ proposals: {}, ideas: late, events: r1.puts, done: r1.marks, days: DAYS });
    eq(r2.puts.length, 1); eq(r2.puts[0].id, 'legacy-i-itard'); eq(r2.puts[0].time, '10:00'); eq(r2.marks, ['i:itard']);
  });

  // ------------------------------------------------------------ file des idées à voter
  const ev = (id, by, createdAt, extra) => Object.assign({ id, kind: 'idea', by, day: '2026-12-12', time: '15:00', title: id, votes: [], going: [], seen: [], createdAt }, extra || {});
  test('idées à voter : celles des autres, ni vues ni votées, par ordre de création', () => {
    const events = [
      ev('c', 'Alice', 30), ev('a', 'Karla', 10), ev('b', 'Bastien', 20),
      ev('mine', 'Romain', 5),
      ev('vue', 'Alice', 1, { seen: ['Romain'] }),
      ev('votee', 'Alice', 2, { votes: ['Romain'] }),
      { id: 'plan', kind: 'plan', by: 'Alice', votes: [], going: [], seen: [], createdAt: 3 },
      ev('anonyme', '', 4)
    ];
    eq(L.pendingIdeas(events, 'Romain'), ['anonyme', 'a', 'b', 'c']);
    eq(L.pendingIdeas(events, null), [], 'personne connecté : rien');
  });
  test('idées à voter : « chaud » vote et marque vu, « bof » marque vu seulement', () => {
    const e = ev('x', 'Alice', 1, { votes: ['Alice'] });
    const hot = L.answerIdea(e, 'Romain', true), bof = L.answerIdea(e, 'Romain', false);
    eq(hot.votes, ['Alice', 'Romain']); eq(hot.seen, ['Romain']);
    eq(bof.votes, ['Alice']); eq(bof.seen, ['Romain']);
    eq(L.answerIdea(hot, 'Romain', true).votes, ['Alice', 'Romain'], 'pas de double vote');
    eq(L.pendingIdeas([hot, bof], 'Romain'), []);
  });

  // ------------------------------------------------------------ version du tutoriel
  test('tutoriel : vu une fois par version', () => {
    eq(L.TUTORIAL_VERSION, 2);
    ok(L.needsTutorial(undefined, undefined), 'profil existant sans version : à voir');
    ok(L.needsTutorial(1, 0));
    ok(!L.needsTutorial(2, 0), 'vu sur le serveur');
    ok(!L.needsTutorial(0, 2), 'vu sur ce téléphone (serveur injoignable)');
    ok(L.needsTutorial(2, 2, 3), 'nouvelle version : à revoir');
  });

  test('tutoriel : 5 étapes dans l’ordre La bande, Publier, Programme, Comptes, Moi', () => {
    eq(L.TUTO.map((x) => x[0]), ['bande', 'publier', 'programme', 'tricount', 'moi']);
    ok(L.TUTO.every((x) => x[1] && x[2]), 'chaque étape a un titre et un texte');
  });

  // ------------------------------------------------------------ répartition des parts
  const N = ['Alice', 'Bastien', 'Clement'];
  test('parts : égales par défaut, les centimes en trop vont aux premiers', () => {
    const sp = L.split('100', N, {}, N);
    eq(sp.A, 10000); eq([sp.shareC.Alice, sp.shareC.Bastien, sp.shareC.Clement], [3334, 3333, 3333]); eq(sp.diff, 0);
    eq(L.splitError(sp, eur), null);
    eq(L.sharesOf(sp), null, 'parts égales : rien de spécial à enregistrer');
  });
  test('parts : un montant changé, le reste se répartit entre les autres', () => {
    const sp = L.split('160', ['Romain', 'Margaud', 'Clement', 'Axel'], { Romain: '25,00' }, ['Romain', 'Margaud', 'Clement', 'Axel']);
    eq(sp.shareC, { Romain: 2500, Margaud: 4500, Clement: 4500, Axel: 4500 });
    eq(L.sharesOf(sp), { Romain: 25, Margaud: 45, Clement: 45, Axel: 45 });
    eq(L.customFromShares(L.sharesOf(sp)), { Romain: '25,00' }, 'rouvrir la dépense redonne la part ajustée');
  });
  test('parts : virgule, espaces et arrondis au centime', () => {
    const sp = L.split('1 000,005', N, { Alice: '0,333' }, N);
    eq(sp.A, 100001); eq(sp.shareC.Alice, 33); eq(sp.shareC.Bastien + sp.shareC.Clement, 100001 - 33);
    eq(Math.abs(sp.shareC.Bastien - sp.shareC.Clement) <= 1, true);
  });
  test('parts : erreurs « il manque » et « de trop »', () => {
    const manque = L.split('90', N, { Alice: '20', Bastien: '20', Clement: '20' }, N);
    eq(manque.diff, 3000); eq(L.splitError(manque, eur), 'Il manque 30,00 € dans la répartition.');
    const trop = L.split('50', N, { Alice: '40', Bastien: '30' }, N);
    eq(trop.diff, -2000); eq(L.splitError(trop, eur), 'Il y a 20,00 € de trop dans la répartition.');
    eq(trop.shareC.Clement, 0, 'jamais de part négative');
    eq(L.splitError(L.split('', N, {}, N), eur), 'Il manque le montant.');
    eq(L.splitError(L.split('10', [], {}, N), eur), 'Coche au moins une personne.');
  });
  test('parts : une personne décochée n’a pas de part, même ajustée avant', () => {
    const sp = L.split('30', ['Alice', 'Bastien'], { Clement: '10' }, N);
    eq(sp.inc, ['Alice', 'Bastien']); eq(sp.shareC, { Alice: 1500, Bastien: 1500 });
  });

  // ------------------------------------------------------------ plan de remboursement
  const names = ['Romain', 'Margaud', 'Fabrice', 'Clement'];
  test('comptes : dépense existante (champ for) partagée à parts égales', () => {
    const td = L.triData(names, [{ id: 'e', label: 'Voiture', payer: 'Fabrice', amount: 193.85, for: ['Romain', 'Margaud', 'Fabrice', 'Clement'] }], []);
    eq(td.transfers.map((t) => [t.from, t.to, t.c]).sort(), [['Clement', 'Fabrice', 4846], ['Margaud', 'Fabrice', 4846], ['Romain', 'Fabrice', 4846]].sort());
    eq(Math.round(td.total * 100), 19385);
  });
  test('comptes : parts ajustées (shares) prises telles quelles', () => {
    const td = L.triData(names, [{ id: 'e', payer: 'Clement', amount: 160, for: names, shares: { Romain: 25, Margaud: 45, Fabrice: 45, Clement: 45 } }], []);
    const due = {}; td.transfers.forEach((t) => { due[t.from] = t.c; });
    eq([due.Romain, due.Margaud, due.Fabrice, td.transfers.length], [2500, 4500, 4500, 3]);
  });
  test('comptes : remboursement partiel, le reste reste dû à la même personne', () => {
    const exp = [{ id: 'e', payer: 'Fabrice', amount: 120, for: ['Romain', 'Margaud', 'Fabrice'] }];
    const td = L.triData(names, exp, [{ id: 'r', from: 'Romain', to: 'Fabrice', amount: 15, method: 'Wero' }]);
    const r = td.transfers.find((t) => t.from === 'Romain');
    eq([r.to, r.c], ['Fabrice', 2500]);
    eq(td.transfers.find((t) => t.from === 'Margaud').c, 4000);
  });
  test('comptes : remboursement complet, la ligne disparaît ; annulation, elle revient', () => {
    const exp = [{ id: 'e', payer: 'Fabrice', amount: 120, for: ['Romain', 'Margaud', 'Fabrice'] }];
    const pay = [{ id: 'r', from: 'Romain', to: 'Fabrice', amount: 40, method: 'Lydia' }];
    ok(!L.triData(names, exp, pay).transfers.some((t) => t.from === 'Romain'));
    ok(L.triData(names, exp, []).transfers.some((t) => t.from === 'Romain' && t.c === 4000));
  });
  test('comptes : remboursement hors plan (« autre remboursement ») reste cohérent', () => {
    const exp = [{ id: 'e', payer: 'Fabrice', amount: 90, for: ['Romain', 'Margaud', 'Fabrice'] }];
    const td = L.triData(names, exp, [{ id: 'r', from: 'Romain', to: 'Margaud', amount: 10 }]);
    // Romain devait 30 à Fabrice ; il a donné 10 à Margaud : il doit encore 30 à Fabrice, et Margaud lui doit 10 de plus.
    const sum = {}; names.forEach((n) => { sum[n] = 0; });
    td.transfers.forEach((t) => { sum[t.from] -= t.c; sum[t.to] += t.c; });
    eq(sum, { Romain: -2000, Margaud: -4000, Fabrice: 6000, Clement: 0 });
  });
  test('comptes : personne absente ignorée, centimes justes', () => {
    const td = L.triData(['A', 'B', 'C'], [{ payer: 'A', amount: 10, for: ['A', 'B', 'C', 'Absent'] }], []);
    eq(td.transfers.map((t) => t.c), [333, 333]);
  });

  // ------------------------------------------------------------ la roue
  test('roue : le nom affiché est celui sous la flèche', () => {
    for (let n = 2; n <= 12; n++) {
      let rot = 0;
      for (let k = 0; k < 200; k++) {
        const s = L.wheelSpin(n, rot, Math.random(), Math.random());
        eq(L.wheelIndexAt(s.rot, n), s.win, 'n=' + n);
        ok(s.rot - rot >= 1800, 'au moins 5 tours');
        rot = s.rot;
      }
    }
    // Bords des tirages et sans animation (mouvement réduit).
    eq(L.wheelSpin(9, 0, 0, 0).win, 0); eq(L.wheelSpin(9, 0, 0.99999, 1).win, 8);
    const still = L.wheelSpin(9, 100, 0.5, 0.5, 0); eq(L.wheelIndexAt(still.rot, 9), still.win);
  });
  test('roue : tirage uniforme', () => {
    const n = 9, count = new Array(n).fill(0), K = 90000;
    for (let k = 0; k < K; k++) count[L.wheelSpin(n, 0, Math.random(), Math.random()).win]++;
    count.forEach((c) => ok(Math.abs(c - K / n) < K / n * 0.06, 'écart trop grand : ' + count.join(',')));
  });

  // ------------------------------------------------------------ spots et divers
  test('spots : distances depuis le QG, Waze seulement en voiture', () => {
    const pont = L.STATIC_SPOTS.find((s) => s.id === 'v2'), clusaz = L.STATIC_SPOTS.find((s) => s.id === 's1');
    ok(L.spotTime(pont).walk); ok(!L.spotTime(clusaz).walk);
    ok(L.distKm(clusaz) > 20 && L.distKm(clusaz) < 30);
    eq(L.routeLinks(pont, true).map((x) => x.key), ['google', 'apple']);
    eq(L.routeLinks(clusaz, false).map((x) => x.key), ['google', 'apple', 'waze']);
  });
  // ------------------------------------------------------------ photos et vidéos
  const t0 = 1797092761000;
  const ph = (id, by, s, extra) => Object.assign({ id, by, at: t0 + s * 1000, src: id + '.jpg', path: id + '.jpg', caption: 'La rando', place: '', likes: [] }, extra || {});
  test('photos : plusieurs photos envoyées d’un coup par l’ancienne version font un seul post', () => {
    const posts = L.photoPosts([ph('c', 'Margaud', 2, { likes: ['Axel'] }), ph('b', 'Margaud', 1, { likes: ['Axel', 'Alice'] }), ph('a', 'Margaud', 0), ph('d', 'Margaud', 30, { caption: 'Autre' })]);
    eq(posts.map((p) => p.ids), [['d'], ['a', 'b', 'c']]);
    eq(posts[1].media.map((x) => x.src), ['a.jpg', 'b.jpg', 'c.jpg']);
    eq(posts[1].likes, ['Axel', 'Alice']);
  });
  test('photos : pas de mélange entre personnes, légendes ou moments différents', () => {
    eq(L.photoPosts([ph('a', 'Margaud', 0), ph('b', 'Alice', 1), ph('c', 'Margaud', 2)]).map((p) => p.ids), [['b'], ['a', 'c']]);
    eq(L.photoPosts([ph('a', 'Margaud', 0), ph('b', 'Margaud', 120)]).length, 2);
    eq(L.photoPosts([ph('a', 'Margaud', 0), ph('b', 'Margaud', 1, { place: 'Le lac' })]).length, 2);
  });
  test('photos : un post de la nouvelle version n’est jamais réuni avec un autre', () => {
    const media = [{ type: 'image', src: 'x1', path: 'p1' }, { type: 'video', src: 'x2', path: 'p2', poster: 'x3', posterPath: 'p3' }];
    const posts = L.photoPosts([ph('a', 'Margaud', 0), ph('b', 'Margaud', 1, { media }), ph('c', 'Margaud', 2, { media })]);
    eq(posts.length, 3);
    eq(posts[0].media.length, 2);
    eq(L.mediaPaths(media), ['p1', 'p2', 'p3']);
  });
  test('photos : libellés', () => {
    const i = { type: 'image', src: 'i' }, v = { type: 'video', src: 'v' };
    eq([[i], [i, i, i], [v], [i, i, v], [v, v]].map(L.mediaLabel), ['une photo', '3 photos', 'une vidéo', '2 photos et une vidéo', '2 vidéos']);
  });

  test('lien WhatsApp : seulement chat.whatsapp.com ou wa.me', () => {
    ok(L.waLinkOk('https://chat.whatsapp.com/LU6LxGhB67aFrRJtDYCPjk?s=cl&p=i&iam=2'));
    ok(L.waLinkOk('https://wa.me/33600000000'));
    ok(!L.waLinkOk('http://chat.whatsapp.com/x')); ok(!L.waLinkOk('https://evil.com/chat.whatsapp.com/x')); ok(!L.waLinkOk('https://chat.whatsapp.com/'));
  });
  test('notification planifiée : seulement pendant le week-end', () => {
    ok(L.annonceTimeOk(Date.parse('2026-12-12T10:00:00+01:00')));
    ok(!L.annonceTimeOk(Date.parse('2026-12-10T10:00:00+01:00')));
    ok(!L.annonceTimeOk(Date.parse('2026-12-15T10:00:00+01:00')));
  });
})();
