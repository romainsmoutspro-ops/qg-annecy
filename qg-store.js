// Le QG : couche de stockage partagée.
// Mode Supabase (table qg_items + temps réel + bucket qg-photos) quand la config est remplie,
// sinon mode local (localStorage, rien n'est partagé entre téléphones).
(function () {
  const NS = 'qg-annecy-v3:';
  // 'info' : adresse, wifi et groupe WhatsApp du QG (ligne 'qg'), plus les marqueurs techniques
  //          (migration du programme, annonce « propose tes idées »).
  // 'events' : le programme (créneaux calés et idées à voter) ; remplace 'proposals' et 'ideas',
  //            qui restent en lecture seule pour ne rien perdre.
  // 'payments' : remboursements du tricount.
  const KINDS = ['people', 'expenses', 'photos', 'quotes', 'proposals', 'ideas', 'spots', 'playlistUrl', 'tracks', 'info', 'events', 'payments'];
  const BUCKET = 'qg-photos';

  class QGStore {
    constructor(cfg) {
      this.cache = {};
      KINDS.forEach((k) => { this.cache[k] = {}; });
      this.remote = !!(cfg && cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
      if (this.remote) { this.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey); this.url = cfg.supabaseUrl; this.key = cfg.supabaseAnonKey; }
      this.seq = 0;
    }

    // --- conversions valeur d'état <-> lignes { id, data, sort } ---------------
    toRows(k, v) {
      if (k === 'proposals') return Object.keys(v || {}).map((id) => ({ id, data: v[id] }));
      if (k === 'playlistUrl') return v ? [{ id: 'playlist', data: { url: v } }] : [];
      return (v || []).map((x) => ({ id: x.id, data: x }));
    }
    materialize(k) {
      const rows = Object.keys(this.cache[k]).map((id) => ({ id, ...this.cache[k][id] }));
      if (k === 'proposals') { const o = {}; rows.forEach((r) => { o[r.id] = r.data; }); return o; }
      if (k === 'playlistUrl') return rows.length ? (rows[0].data.url || '') : '';
      if (k === 'photos') return rows.map((r) => r.data).sort((a, b) => (b.at || 0) - (a.at || 0));
      return rows.sort((a, b) => (a.sort - b.sort) || (a.id < b.id ? -1 : 1)).map((r) => r.data);
    }
    nextSort() { return Date.now() * 100 + (this.seq++ % 100); }

    diff(k, oldV, newV) {
      const oldRows = {}; this.toRows(k, oldV).forEach((r) => { oldRows[r.id] = r; });
      const newRows = this.toRows(k, newV);
      const seen = new Set();
      const puts = [];
      newRows.forEach((r) => {
        seen.add(r.id);
        const prev = oldRows[r.id];
        if (!prev || JSON.stringify(prev.data) !== JSON.stringify(r.data)) {
          const cached = this.cache[k][r.id];
          puts.push({ id: r.id, data: r.data, sort: cached ? cached.sort : this.nextSort() });
        }
      });
      const dels = Object.keys(oldRows).filter((id) => !seen.has(id));
      return { puts, dels };
    }
    apply(k, ops) {
      ops.puts.forEach((r) => { this.cache[k][r.id] = { data: r.data, sort: r.sort }; });
      ops.dels.forEach((id) => { delete this.cache[k][id]; });
    }

    // --- lecture initiale ------------------------------------------------------
    async load(seeds) {
      if (this.remote) {
        const { data, error } = await this.sb.from('qg_items').select('kind,id,data,sort').range(0, 9999);
        if (error) throw error;
        (data || []).forEach((r) => { if (this.cache[r.kind]) this.cache[r.kind][r.id] = { data: r.data, sort: Number(r.sort) || 0 }; });
      } else {
        KINDS.forEach((k) => { this.cache[k] = this.readLocal(k); });
      }
      // Premières données : on sème la bande et les idées une seule fois pour tout le monde.
      for (const k of Object.keys(seeds || {})) {
        if (Object.keys(this.cache[k]).length) continue;
        const puts = this.toRows(k, seeds[k]).map((r, i) => ({ id: r.id, data: r.data, sort: i }));
        this.apply(k, { puts, dels: [] });
        await this.write(k, { puts, dels: [] }, true);
      }
      // Ce que ce téléphone avait saisi en mode local part dans la base partagée, une seule fois.
      this.migratedCount = 0;
      if (this.remote) {
        try { this.migratedCount = await this.migrateLocal(seeds); } catch (e) { /* on réessaiera au prochain chargement */ }
      }
      const out = {}; KINDS.forEach((k) => { out[k] = this.materialize(k); });
      return out;
    }
    readLocal(k) { try { const v = localStorage.getItem(NS + 'rows:' + k); return v ? JSON.parse(v) : {}; } catch (e) { return {}; } }

    // --- reprise du mode local -------------------------------------------------------
    // Avant le branchement de Supabase, chaque téléphone gardait ses saisies pour lui.
    // On envoie ce qui a été ajouté ou modifié ici, sans écraser ce qu'un autre a déjà
    // changé dans la base. Les photos du mode local restent sur le téléphone (trop lourdes).
    async migrateLocal(seeds) {
      let done = false;
      try { done = localStorage.getItem(NS + 'migrated') === '1'; } catch (e) { return 0; }
      if (done) return 0;
      let count = 0;
      for (const k of KINDS) {
        if (k === 'photos') continue;
        const local = this.readLocal(k);
        const ids = Object.keys(local);
        if (!ids.length) continue;
        const seedJson = {};
        this.toRows(k, (seeds || {})[k]).forEach((r) => { seedJson[r.id] = JSON.stringify(r.data); });
        const puts = [];
        ids.forEach((id) => {
          const loc = local[id];
          if (!loc || loc.data == null) return;
          const locJson = JSON.stringify(loc.data);
          if (seedJson[id] === locJson) return; // jamais touché sur ce téléphone
          const remote = this.cache[k][id];
          if (!remote) { puts.push({ id, data: loc.data, sort: Number(loc.sort) || this.nextSort() }); return; }
          const remoteJson = JSON.stringify(remote.data);
          if (remoteJson === locJson) return; // déjà identique
          if (seedJson[id] !== undefined && remoteJson === seedJson[id]) puts.push({ id, data: loc.data, sort: remote.sort });
        });
        if (puts.length) {
          await this.write(k, { puts, dels: [] });
          this.apply(k, { puts, dels: [] });
          count += puts.length;
        }
      }
      try { localStorage.setItem(NS + 'migrated', '1'); } catch (e) { /* rien */ }
      return count;
    }

    // --- écriture ---------------------------------------------------------------
    async write(k, ops, seeding) {
      if (!ops.puts.length && !ops.dels.length) return;
      if (!this.remote) {
        localStorage.setItem(NS + 'rows:' + k, JSON.stringify(this.cache[k]));
        return;
      }
      if (ops.puts.length) {
        const rows = ops.puts.map((r) => ({ kind: k, id: r.id, data: r.data, sort: r.sort, updated_at: new Date().toISOString() }));
        const { error } = await this.sb.from('qg_items').upsert(rows, { onConflict: 'kind,id', ignoreDuplicates: !!seeding });
        if (error) throw error;
      }
      if (ops.dels.length) {
        const { error } = await this.sb.from('qg_items').delete().eq('kind', k).in('id', ops.dels);
        if (error) throw error;
      }
    }

    // --- modification d'un seul élément, relu juste avant -----------------------------
    // Pour les votes, « j'y vais », « vu » : on relit la ligne dans la base, on applique fn
    // sur la version fraîche, puis on écrit. Deux personnes qui votent en même temps ne
    // s'effacent plus l'une l'autre. fn doit poser un état (« Romain a voté »), pas l'inverser.
    async patch(k, id, fn) {
      let cur = this.cache[k][id];
      if (this.remote) {
        const { data, error } = await this.sb.from('qg_items').select('data,sort').eq('kind', k).eq('id', id).maybeSingle();
        if (error) throw error;
        cur = data ? { data: data.data, sort: Number(data.sort) || 0 } : null;
      }
      if (!cur) return null;
      const next = fn(cur.data);
      if (!next || JSON.stringify(next) === JSON.stringify(cur.data)) { this.cache[k][id] = cur; return this.materialize(k); }
      const ops = { puts: [{ id, data: next, sort: cur.sort }], dels: [] };
      this.apply(k, ops);
      await this.write(k, ops);
      return this.materialize(k);
    }
    // Ajout sans écraser : si la ligne existe déjà (un autre téléphone l'a créée), on la garde.
    async addIfMissing(k, items) {
      const puts = items.filter((x) => !this.cache[k][x.id]).map((x) => ({ id: x.id, data: x, sort: this.nextSort() }));
      if (!puts.length) return 0;
      this.apply(k, { puts, dels: [] });
      await this.write(k, { puts, dels: [] }, true);
      return puts.length;
    }
    snapshot(k) { return this.materialize(k); }

    // --- resynchronisation ----------------------------------------------------------
    // Sur téléphone, la connexion temps réel est coupée quand l'appli passe en arrière-plan :
    // ce qui change pendant ce temps n'arrive jamais. Au retour dans l'appli, à la reconnexion
    // réseau et quand le canal se reconnecte, on relit toute la base et on ne pousse que les
    // types qui ont changé.
    async resync(onKind, force) {
      if (!this.remote) return;
      if (this.resyncing) { if (force) this.resyncAgain = true; return; }
      if (!force && Date.now() - (this.lastResync || 0) < 4000) return;
      this.resyncing = true; this.lastResync = Date.now();
      try {
        const { data, error } = await this.sb.from('qg_items').select('kind,id,data,sort').range(0, 9999);
        if (error) return;
        const fresh = {}; KINDS.forEach((k) => { fresh[k] = {}; });
        (data || []).forEach((r) => { if (fresh[r.kind]) fresh[r.kind][r.id] = { data: r.data, sort: Number(r.sort) || 0 }; });
        KINDS.forEach((k) => {
          const before = JSON.stringify(this.materialize(k));
          this.cache[k] = fresh[k];
          const after = this.materialize(k);
          if (JSON.stringify(after) !== before) onKind(k, after);
        });
      } catch (e) { /* hors ligne : on réessaiera au prochain retour */ } finally {
        this.resyncing = false;
        if (this.resyncAgain) { this.resyncAgain = false; this.resync(onKind, true); }
      }
    }

    // --- temps réel ---------------------------------------------------------------
    subscribe(onKind) {
      if (this.remote) {
        this.openChannel(onKind);
        // Retour dans l'appli : on relit la base. Après plus de 30 s d'absence, on rouvre aussi
        // un canal neuf, car l'ancien a pu mourir sans prévenir (téléphone en veille).
        this.onVisible = () => {
          if (document.visibilityState === 'hidden') { this.hiddenAt = Date.now(); return; }
          const away = this.hiddenAt ? Date.now() - this.hiddenAt : 0;
          this.hiddenAt = 0;
          if (away > 30000) this.openChannel(onKind);
          this.resync(onKind);
        };
        this.onOnline = () => { this.openChannel(onKind); this.resync(onKind); };
        document.addEventListener('visibilitychange', this.onVisible);
        window.addEventListener('online', this.onOnline);
      } else {
        this.onStorage = (e) => {
          if (!e.key || e.key.indexOf(NS + 'rows:') !== 0) return;
          const k = e.key.slice((NS + 'rows:').length);
          if (!this.cache[k]) return;
          this.cache[k] = this.readLocal(k);
          onKind(k, this.materialize(k));
        };
        window.addEventListener('storage', this.onStorage);
      }
    }
    // Ouvre (ou rouvre) l'abonnement aux changements de la table. Chaque canal a un nom
    // unique pour ne jamais entrer en conflit avec l'ancien pendant sa fermeture.
    openChannel(onKind) {
      const first = !this.channel;
      if (this.channel) { const old = this.channel; this.channel = null; try { this.sb.removeChannel(old); } catch (e) { /* déjà fermé */ } }
      this.chanSeq = (this.chanSeq || 0) + 1;
      let joined = false;
      this.channel = this.sb.channel('qg-items-' + this.chanSeq + '-' + Date.now().toString(36))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'qg_items' }, (p) => {
          if (p.eventType === 'DELETE') {
            const o = p.old || {};
            if (this.cache[o.kind] && o.id) { delete this.cache[o.kind][o.id]; onKind(o.kind, this.materialize(o.kind)); }
          } else {
            const n = p.new || {};
            if (this.cache[n.kind] && n.id) { this.cache[n.kind][n.id] = { data: n.data, sort: Number(n.sort) || 0 }; onKind(n.kind, this.materialize(n.kind)); }
          }
        })
        .subscribe((status) => {
          if (status !== 'SUBSCRIBED') return;
          // Canal rouvert ou reconnecté : on rattrape ce qui a pu passer pendant la coupure.
          if (joined || !first) this.resync(onKind, true);
          joined = true;
        });
    }
    unsubscribe() {
      if (this.channel) this.sb.removeChannel(this.channel);
      if (this.onStorage) window.removeEventListener('storage', this.onStorage);
      if (this.onVisible) document.removeEventListener('visibilitychange', this.onVisible);
      if (this.onOnline) window.removeEventListener('online', this.onOnline);
    }

    // --- photos -------------------------------------------------------------------
    async uploadPhoto(id, dataUrl) {
      if (!this.remote) return { src: dataUrl };
      const blob = await (await fetch(dataUrl)).blob();
      const path = id + '.jpg';
      const { error } = await this.sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
      if (error) throw error;
      const { data } = this.sb.storage.from(BUCKET).getPublicUrl(path);
      return { src: data.publicUrl, path };
    }
    // Vidéo : envoi direct avec la progression (onPct), et deux nouveaux essais si le réseau coupe.
    async uploadVideo(id, blob, type, ext, onPct) {
      if (!this.remote) return { src: URL.createObjectURL(blob) };
      const path = id + '.' + ext;
      const send = () => new Promise((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open('POST', this.url + '/storage/v1/object/' + BUCKET + '/' + path);
        x.setRequestHeader('apikey', this.key); x.setRequestHeader('Authorization', 'Bearer ' + this.key);
        x.setRequestHeader('Content-Type', type); x.setRequestHeader('Cache-Control', 'max-age=31536000'); x.setRequestHeader('x-upsert', 'false');
        x.upload.onprogress = (e) => { if (e.lengthComputable && onPct) onPct(Math.min(99, Math.round(e.loaded / e.total * 100))); };
        x.onerror = () => reject(Object.assign(new Error('réseau'), { retry: true }));
        x.onload = () => {
          if (x.status >= 200 && x.status < 300) return resolve();
          const t = x.responseText || '';
          if (/already exists|Duplicate/i.test(t)) return resolve(); // l'essai précédent était arrivé
          const e = new Error('envoi ' + x.status); e.retry = x.status >= 500;
          if (/mime|not supported/i.test(t)) e.say = 'Les vidéos ne sont pas encore autorisées dans le stockage. Préviens Romain.';
          if (x.status === 413 || /maximum allowed size|too large/i.test(t)) e.say = 'Vidéo trop lourde. Coupe-la un peu et réessaie.';
          reject(e);
        };
        x.send(blob);
      });
      for (let i = 0; ; i++) {
        try { await send(); break; } catch (e) { if (!e.retry || i >= 2) throw e; await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
      }
      const { data } = this.sb.storage.from(BUCKET).getPublicUrl(path);
      return { src: data.publicUrl, path };
    }
    async removePhotoFile(ph) { if (ph && ph.path) return this.removeFiles([ph.path]); }
    async removeFiles(paths) {
      const list = (paths || []).filter(Boolean);
      if (!this.remote || !list.length) return;
      try { await this.sb.storage.from(BUCKET).remove(list); } catch (e) { /* le fichier orphelin ne gêne personne */ }
    }
  }

  window.QGStore = QGStore;
})();
