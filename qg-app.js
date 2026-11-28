// QG Annecy : application (portage du design Claude Design « QG Annecy.dc.html »).
// React 18 + htm, sans étape de build. Les données partagées passent par QGStore.
(function () {
  const CFG = window.QG_CONFIG || {};

  // --- htm + styles en ligne façon design (style="…", style-hover, style-active) ---
  const ruleCache = new Map();
  const sheetEl = document.createElement('style');
  document.head.appendChild(sheetEl);
  function pseudoClass(rule, pseudo) {
    const key = pseudo + '|' + rule;
    if (!ruleCache.has(key)) {
      const name = 'qx' + ruleCache.size;
      ruleCache.set(key, name);
      const decl = rule.split(';').map((d) => d.trim()).filter(Boolean).map((d) => d + ' !important').join(';');
      try { sheetEl.sheet.insertRule(`.${name}:${pseudo}{${decl}}`, sheetEl.sheet.cssRules.length); } catch (e) { /* règle ignorée */ }
    }
    return ruleCache.get(key);
  }
  const styleCache = new Map();
  function parseStyle(s) {
    if (styleCache.has(s)) return styleCache.get(s);
    const parts = []; let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '(') depth++; else if (ch === ')') depth--;
      if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
    }
    parts.push(cur);
    const o = {};
    parts.forEach((p) => {
      const i = p.indexOf(':'); if (i < 0) return;
      let k = p.slice(0, i).trim(); const v = p.slice(i + 1).trim();
      if (!k) return;
      if (!k.startsWith('--')) k = k.replace(/^-(webkit|moz|ms)-/, (m, a) => a.charAt(0).toUpperCase() + a.slice(1) + '-').replace(/-([a-z])/g, (m, c) => c.toUpperCase());
      o[k] = v;
    });
    if (styleCache.size < 4000) styleCache.set(s, o);
    return o;
  }
  function h(type, props, ...children) {
    if (props) {
      props = Object.assign({}, props);
      if (typeof props.style === 'string') props.style = parseStyle(props.style);
      const extra = [];
      if (props['style-hover']) { extra.push(pseudoClass(props['style-hover'], 'hover')); delete props['style-hover']; }
      if (props['style-active']) { extra.push(pseudoClass(props['style-active'], 'active')); delete props['style-active']; }
      if (extra.length) props.className = [props.className].concat(extra).filter(Boolean).join(' ');
    }
    return React.createElement(type, props, ...children);
  }
  const html = htm.bind(h);
  const NB = ' ';

  // --- styles récurrents du design ------------------------------------------------
  const S = {
    section: 'padding:clamp(96px,14vw,160px) clamp(16px,5vw,64px) 0',
    wrap: 'max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:48px',
    head: 'display:flex;flex-direction:column;gap:24px',
    eyebrow: 'display:flex;align-items:center;gap:16px;font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink2)',
    h2: "margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(56px,13vw,168px);line-height:.84;text-transform:uppercase;text-wrap:balance",
    lead: 'margin:0;max-width:52ch;font-size:18px;line-height:1.5;color:var(--ink2);text-wrap:pretty',
    h3: "margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:40px;line-height:.9;text-transform:uppercase",
    input: 'width:100%;min-height:48px;padding:12px 16px;border-radius:14px;border:1px solid var(--line2);background:var(--bg);color:var(--ink);font-size:16px;font-weight:400',
    label: 'display:flex;flex-direction:column;gap:8px;font-size:14px;font-weight:600;color:var(--ink2)',
    btn: 'min-height:52px;padding:0 24px;border-radius:999px;border:0;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:16px;cursor:pointer',
    btnSm: 'min-height:48px;padding:0 20px;border-radius:999px;border:0;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:15px;cursor:pointer',
    ghost: 'min-height:52px;padding:0 16px;border-radius:999px;border:0;background:transparent;color:var(--ink2);font-weight:600;font-size:16px;cursor:pointer',
    link: 'min-height:44px;padding:0;border:0;background:none;color:var(--ink);font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:4px;cursor:pointer',
    chipBtn: (c, extra) => `min-height:44px;padding:0 ${extra || 16}px;border-radius:999px;border:1.5px solid ${c.bd};background:${c.bg};color:${c.fg};font-weight:600;font-size:14px;cursor:pointer`
  };
  const Eyebrow = (num, label) => html`<div style=${S.eyebrow}><span style="color:var(--acc-text)">${num}</span><span style="width:40px;height:1px;background:var(--line2)"></span><span>${label}</span></div>`;

  class App extends React.Component {
    static SECTIONS = [['programme', '01', 'Prog'], ['bande', '02', 'Bande'], ['tricount', '03', 'Sous'], ['photos', '04', 'Photos'], ['punchlines', '05', 'Mur'], ['carte', '06', 'Carte'], ['playlist', '07', 'Son']];
    static TAGS = ['Voiture', 'Bouffe', 'Boissons', 'Enceinte', 'Jeux', 'Matériel'];
    static STATUS = ['confirmé', 'à confirmer', 'absent'];
    static D_START = '2026-12-11T16:00:00+01:00';
    static D_END = '2026-12-14T11:00:00+01:00';
    static BASE = { lat: 45.8890, lng: 6.1225 };
    static ADDRESS = '12 Rue des Jardins, 74000 Annecy, France';
    static LOCAL = 'qg-annecy-v3:local:';

    static person(id, name, status, from, badge, orga) {
      return { id, name, status, from, badge: badge || '', orga: !!orga, tags: [], note: '', arriveDay: '', arriveTime: '', leaveDay: '', leaveTime: '' };
    }
    static SEED_PEOPLE = [
      App.person('p1', 'Elodie', 'confirmé', 'Toulouse', 'La locale de l’étape'),
      App.person('p2', 'Romain', 'confirmé', 'Nancy', 'L’orga', true),
      App.person('p3', 'Margaud', 'confirmé', 'Nice'),
      App.person('p4', 'Fabrice', 'confirmé', 'Versailles', 'Aka Fafa'),
      App.person('p5', 'Bastien', 'confirmé', 'Nice'),
      App.person('p6', 'Karla', 'confirmé', 'Nice'),
      App.person('p7', 'Clement', 'confirmé', 'Rennes'),
      App.person('p8', 'Alice', 'confirmé', 'Saint-Étienne'),
      App.person('p9', 'Axel', 'à confirmer', 'Chaumont'),
      App.person('p10', 'Manu', 'absent', '')
    ];
    static SEED_IDEAS = [
      { id: 'i1', text: 'Marché de Noël et vin chaud sur les quais', by: '', votes: [], at: 1 },
      { id: 'i2', text: 'Balade dans la vieille ville et le long des canaux', by: '', votes: [], at: 2 },
      { id: 'i3', text: 'Fondue ou raclette géante à l’Airbnb', by: '', votes: [], at: 3 },
      { id: 'i4', text: 'Resto savoyard, réservé pour dix', by: '', votes: [], at: 4 },
      { id: 'i5', text: 'Tournée des bars, quai Perrière', by: '', votes: [], at: 5 }
    ];
    static SLOTS = { matin: ['09:30', 'Matin'], midi: ['12:30', 'Midi'], aprem: ['15:00', 'Après-midi'], soir: ['19:30', 'Soir'] };
    static HINTS = {
      first: { aprem: 'Les premiers arrivés posent les sacs. Quelqu’un s’occupe des courses pour la raclette ?', soir: 'Premier soir : fondue ou raclette à l’Airbnb, le temps que tout le monde débarque.' },
      mid: {
        matin: ['Marché de la vieille ville, croissants, réveil en douceur.', 'Grasse mat’ collective ou balade le long des canaux ?'],
        midi: ['Resto savoyard ? Il faudra réserver pour dix.', 'Restes de fromage, ou on ressort ?'],
        aprem: ['Vieille ville, canaux et chalets du marché de Noël.', 'Tour du lac à pied, ou sieste stratégique.'],
        soir: ['Vin chaud au marché de Noël, puis bars du quai Perrière ?', 'La grosse soirée. Quelqu’un a une idée ?']
      },
      last: { matin: 'Rangement de l’Airbnb. Tout le monde. Oui, toi aussi.', midi: 'Dernier repas ensemble avant la route.' }
    };
    static CATS = { noel: 'Noël', balade: 'Vieille ville', restos: 'Savoyard', bars: 'Bars & soirées', vues: 'Lac & vues', neige: 'Neige' };
    static SPOTS = [
      { id: 'n1', cat: 'noel', name: 'Marché de Noël, quai de Vicenza', lat: 45.8996, lng: 6.1292, desc: 'Près de 200 chalets entre le quartier du Lac et les quais. Ouvert jusqu’à 22 h du jeudi au samedi.' },
      { id: 'n2', cat: 'noel', name: 'Jardins de l’Europe', lat: 45.9000, lng: 6.1335, desc: 'La zone festive : chalets gourmands et patinoire face au lac.' },
      { id: 'n3', cat: 'noel', name: 'Illuminations de la vieille ville', lat: 45.8980, lng: 6.1230, desc: 'Projections sur la porte Sainte-Claire et Notre-Dame-de-Liesse, tous les soirs de 17 h à 23 h 45.' },
      { id: 'n4', cat: 'noel', name: 'Château de Menthon-Saint-Bernard', lat: 45.8555, lng: 6.2010, desc: 'Déguisé en château du Père Noël pour les fêtes. Pour les âmes d’enfant.', time: '≈ 20 min en voiture' },
      { id: 'b1', cat: 'balade', name: 'Palais de l’Isle', lat: 45.8987, lng: 6.1266, desc: 'L’ancienne prison posée sur le Thiou. LA carte postale d’Annecy.' },
      { id: 'b2', cat: 'balade', name: 'Pont des Amours', lat: 45.9013, lng: 6.1336, desc: 'Cliché assumé. Photo de groupe obligatoire, bisous facultatifs.' },
      { id: 'b3', cat: 'balade', name: 'Les canaux du Thiou', lat: 45.8992, lng: 6.1245, desc: 'Le tour de la vieille ville au fil de l’eau, entre deux vins chauds.' },
      { id: 'r1', cat: 'restos', name: 'Rue Sainte-Claire', lat: 45.8984, lng: 6.1222, desc: 'Arcades, fondues et raclettes. Réserver pour dix, ou attendre pour dix.' },
      { id: 'r2', cat: 'restos', name: 'Marché de la vieille ville', lat: 45.8995, lng: 6.1238, desc: 'Mardi, vendredi et dimanche matin. Le fromage pour la raclette, c’est ici.' },
      { id: 'r3', cat: 'restos', name: 'Thônes, pays du reblochon', lat: 45.8818, lng: 6.3248, desc: 'Le reblochon fermier à la source, si quelqu’un a une voiture et du courage.', time: '≈ 35 min en voiture' },
      { id: 't1', cat: 'bars', name: 'Quai Perrière', lat: 45.8993, lng: 6.1250, desc: 'Les bars au bord du Thiou. Spritz en été, vin chaud en décembre.' },
      { id: 't2', cat: 'bars', name: 'Quai de l’Évêché', lat: 45.8983, lng: 6.1262, desc: 'L’autre rive du canal. Même ambiance, un peu moins de monde.' },
      { id: 'v1', cat: 'vues', name: 'Le Pâquier', lat: 45.9008, lng: 6.1320, desc: 'La grande pelouse face au lac et aux sommets enneigés.' },
      { id: 'v2', cat: 'vues', name: 'Plage d’Albigny', lat: 45.9040, lng: 6.1478, desc: 'Le lac en hiver, lumière rasante. Pour les braves du bain polaire.' },
      { id: 's1', cat: 'neige', name: 'Le Semnoz', lat: 45.8085, lng: 6.1040, desc: 'La station la plus proche : luge, raquettes et Mont-Blanc en face si le ciel est d’accord.', time: '≈ 35 min en voiture' },
      { id: 's2', cat: 'neige', name: 'La Clusaz', lat: 45.9045, lng: 6.4235, desc: 'Le vrai ski, pour ceux qui ont envie de se lever tôt.', time: '≈ 50 min en voiture' }
    ];
    static EMPTY_SPOT = { name: '', cat: 'bars', desc: '', addr: '' };

    constructor(props) {
      super(props);
      const C = App;
      this.store = new window.QGStore(CFG);
      this.mapRef = React.createRef();
      this.fileRef = React.createRef();
      this.state = {
        now: Date.now(), synced: false, syncFailed: false,
        people: C.SEED_PEOPLE, expenses: [], photos: [], quotes: [], proposals: {}, ideas: C.SEED_IDEAS, spots: [], playlistUrl: '', tracks: [],
        plEditing: false, plDraft: '', tTitle: '', tArtist: '',
        base: this.load('base', C.BASE),
        me: this.load('me', null),
        theme: this.load('theme', props.modeParDefaut === 'clair' ? 'light' : 'dark'),
        day: 0, wide: false, active: null,
        sheet: null, formFor: null, fdraft: null, toast: null,
        newPerson: '', ideaDraft: '',
        slotEditing: null, slotDraft: '',
        eLabel: '', eAmount: '', ePayer: '', eFor: null, eError: '',
        dragging: false, lightbox: null,
        qOpen: false, qText: '', qAuthor: '', qMoment: '',
        cat: 'all', selected: 'home',
        sOpen: false, sDraft: C.EMPTY_SPOT, placing: false, sBusy: false,
        weather: null
      };
    }

    // Préférences propres à ce téléphone (identité, thème, position du QG) : localStorage.
    load(k, fb) { try { const v = localStorage.getItem(App.LOCAL + k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
    save(k, v) { try { localStorage.setItem(App.LOCAL + k, JSON.stringify(v)); return true; } catch (e) { return false; } }

    // Données partagées : écriture optimiste puis envoi au store (Supabase ou local).
    commit(k, v, msg) {
      const ops = this.store.diff(k, this.state[k], v);
      this.store.apply(k, ops);
      this.setState({ [k]: v });
      if (msg) this.flash(msg);
      this.store.write(k, ops).catch(() => {
        this.flash(k === 'photos' && !this.store.remote ? 'Plus de place pour les photos en mode local. Il faut brancher Supabase.' : 'Pas réussi à enregistrer. Vérifie ta connexion et réessaie.');
      });
      return true;
    }
    flash(msg) { clearTimeout(this.toastT); this.setState({ toast: msg }); this.toastT = setTimeout(() => this.setState({ toast: null }), 2800); }
    requireMe(fn) { if (this.state.me) fn(); else { this.pending = fn; this.setState({ sheet: 'who' }); } }
    uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

    dates() {
      const ds = new Date(App.D_START), de = new Date(App.D_END);
      const s = new Date(this.props.dateDepart || ds), e = new Date(this.props.dateRetour || de);
      return { start: isNaN(s) ? ds : s, end: isNaN(e) ? de : e };
    }
    dayKey(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
    dayList() {
      const { start, end } = this.dates(), endK = this.dayKey(end), out = [];
      for (let i = 0; i < 7; i++) { const d = new Date(start.getTime() + i * 864e5), k = this.dayKey(d); if (k > endK) break; out.push({ key: k, date: d }); }
      return out.length ? out : [{ key: this.dayKey(start), date: start }];
    }
    travel(s) {
      if (s.time) return s.time;
      const b = this.state.base, toR = (x) => x * Math.PI / 180;
      const dLat = toR(s.lat - b.lat), dLng = toR(s.lng - b.lng);
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(toR(b.lat)) * Math.cos(toR(s.lat)) * Math.sin(dLng / 2) ** 2;
      const km = 2 * 6371 * Math.asin(Math.sqrt(a));
      if (km < 0.15) return 'Sur place';
      if (km <= 2.6) return `≈ ${Math.max(5, Math.round(km * 1.3 / 4.5 * 60 / 5) * 5)} min à pied`;
      return `≈ ${Math.max(10, Math.round((km * 1.4 / 40 * 60 + 5) / 5) * 5)} min en voiture`;
    }
    allSpots() { return App.SPOTS.concat(this.state.spots || []); }
    home() { return { id: 'home', cat: 'home', name: 'L’Airbnb', lat: this.state.base.lat, lng: this.state.base.lng, desc: '12 rue des Jardins, Annecy. Notre QG pour quatre jours : tous les temps de trajet partent d’ici.', time: 'Point zéro' }; }

    snapshot() { const st = this.state; return { theme: st.theme, cat: st.cat, selected: st.selected, spots: st.spots, base: st.base }; }

    componentDidMount() {
      // Installation de l'appli : l'invitation a pu arriver avant le montage (voir index.html).
      this.installEvt = window.__qgInstall || null;
      this.onInstallable = (e) => { e.preventDefault(); this.installEvt = e; this.forceUpdate(); };
      this.onInstalled = () => { this.installEvt = null; window.__qgInstall = null; this.setState({ installHelp: false }); };
      window.addEventListener('beforeinstallprompt', this.onInstallable);
      window.addEventListener('appinstalled', this.onInstalled);
      this._prev = this.snapshot();
      this.applyTheme();
      this.timer = setInterval(() => this.setState({ now: Date.now() }), 1000);
      this.onResize = () => { const w = window.innerWidth >= 960; if (w !== this.state.wide) this.setState({ wide: w }, () => this.map && setTimeout(() => this.map && this.map.resize(), 50)); };
      this.onResize();
      window.addEventListener('resize', this.onResize);
      this.onKey = (e) => {
        if (this.state.lightbox != null) {
          if (e.key === 'Escape') this.setState({ lightbox: null });
          if (e.key === 'ArrowRight') this.stepLb(1);
          if (e.key === 'ArrowLeft') this.stepLb(-1);
        } else if (this.state.sheet && e.key === 'Escape') this.closeSheet();
      };
      window.addEventListener('keydown', this.onKey);
      if ('IntersectionObserver' in window) {
        this.io = new IntersectionObserver((entries) => {
          entries.forEach((en) => { if (en.isIntersecting) this.setState({ active: en.target.id === 'fin' ? 'playlist' : en.target.id === 'top' ? null : en.target.id }); });
        }, { rootMargin: '-45% 0px -50% 0px' });
        setTimeout(() => ['top', ...App.SECTIONS.map((s) => s[0]), 'fin'].forEach((id) => { const el = document.getElementById(id); if (el) this.io.observe(el); }), 50);
      }
      this.syncStore();
      this.waitMap(0);
      this.fetchWeather();
      if (!this.load('base', null)) this.locateBase();
    }

    async syncStore() {
      try {
        const data = await this.store.load({ people: App.SEED_PEOPLE, ideas: App.SEED_IDEAS });
        this.setState(Object.assign({ synced: true, syncFailed: false }, data));
        if (!this.subscribed) { this.store.subscribe((k, v) => this.setState({ [k]: v })); this.subscribed = true; }
        if (this.store.migratedCount) this.flash('Ce que tu avais rempli avant est maintenant visible par toute la bande.');
      } catch (e) {
        this.setState({ synced: false, syncFailed: true });
        this.flash('Connexion à la base impossible. Tes modifs ne seront pas partagées.');
      }
    }

    // Champ d'heure de la fiche : « Choisir l'heure » tant qu'il est vide (sur iPhone, un champ
    // horaire vide s'affiche sans aucun texte). Le champ natif, invisible, couvre la pilule :
    // un toucher ouvre la molette du téléphone. Si le navigateur refuse d'ouvrir le sélecteur,
    // le champ natif devient visible et on tape l'heure.
    renderTimeField(fd, key, field, aria) {
      const v = fd[field] || '';
      const editing = this.state.timeEdit === key;
      const text = v ? v.replace(':', ' h ').replace(/ h 00$/, ' h') : 'Choisir l’heure';
      const open = (e) => { const el = e.currentTarget; try { if (el.showPicker) el.showPicker(); } catch (x) { this.setState({ timeEdit: key }); } };
      const done = () => { if (this.state.timeEdit === key) this.setState({ timeEdit: '' }); };
      const pill = 'position:relative;display:inline-flex;align-items:center;gap:10px;min-height:52px;min-width:176px;padding:0 18px 0 14px;border-radius:999px;border:1.5px solid ' + (v ? 'var(--acc)' : 'var(--line2)') + ';background:var(--bg);color:var(--ink);cursor:pointer';
      const native = 'position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;margin:0;padding:0 16px;border:0;border-radius:999px;opacity:' + (editing ? '1' : '0') + ';background:' + (editing ? 'var(--bg)' : 'transparent') + ';color:var(--ink);font-size:16px;cursor:pointer';
      return html`<span style="display:inline-flex;align-items:center;gap:4px">
        <label style=${pill}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style="flex:none;color:var(--acc-text)"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          <span style="display:flex;flex-direction:column;gap:2px;line-height:1.1">
            <span style="font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--ink2)">Heure</span>
            <span style=${'font-size:15px;font-weight:600;color:' + (v ? 'var(--ink)' : 'var(--ink2)')}>${text}</span>
          </span>
          <input id=${'f-' + key + '-time'} type="time" value=${v} onChange=${(e) => this.setFD({ [field]: e.target.value })} onClick=${open} onBlur=${done} aria-label=${aria} style=${native} />
        </label>
        ${v && html`<button onClick=${() => this.setFD({ [field]: '' })} aria-label=${'Effacer l’' + aria.charAt(0).toLowerCase() + aria.slice(1)} style="width:44px;height:44px;flex:none;border:0;border-radius:50%;background:transparent;color:var(--ink2);font-size:20px;line-height:1;cursor:pointer">×</button>`}
      </span>`;
    }

    // Bouton « Installer l'appli » : invitation native sur Android et ordinateur (Chrome, Edge),
    // mode d'emploi sur iPhone, où l'installation passe par le menu Partager de Safari.
    // Caché quand le site est déjà ouvert depuis l'écran d'accueil.
    isStandalone() {
      try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; }
    }
    async install() {
      const evt = this.installEvt;
      if (!evt) { this.setState({ installHelp: !this.state.installHelp }); return; }
      try {
        evt.prompt();
        const choice = await evt.userChoice;
        if (choice && choice.outcome === 'accepted') this.flash('Appli installée. Elle t’attend sur l’écran d’accueil.');
      } catch (e) { /* invitation déjà utilisée */ }
      this.installEvt = null; window.__qgInstall = null; this.forceUpdate();
    }
    renderInstall() {
      if (this.isStandalone()) return null;
      const ua = navigator.userAgent || '';
      const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const help = ios
        ? 'Dans Safari, touche Partager (parfois rangé dans le menu « … »), puis « Sur l’écran d’accueil ». Si le lien s’est ouvert dans WhatsApp ou Messenger, passe d’abord par « Ouvrir dans Safari ».'
        : 'Ouvre le menu du navigateur (⋮), puis « Installer l’application » ou « Ajouter à l’écran d’accueil ». Si le lien s’est ouvert dans WhatsApp ou Messenger, ouvre-le d’abord dans Chrome.';
      const open = !this.installEvt && !!this.state.installHelp;
      return html`<${React.Fragment}>
        <button onClick=${() => this.install()} aria-expanded=${this.installEvt ? undefined : open} style="min-height:56px;padding:0 24px;border-radius:999px;border:1px solid rgba(243,239,230,.38);background:rgba(8,19,28,.45);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#f3efe6;font-weight:600;font-size:16px;display:inline-flex;align-items:center;gap:10px;cursor:pointer" style-hover="border-color:#f3efe6">Installer l’appli <span aria-hidden="true">+</span></button>
        ${open && html`<p style="flex-basis:100%;margin:0;max-width:44ch;padding:14px 18px;border-radius:20px;background:rgba(8,19,28,.8);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#f3efe6;font-size:15px;line-height:1.45">${help.replace(/« /g, '« ').replace(/ »/g, ' »').replace(/ \(/g, ' (')}</p>`}
      <//>`;
    }

    // Bandeau toujours visible tant que les données ne sont pas partagées : sans lui,
    // chacun remplit sa fiche en croyant que les autres la voient.
    renderSyncBanner(st) {
      const remote = this.store.remote;
      if (remote && !st.syncFailed) return null;
      const text = remote
        ? 'Connexion à la base impossible : ce que tu modifies n’est pas partagé.'
        : 'Mode test : ce que tu remplis reste sur ce téléphone, la bande ne le voit pas encore.';
      return html`<div role="status" style="position:sticky;top:0;z-index:1001;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 16px;padding:calc(10px + env(safe-area-inset-top)) clamp(16px,5vw,64px) 10px;background:#f2874a;color:#1b0d04;font-weight:600;font-size:14px;line-height:1.35;text-align:center">
        <span>${text}</span>
        ${remote && html`<button onClick=${() => this.syncStore()} style="min-height:36px;padding:0 14px;border-radius:999px;border:1.5px solid #1b0d04;background:transparent;color:#1b0d04;font-weight:600;font-size:14px;cursor:pointer">Réessayer</button>`}
      </div>`;
    }

    componentWillUnmount() {
      clearInterval(this.timer); clearTimeout(this.toastT); clearTimeout(this.mapT);
      window.removeEventListener('resize', this.onResize);
      window.removeEventListener('keydown', this.onKey);
      window.removeEventListener('beforeinstallprompt', this.onInstallable);
      window.removeEventListener('appinstalled', this.onInstalled);
      this.store.unsubscribe();
      if (this.io) this.io.disconnect();
      if (this.map) { this.map.remove(); this.map = null; }
    }

    componentDidUpdate() {
      const p = this._prev || this.snapshot(), n = this.snapshot();
      this._prev = n;
      if (p.theme !== n.theme) { this.applyTheme(); this.styleMap(); this.drawMarkers(); }
      else if (p.cat !== n.cat || p.selected !== n.selected || p.spots !== n.spots || p.base !== n.base) this.drawMarkers();
    }

    applyTheme() { document.documentElement.setAttribute('data-theme', this.state.theme); }
    go(id) {
      const el = document.getElementById(id); if (!el) return;
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 8, behavior: reduce ? 'auto' : 'smooth' });
    }

    // --- Géocodage (Nominatim, sans clé) ------------------------------------------
    async geocode(q) {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&countrycodes=fr&viewbox=5.9,46.1,6.6,45.6&bounded=1&q=${encodeURIComponent(q)}`;
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      if (!j || !j.length) return null;
      const lat = +j[0].lat, lng = +j[0].lon;
      return isFinite(lat) && isFinite(lng) ? { lat, lng } : null;
    }
    async locateBase() {
      try {
        const pos = await this.geocode(App.ADDRESS);
        if (pos && Math.abs(pos.lat - App.BASE.lat) < 0.05 && Math.abs(pos.lng - App.BASE.lng) < 0.05) { this.save('base', pos); this.setState({ base: pos }); }
      } catch (e) { /* on garde la position approximative */ }
    }

    // --- Carte (MapLibre + OpenFreeMap, sans clé ni compte) ----------------------------
    waitMap(n) {
      if (window.maplibregl && this.mapRef.current) return this.initMap();
      if (n < 120) this.mapT = setTimeout(() => this.waitMap(n + 1), 150);
    }
    styleUrl() {
      if (this.styleFallback) return 'https://tiles.openfreemap.org/styles/liberty';
      return this.state.theme === 'light' ? 'https://tiles.openfreemap.org/styles/positron' : 'https://tiles.openfreemap.org/styles/fiord';
    }
    initMap() {
      const ML = window.maplibregl; if (this.map) return;
      try {
        this.curStyle = this.styleUrl();
        this.map = new ML.Map({
          container: this.mapRef.current, style: this.curStyle, center: [6.13, 45.896], zoom: 13.2,
          attributionControl: false, cooperativeGestures: true, dragRotate: false, pitchWithRotate: false, touchPitch: false,
          locale: {
            'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + molette pour zoomer',
            'CooperativeGesturesHandler.MacHelpText': '⌘ + molette pour zoomer',
            'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts pour bouger la carte',
            'NavigationControl.ZoomIn': 'Zoomer', 'NavigationControl.ZoomOut': 'Dézoomer'
          }
        });
        this.map.addControl(new ML.NavigationControl({ showCompass: false }), 'top-right');
        this.map.addControl(new ML.AttributionControl({ compact: true }), 'bottom-right');
        this.map.on('load', () => { this.mapLoaded = true; this.styleMap(); });
        this.map.on('error', () => {
          if (this.mapLoaded || this.styleFallback) return;
          this.styleFallback = true; this.curStyle = this.styleUrl();
          try { this.map.setStyle(this.curStyle); } catch (x) { /* rien */ }
        });
        this.map.on('click', (e) => { if (this.state.placing && e && e.lngLat) this.addSpotAt({ lat: e.lngLat.lat, lng: e.lngLat.lng }); });
        this.marks = [];
        this.styleMap(); this.drawMarkers();
        setTimeout(() => this.map && this.map.resize(), 300);
      } catch (e) { /* la carte ne doit jamais faire tomber la page */ }
    }
    styleMap() {
      if (!this.map) return;
      try {
        const light = this.state.theme === 'light';
        const url = this.styleUrl();
        if (url !== this.curStyle) { this.curStyle = url; this.map.setStyle(url); }
        const c = this.map.getContainer();
        c.style.background = 'var(--bg2)';
        c.style.fontFamily = "'Instrument Sans', system-ui, sans-serif";
        this.map.getCanvas().style.filter = light ? 'saturate(.75)' : (this.styleFallback ? 'invert(1) hue-rotate(185deg) brightness(.9) saturate(.6)' : 'saturate(.9) brightness(1.05)');
        c.querySelectorAll('.maplibregl-ctrl-group').forEach((g) => { g.style.borderRadius = '14px'; g.style.overflow = 'hidden'; g.style.margin = '12px 12px 0 0'; g.style.boxShadow = '0 0 0 1px var(--line)'; g.style.filter = light ? 'none' : 'invert(1) hue-rotate(180deg)'; });
        c.querySelectorAll('.maplibregl-ctrl-group button').forEach((bt) => { bt.style.width = '44px'; bt.style.height = '44px'; });
      } catch (e) { /* idem */ }
    }
    drawMarkers() { try { this._drawMarkers(); } catch (e) { /* idem */ } }
    _drawMarkers() {
      const ML = window.maplibregl; if (!this.map || !ML) return;
      (this.marks || []).forEach((m) => m.remove()); this.marks = [];
      const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
      const list = [this.home()].concat(this.allSpots().filter((s) => this.state.cat === 'all' || s.cat === this.state.cat));
      list.forEach((s) => {
        if (!isFinite(s.lat) || !isFinite(s.lng)) return;
        const sel = s.id === this.state.selected, home = s.id === 'home';
        const size = sel ? 26 : home ? 22 : 18;
        const ring = sel ? ',0 0 0 8px rgba(242,135,74,.35)' : '';
        const dot = home
          ? `<div style="width:${size}px;height:${size}px;border-radius:6px;background:var(--ink);border:3px solid var(--bg);box-shadow:0 0 0 1.5px var(--ink)${ring}"></div>`
          : `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${s.by ? 'var(--ink)' : '#f2874a'};border:3px solid var(--bg);box-shadow:0 0 0 1.5px #f2874a${ring}"></div>`;
        const label = sel || home ? `<div style="position:absolute;left:${size + 8}px;top:50%;transform:translateY(-50%);white-space:nowrap;padding:5px 10px;border-radius:999px;background:var(--bg);color:var(--ink);font:600 13px/1.2 'Instrument Sans',system-ui,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.25);pointer-events:none">${esc(s.name)}</div>` : '';
        const el = document.createElement('div');
        el.style.zIndex = sel ? '3' : home ? '2' : '1';
        el.style.cursor = 'pointer';
        el.title = s.name;
        el.setAttribute('role', 'button'); el.setAttribute('aria-label', s.name);
        el.innerHTML = `<div style="position:relative;width:${size}px;height:${size}px">${dot}${label}</div>`;
        el.addEventListener('click', (ev) => { ev.stopPropagation(); this.selectSpot(s.id, false); });
        this.marks.push(new ML.Marker({ element: el, anchor: 'center' }).setLngLat([s.lng, s.lat]).addTo(this.map));
      });
    }
    panTo(s) { try { if (this.map && s) this.map.easeTo({ center: [s.lng, s.lat], duration: 500 }); } catch (e) { /* idem */ } }
    selectSpot(id, pan) {
      this.setState({ selected: id });
      const s = id === 'home' ? this.home() : this.allSpots().find((x) => x.id === id);
      if (pan) this.panTo(s);
    }
    setCat(cat) {
      const cur = this.allSpots().find((s) => s.id === this.state.selected);
      const keep = this.state.selected === 'home' || cat === 'all' || (cur && cur.cat === cat);
      this.setState({ cat, selected: keep ? this.state.selected : 'home' });
      const ML = window.maplibregl; if (!this.map || !ML) return;
      const pts = [this.home()].concat(this.allSpots().filter((s) => cat === 'all' || s.cat === cat)).filter((s) => isFinite(s.lat) && isFinite(s.lng));
      setTimeout(() => {
        try {
          if (!this.map || !pts.length) return;
          if (pts.length === 1) { this.map.easeTo({ center: [pts[0].lng, pts[0].lat], zoom: 14 }); return; }
          const bb = new ML.LngLatBounds([pts[0].lng, pts[0].lat], [pts[0].lng, pts[0].lat]);
          pts.forEach((p) => bb.extend([p.lng, p.lat]));
          this.map.fitBounds(bb, { padding: 48, maxZoom: 15, duration: 600 });
        } catch (e) { /* idem */ }
      }, 0);
    }
    async submitSpot() {
      const d = this.state.sDraft, name = d.name.trim();
      if (!name) { this.flash('Il manque le nom du lieu.'); return; }
      this.requireMe(async () => {
        this.setState({ sBusy: true });
        let pos = null;
        try { pos = await this.geocode(d.addr.trim() || name + ', Annecy'); } catch (e) { pos = null; }
        if (pos) this.addSpotAt(pos);
        else { this.setState({ placing: true, sBusy: false }); this.flash('Adresse introuvable. Tape sur la carte pour placer le point.'); }
      });
    }
    addSpotAt(pos) {
      const d = this.state.sDraft;
      const s = { id: this.uid('u'), cat: d.cat, name: d.name.trim() || 'Spot mystère', desc: d.desc.trim() || 'Ajouté sans commentaire. C’est louche, donc sûrement bien.', lat: pos.lat, lng: pos.lng, by: this.state.me || 'Quelqu’un' };
      if (this.commit('spots', [...this.state.spots, s], `${s.name} ajouté à la carte.`)) {
        this.setState({ sDraft: App.EMPTY_SPOT, sOpen: false, placing: false, sBusy: false, selected: s.id, cat: 'all' });
        setTimeout(() => this.panTo(s), 50);
      }
    }
    removeSpot(id) {
      const s = this.state.spots.find((x) => x.id === id);
      if (!s || !window.confirm(`Retirer « ${s.name} » de la carte ?`)) return;
      if (this.commit('spots', this.state.spots.filter((x) => x.id !== id), 'Adresse retirée.')) this.setState({ selected: 'home' });
    }

    // --- Météo (Open-Meteo, sans clé) ----------------------------------------------
    async fetchWeather() {
      const { start, end } = this.dates();
      const away = (start - Date.now()) / 864e5;
      if (away > 15 || end < Date.now() - 864e5) { this.setState({ weather: null }); return; }
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=45.899&longitude=6.129&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FParis&start_date=${this.dayKey(start)}&end_date=${this.dayKey(end)}`;
        const j = await (await fetch(url)).json();
        if (!j.daily) throw new Error('no data');
        this.setState({ weather: j.daily.time.map((t, i) => ({ max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], code: j.daily.weather_code[i], rain: j.daily.precipitation_probability_max[i] })) });
      } catch (e) { this.setState({ weather: null }); }
    }
    wmo(c) {
      if (c === 0) return 'grand soleil'; if (c <= 2) return 'plutôt beau'; if (c === 3) return 'couvert';
      if (c <= 48) return 'brouillard'; if (c <= 57) return 'bruine'; if (c <= 67) return 'pluie';
      if (c <= 77) return 'neige'; if (c <= 82) return 'averses'; return 'orages';
    }

    // --- Fiche perso / identité -------------------------------------------------------
    openForm(id) {
      const p = this.state.people.find((x) => x.id === id); if (!p) return;
      this.setState({ sheet: 'form', formFor: id, fdraft: { status: p.status, arriveDay: p.arriveDay || '', arriveTime: p.arriveTime || '', leaveDay: p.leaveDay || '', leaveTime: p.leaveTime || '', from: p.from || '', tags: [...(p.tags || [])], note: p.note || '', idea: '' } });
    }
    openMe() {
      const p = this.state.me && this.state.people.find((x) => x.name === this.state.me);
      if (p) this.openForm(p.id); else this.setState({ sheet: 'who' });
    }
    closeSheet() { this.pending = null; this.setState({ sheet: null }); }
    setFD(patch) { this.setState((s) => ({ fdraft: { ...s.fdraft, ...patch } })); }
    pickMe(name) {
      this.save('me', name);
      const p = this.state.people.find((x) => x.name === name);
      this.setState({ me: name }, () => {
        const fn = this.pending; this.pending = null;
        if (fn) { this.setState({ sheet: null }); fn(); }
        else if (p) this.openForm(p.id);
        else this.setState({ sheet: null });
      });
    }
    saveForm() {
      const id = this.state.formFor, d = this.state.fdraft, p = this.state.people.find((x) => x.id === id);
      if (!p || !d) return;
      const people = this.state.people.map((x) => x.id !== id ? x : { ...x, status: d.status, arriveDay: d.arriveDay, arriveTime: d.arriveTime, leaveDay: d.leaveDay, leaveTime: d.leaveTime, from: d.from.trim(), tags: d.tags, note: d.note.trim() });
      if (!this.commit('people', people)) return;
      const idea = (d.idea || '').trim();
      if (idea) this.commit('ideas', [...this.state.ideas, { id: this.uid('i'), text: idea, by: p.name, votes: [p.name], at: Date.now() }]);
      this.setState({ sheet: null, formFor: null, fdraft: null });
      this.flash(idea ? `Fiche à jour, et ton idée est en lice. Merci ${p.name} !` : `Fiche à jour. Merci ${p.name} !`);
    }

    // --- Actions ----------------------------------------------------------------------
    cycleStatus(id) {
      const ST = App.STATUS;
      this.commit('people', this.state.people.map((p) => p.id === id ? { ...p, status: ST[(ST.indexOf(p.status) + 1) % ST.length] } : p));
    }
    addPerson() {
      const name = this.state.newPerson.trim(); if (!name) return;
      if (this.state.people.some((p) => p.name.toLowerCase() === name.toLowerCase())) { this.flash(`${name} est déjà dans la bande.`); return; }
      if (this.commit('people', [...this.state.people, App.person(this.uid('p'), name, 'à confirmer', '')], `Bienvenue ${name}.`)) this.setState({ newPerson: '' });
    }
    submitSlot(id) {
      const title = this.state.slotDraft.trim();
      if (!title) { this.flash('Une idée, même mauvaise, c’est déjà une idée.'); return; }
      if (this.commit('proposals', { ...this.state.proposals, [id]: { title, by: this.state.me } }, 'Idée proposée au groupe.')) this.setState({ slotEditing: null, slotDraft: '' });
    }
    addIdea() {
      const text = this.state.ideaDraft.trim(); if (!text) return;
      this.requireMe(() => { if (this.commit('ideas', [...this.state.ideas, { id: this.uid('i'), text, by: this.state.me, votes: [this.state.me], at: Date.now() }], 'Idée ajoutée.')) this.setState({ ideaDraft: '' }); });
    }
    toggleVote(id) {
      this.requireMe(() => {
        const me = this.state.me;
        this.commit('ideas', this.state.ideas.map((i) => i.id !== id ? i : { ...i, votes: i.votes.includes(me) ? i.votes.filter((n) => n !== me) : [...i.votes, me] }));
      });
    }
    addExpense(payer, forList) {
      const amount = parseFloat(String(this.state.eAmount).replace(/\s/g, '').replace(',', '.'));
      const label = this.state.eLabel.trim();
      if (!label) return this.setState({ eError: 'Dis-nous pour quoi, sinon c’est louche.' });
      if (!(amount > 0)) return this.setState({ eError: 'Il manque le montant. Même approximatif, on te fait confiance.' });
      if (!forList.length) return this.setState({ eError: 'Personne n’en a profité ? Coche au moins une personne.' });
      const e = { id: this.uid('e'), label, amount: Math.round(amount * 100) / 100, payer, for: forList, at: Date.now() };
      if (this.commit('expenses', [e, ...this.state.expenses], 'Dépense ajoutée. Les comptes sont à jour.')) this.setState({ eLabel: '', eAmount: '', eFor: null, eError: '' });
    }
    removeExpense(id) {
      const e = this.state.expenses.find((x) => x.id === id);
      if (!e || !window.confirm(`Supprimer « ${e.label} » ?`)) return;
      this.commit('expenses', this.state.expenses.filter((x) => x.id !== id), 'Dépense supprimée.');
    }
    split(people, expenses) {
      const paid = {}, owed = {};
      people.forEach((p) => { paid[p.name] = 0; owed[p.name] = 0; });
      let total = 0;
      expenses.forEach((e) => {
        total += e.amount;
        paid[e.payer] = (paid[e.payer] || 0) + e.amount;
        const k = e.for.length || 1;
        e.for.forEach((n) => { owed[n] = (owed[n] || 0) + e.amount / k; });
      });
      const names = Array.from(new Set(Object.keys(paid).concat(Object.keys(owed))));
      const bal = names.map((n) => ({ name: n, paid: paid[n] || 0, owed: owed[n] || 0, net: Math.round(((paid[n] || 0) - (owed[n] || 0)) * 100) }));
      const cred = bal.filter((b) => b.net > 0).map((b) => ({ n: b.name, v: b.net })).sort((a, b) => b.v - a.v);
      const debt = bal.filter((b) => b.net < 0).map((b) => ({ n: b.name, v: -b.net })).sort((a, b) => b.v - a.v);
      const tr = []; let i = 0, j = 0;
      while (i < debt.length && j < cred.length) {
        const a = Math.min(debt[i].v, cred[j].v);
        if (a > 1) tr.push({ from: debt[i].n, to: cred[j].n, amount: a / 100 });
        debt[i].v -= a; cred[j].v -= a;
        if (debt[i].v <= 0) i++;
        if (cred[j].v <= 0) j++;
      }
      return { total, bal, tr };
    }
    addFiles(fileList) {
      const files = Array.from(fileList || []).filter((f) => /^image\//.test(f.type));
      if (!files.length) { this.flash('Que des images, s’il te plaît.'); return; }
      this.requireMe(async () => {
        this.flash(files.length > 1 ? `Envoi de ${files.length} photos…` : 'Envoi de la photo…');
        const out = []; let failed = 0;
        for (const f of files) {
          try {
            const id = this.uid('ph');
            const up = await this.store.uploadPhoto(id, await this.shrink(f));
            out.push({ id, by: this.state.me, at: Date.now(), src: up.src, path: up.path || '' });
          } catch (e) { failed++; }
        }
        if (!out.length) { this.flash('L’envoi a échoué. Vérifie ta connexion et réessaie.'); return; }
        const msg = out.length > 1 ? `${out.length} photos ajoutées. Le groupe te remercie.` : 'Photo ajoutée. Le groupe te remercie.';
        this.commit('photos', [...out, ...this.state.photos], failed ? `${msg} ${failed} n’a pas pu partir.` : msg);
      });
    }
    shrink(file) {
      return new Promise((res, rej) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => {
          const r = Math.min(1, 1280 / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.78));
        };
        img.onerror = rej; img.src = url;
      });
    }
    stepLb(d) { const n = this.state.photos.length; if (!n || this.state.lightbox == null) return; this.setState({ lightbox: (this.state.lightbox + d + n) % n }); }
    deletePhoto() {
      const ph = this.state.photos[this.state.lightbox]; if (!ph || !window.confirm('Supprimer cette photo pour tout le monde ?')) return;
      if (this.commit('photos', this.state.photos.filter((x) => x.id !== ph.id), 'Photo supprimée. Personne n’a rien vu.')) { this.setState({ lightbox: null }); this.store.removePhotoFile(ph); }
    }
    toggleLike(id) {
      this.requireMe(() => {
        const me = this.state.me;
        this.commit('quotes', this.state.quotes.map((q) => q.id !== id ? q : { ...q, likes: q.likes.includes(me) ? q.likes.filter((n) => n !== me) : [...q.likes, me] }));
      });
    }
    addQuote(author) {
      const text = this.state.qText.trim().replace(/^[«"\s]+|[»"\s]+$/g, '');
      if (!text) { this.flash('Il manque la phrase culte.'); return; }
      const q = { id: this.uid('q'), text, author, moment: this.state.qMoment.trim() || 'Quelque part pendant le week-end', likes: [], at: Date.now() };
      if (this.commit('quotes', [...this.state.quotes, q], 'Affichée au mur.')) this.setState({ qOpen: false, qText: '', qMoment: '' });
    }

    // --- Playlist ---------------------------------------------------------------------
    embedFor(url) {
      let m;
      if ((m = url.match(/open\.spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album)\/([A-Za-z0-9]+)/))) return { src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0`, h: 452, name: 'Spotify' };
      if ((m = url.match(/deezer\.com\/(?:[a-z]{2}\/)?playlist\/(\d+)/))) return { src: `https://widget.deezer.com/widget/dark/playlist/${m[1]}`, h: 420, name: 'Deezer' };
      if ((m = url.match(/music\.apple\.com\/(.+)/))) return { src: `https://embed.music.apple.com/${m[1]}`, h: 450, name: 'Apple Music' };
      if (/youtu/.test(url) && (m = url.match(/[?&]list=([A-Za-z0-9_-]+)/))) return { src: `https://www.youtube.com/embed/videoseries?list=${m[1]}`, h: 360, name: 'YouTube' };
      return null;
    }
    platformOf(url) {
      if (/spotify/.test(url)) return 'Spotify'; if (/deezer/.test(url)) return 'Deezer'; if (/apple/.test(url)) return 'Apple Music';
      if (/youtu/.test(url)) return 'YouTube'; if (/soundcloud/.test(url)) return 'SoundCloud'; return '';
    }
    savePlaylist() {
      const url = this.state.plDraft.trim();
      if (!/^https?:\/\/\S+$/.test(url)) { this.flash('Colle un lien complet, qui commence par https://'); return; }
      if (this.commit('playlistUrl', url, 'Playlist enregistrée. Montez le son.')) this.setState({ plEditing: false, plDraft: '' });
    }
    addTrack() {
      const title = this.state.tTitle.trim(), artist = this.state.tArtist.trim();
      if (!title) { this.flash('Il manque le titre du morceau.'); return; }
      this.requireMe(() => {
        const t = { id: this.uid('t'), title, artist, by: this.state.me, votes: [this.state.me], at: Date.now() };
        if (this.commit('tracks', [...this.state.tracks, t], 'Son proposé.')) this.setState({ tTitle: '', tArtist: '' });
      });
    }
    toggleTrackVote(id) {
      this.requireMe(() => {
        const me = this.state.me;
        this.commit('tracks', this.state.tracks.map((t) => t.id !== id ? t : { ...t, votes: t.votes.includes(me) ? t.votes.filter((n) => n !== me) : [...t.votes, me] }));
      });
    }
    removeTrack(id) {
      const t = this.state.tracks.find((x) => x.id === id);
      if (!t || !window.confirm(`Retirer « ${t.title} » ?`)) return;
      this.commit('tracks', this.state.tracks.filter((x) => x.id !== id), 'Son retiré. Personne ne saura.');
    }

    // --- Valeurs de rendu (reprises du design) --------------------------------------------
    renderVals() {
      const C = App, st = this.state, me = st.me;
      const { start, end } = this.dates();
      const now = st.now;
      const f = (d, o) => new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: 'Europe/Paris' }, o)).format(d);
      const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
      const eur = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });
      const pad = (n) => String(n).padStart(2, '0');
      const chip = (on) => on ? { bg: 'var(--acc)', fg: 'var(--on-acc)', bd: 'var(--acc)' } : { bg: 'transparent', fg: 'var(--ink)', bd: 'var(--line2)' };
      const joinNames = (a) => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];

      const days = this.dayList(), nDays = days.length;
      const diff = start - now;
      const phase = diff > 0 ? 'before' : now < end ? 'during' : 'after';
      let d = 0, hh = 0, m = 0, s = 0;
      if (diff > 0) { d = Math.floor(diff / 864e5); hh = Math.floor((diff % 864e5) / 36e5); m = Math.floor((diff % 36e5) / 6e4); s = Math.floor((diff % 6e4) / 1e3); }
      const todayIdx = days.findIndex((x) => x.key === this.dayKey(new Date(now)));
      const dayN = todayIdx >= 0 ? todayIdx + 1 : 1;
      const since = Math.max(0, Math.floor((now - end) / 864e5));
      const secondsEl = html`<span style="display:inline-flex;align-items:center;gap:10px">
        <span key=${'dot' + s} aria-hidden="true" style="width:10px;height:10px;border-radius:50%;background:#f2874a;animation:qgPulse 1s cubic-bezier(.2,.7,.3,1) both"></span>
        <span key=${'n' + s} style="display:inline-block;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:40px;line-height:1;animation:qgTick .45s cubic-bezier(.2,.7,.3,1) both">${pad(s)}</span>
      </span>`;
      const sameMonth = f(start, { month: 'long' }) === f(end, { month: 'long' });
      const dateLabel = (sameMonth ? f(start, { day: 'numeric' }) : f(start, { day: 'numeric', month: 'long' })) + ' — ' + f(end, { day: 'numeric', month: 'long', year: 'numeric' });

      const tabLabel = (x) => cap(f(x, { weekday: 'short' })) + ' ' + f(x, { day: 'numeric' });
      const keyLabel = (k) => { const dd = days.find((x) => x.key === k); return dd ? f(dd.date, { weekday: 'short', day: 'numeric' }) : f(new Date(k + 'T12:00:00+01:00'), { weekday: 'short', day: 'numeric', month: 'short' }); };
      const people = st.people;
      const coming = people.filter((p) => p.status !== 'absent');
      const activeNames = coming.map((p) => p.name);
      const moveList = (field, timeField, key) => coming.filter((p) => p[field] === key).sort((a, b) => (a[timeField] || '99').localeCompare(b[timeField] || '99')).map((p) => p.name + (p[timeField] ? ' ' + p[timeField].replace(':', ' h ') : ' (heure ?)')).join(', ');
      const ideasSorted = [...st.ideas].sort((a, b) => b.votes.length - a.votes.length || (a.at || 0) - (b.at || 0));
      let midIdx = 0;
      const progDays = days.map((dd, di) => {
        const pos = nDays === 1 ? 'mid' : di === 0 ? 'first' : di === nDays - 1 ? 'last' : 'mid';
        const keys = pos === 'first' ? ['aprem', 'soir'] : pos === 'last' ? ['matin', 'midi'] : ['matin', 'midi', 'aprem', 'soir'];
        const mi = pos === 'mid' ? midIdx++ : 0;
        const arrivals = moveList('arriveDay', 'arriveTime', dd.key), leaves = moveList('leaveDay', 'leaveTime', dd.key);
        return {
          key: dd.key, title: cap(f(dd.date, { weekday: 'long', day: 'numeric', month: 'long' })), showTitle: st.wide,
          arrivals, leaves, hasArrivals: !!arrivals, hasLeaves: !!leaves, hasMoves: !!(arrivals || leaves),
          blocks: keys.map((k) => {
            const id = `${dd.key}-${k}`, prop = st.proposals[id], editing = st.slotEditing === id;
            const hint = pos === 'mid' ? C.HINTS.mid[k][mi % 2] : C.HINTS[pos][k];
            return {
              id, time: C.SLOTS[k][0], label: prop ? C.SLOTS[k][1] : C.SLOTS[k][1] + ' · libre', hint,
              cardBg: prop ? 'var(--bg2)' : 'transparent', cardBd: prop ? 'solid transparent' : 'dashed var(--line2)',
              hasProposal: !!prop, noProposal: !prop, proposalTitle: prop ? prop.title : '', proposalBy: prop ? prop.by : '',
              editing, notEditing: !editing, cta: prop ? 'Changer d’idée' : 'Proposer un truc',
              draft: st.slotDraft, onDraft: (e) => this.setState({ slotDraft: e.target.value }),
              quick: editing ? ideasSorted.slice(0, 4).map((i) => ({ id: i.id, text: i.text, pick: () => this.setState({ slotDraft: i.text }) })) : [],
              startEdit: () => this.requireMe(() => this.setState({ slotEditing: id, slotDraft: prop ? prop.title : '' })),
              submit: () => this.submitSlot(id), cancel: () => this.setState({ slotEditing: null })
            };
          })
        };
      });
      const dayIdx = Math.min(st.day, nDays - 1);
      const W = st.weather;
      const normMax = ['5°', '6°', '5°', '4°'], normMin = ['−1°', '−2°', '−1°', '−2°'];
      const weatherDays = days.map((x, i) => W && W[i]
        ? { key: x.key, day: tabLabel(x.date), max: Math.round(W[i].max) + '°', min: Math.round(W[i].min) + '°', desc: this.wmo(W[i].code) + (W[i].rain >= 30 ? `, pluie ${W[i].rain} %` : '') }
        : { key: x.key, day: tabLabel(x.date), max: normMax[i % 4], min: normMin[i % 4], desc: 'normale de saison' });
      const pending = coming.filter((p) => !p.arriveDay).map((p) => p.name);

      const nC = people.filter((p) => p.status === 'confirmé').length;
      const maybe = people.filter((p) => p.status === 'à confirmer').map((p) => p.name);
      const out = people.filter((p) => p.status === 'absent').map((p) => p.name);
      const parts = [];
      if (maybe.length) parts.push(maybe.length <= 3 ? `${joinNames(maybe)} ${maybe.length > 1 ? 'hésitent' : 'hésite'} encore` : `${maybe.length} hésitent encore`);
      if (out.length) parts.push(out.length <= 3 ? `${joinNames(out)} ${out.length > 1 ? 'déclarent' : 'déclare'} forfait` : `${out.length} forfaits`);
      const peopleRows = people.map((p) => {
        const pill = p.status === 'confirmé' ? { bg: 'var(--acc)', fg: 'var(--on-acc)', bd: '1.5px solid var(--acc)' }
          : p.status === 'à confirmer' ? { bg: 'transparent', fg: 'var(--ink)', bd: '1.5px dashed var(--line2)' }
          : { bg: 'var(--bg3)', fg: 'var(--ink2)', bd: '1.5px solid transparent' };
        const badge = [p.badge, me === p.name ? 'C’est toi' : ''].filter(Boolean).join(' · ');
        const when = (k, t) => k ? keyLabel(k) + (t ? ' · ' + t.replace(':', ' h ') : '') : 'pas encore dit';
        return {
          id: p.id, name: p.name, badge, hasBadge: !!badge,
          statusLabel: cap(p.status), pillBg: pill.bg, pillFg: pill.fg, pillBd: pill.bd,
          cycle: () => this.cycleStatus(p.id),
          coming: p.status !== 'absent',
          fromText: p.from || 'on ne sait pas encore', arriveText: when(p.arriveDay, p.arriveTime), leaveText: when(p.leaveDay, p.leaveTime),
          tags: p.tags || [], hasTags: (p.tags || []).length > 0, note: p.note || '', hasNote: !!p.note,
          editLabel: me === p.name ? 'Modifier ma fiche' : 'Modifier la fiche',
          edit: () => this.openForm(p.id)
        };
      });

      const fd = st.fdraft, fp = st.formFor ? people.find((x) => x.id === st.formFor) : null;
      const fIsMe = !!(fp && fp.name === me);
      const dayChips = (field) => fd ? days.map((dd) => { const on = fd[field] === dd.key; return { key: dd.key, label: tabLabel(dd.date), on, ...chip(on), pick: () => this.setFD({ [field]: on ? '' : dd.key }) }; }) : [];

      const { total, bal, tr } = this.split(people, st.expenses);
      const payer = people.some((p) => p.name === st.ePayer) ? st.ePayer : (me && people.some((p) => p.name === me) ? me : (people[0] || {}).name || '');
      const forList = st.eFor || activeNames;
      const allOn = forList.length === people.length;
      const balanceRows = bal.filter((b) => b.paid > 0 || b.owed > 0).sort((a, b) => b.net - a.net).map((b) => ({
        key: b.name, name: b.name + (b.name === me ? ' (toi)' : ''),
        meta: `a payé ${eur(b.paid)} · sa part ${eur(b.owed)}`,
        netFmt: (b.net > 0 ? '+' : b.net < 0 ? '−' : '') + eur(Math.abs(b.net) / 100),
        netLabel: b.net > 1 ? 'à recevoir' : b.net < -1 ? 'à rembourser' : 'quitte',
        color: b.net > 1 ? 'var(--acc-text)' : 'var(--ink)'
      }));
      const transferRows = tr.map((t, i) => {
        const mine = me && (t.from === me || t.to === me);
        return { key: i, from: t.from === me ? 'Toi' : t.from, to: t.to === me ? 'toi' : t.to, amountFmt: eur(t.amount), bg: mine ? 'var(--bg3)' : 'var(--bg2)', bd: mine ? 'var(--acc)' : 'transparent' };
      });
      const expenseRows = [...st.expenses].sort((a, b) => (b.at || 0) - (a.at || 0)).map((e) => ({
        id: e.id, label: e.label, amountFmt: eur(e.amount), removeLabel: 'Supprimer ' + e.label,
        meta: `${e.payer} a payé · ${e.for.length === activeNames.length && activeNames.every((n) => e.for.includes(n)) ? 'pour tout le monde' : 'pour ' + e.for.join(', ')}`,
        remove: () => this.removeExpense(e.id)
      }));
      const options = people.map((p) => html`<option key=${p.id} value=${p.name}>${p.name}</option>`);

      const photos = st.photos;
      const lb = st.lightbox != null ? photos[st.lightbox] : null;

      const quotes = [...st.quotes].sort((a, b) => b.likes.length - a.likes.length || (a.at || 0) - (b.at || 0));
      const rots = [-1.5, 1, -0.5, 1.5, -1, 0.75];
      const quoteItems = quotes.map((q, i) => {
        const top = i === 0 && q.likes.length > 0, liked = !!me && q.likes.includes(me);
        return {
          id: q.id, text: q.text, author: q.author, moment: q.moment, likes: q.likes.length, top, liked,
          bg: top ? '#f2874a' : 'var(--paper)', sub: top ? '#1b0d04' : '#46535d', rot: rots[i % rots.length],
          likeBg: liked ? '#0f2130' : 'transparent', likeFg: liked ? '#f3efe6' : '#0f2130',
          like: () => this.toggleLike(q.id)
        };
      });
      const qAuthor = people.some((p) => p.name === st.qAuthor) ? st.qAuthor : (me || (people[0] || {}).name || '');

      const all = this.allSpots();
      const counts = {}; all.forEach((x) => { counts[x.cat] = (counts[x.cat] || 0) + 1; });
      const catChips = [['all', 'Tout', all.length]].concat(Object.keys(C.CATS).map((k) => [k, C.CATS[k], counts[k] || 0])).map(([k, label, count]) => ({ key: k, label, count, on: st.cat === k, ...chip(st.cat === k), select: () => this.setCat(k) }));
      const spots = all.filter((x) => st.cat === 'all' || x.cat === st.cat);
      const home = this.home();
      const sel = st.selected === 'home' ? home : (all.find((x) => x.id === st.selected) || home);
      const spotRows = spots.map((x) => ({ id: x.id, name: x.name, cat: C.CATS[x.cat] + (x.by ? ` · ajouté par ${x.by}` : ''), time: this.travel(x), on: x.id === st.selected, bg: x.id === st.selected ? 'var(--bg2)' : 'transparent', select: () => this.selectSpot(x.id, true) }));

      const footerBig = phase === 'before' ? `J-${d}` : phase === 'during' ? `J${dayN}` : `J+${since}`;
      const footerSub = phase === 'before' ? 'avant l’ouverture du QG. Romain a déjà fait sa valise, évidemment.' : phase === 'during' ? 'On y est. Lâche ton téléphone et va prendre un vin chaud.' : 'depuis le retour. Quelqu’un organise le prochain ?';
      const em = st.playlistUrl && this.embedFor(st.playlistUrl);
      const pf = this.platformOf(st.playlistUrl || '');

      return {
        st, me, phase, d, cdH: pad(hh), cdM: pad(m), secondsEl, dateLabel, dayN, nDays, since,
        days, progDays, dayIdx, weatherDays, W, pending, tabLabel, ideasSorted,
        nC, parts, peopleRows, fd, fp, fIsMe, dayChips, chip,
        total, tr, payer, forList, allOn, balanceRows, transferRows, expenseRows, options, eur, activeNames,
        photos, lb, f, quotes, quoteItems, qAuthor,
        catChips, spotRows, sel, home, footerBig, footerSub, em, pf, pad
      };
    }

    // --- Rendu (gabarit du design) ---------------------------------------------------------
    render() {
      const v = this.renderVals(), st = v.st, C = App;
      return html`<div style="position:relative;min-height:100vh;background:var(--bg);color:var(--ink);font-family:'Instrument Sans',system-ui,sans-serif;overflow-x:clip">
        ${this.props.grain !== false && html`<div aria-hidden="true" class="qg-grain"></div>`}
        ${this.renderSyncBanner(st)}
        ${this.renderHero(v)}
        ${this.renderNav(v)}
        <main>
          ${this.renderProgramme(v)}
          ${this.renderBande(v)}
          ${this.renderTricount(v)}
          ${this.renderPhotos(v)}
          ${this.renderPunchlines(v)}
          ${this.renderCarte(v)}
          ${this.renderPlaylist(v)}
        </main>
        ${this.renderFooter(v)}
        ${this.renderLightbox(v)}
        ${this.renderSheet(v)}
        ${st.toast && html`<div role="status" style="position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:1150;max-width:calc(100% - 32px);padding:12px 20px;border-radius:999px;background:#f3efe6;color:#0f2130;font-weight:600;font-size:15px;line-height:1.35;text-align:center;box-shadow:0 12px 32px rgba(0,0,0,.3)">${st.toast}</div>`}
      </div>`;
    }

    renderHero(v) {
      const st = v.st;
      const big = "font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(72px,18vw,200px);line-height:.8";
      const cdLabel = 'font-size:14px;font-weight:500;color:#c9d1d6';
      return html`<header id="top" style="position:relative;isolation:isolate;min-height:100svh;display:flex;flex-direction:column;overflow:hidden;border-radius:0 0 32px 32px;background:#08131c;color:#f3efe6">
        <div style="position:absolute;inset:0;z-index:-2">
          <img src="hero-lac.jpg" alt="" style="width:100%;height:100%;object-fit:cover;display:block" />
        </div>
        <div aria-hidden="true" style="position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(180deg,rgba(8,19,28,.86) 0%,rgba(8,19,28,.55) 42%,rgba(8,19,28,.5) 58%,rgba(8,19,28,.95) 82%,#08131c 100%)"></div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:calc(16px + env(safe-area-inset-top)) clamp(16px,5vw,64px) 16px;pointer-events:none">
          <div style="display:flex;align-items:center;gap:12px;pointer-events:auto">
            <span aria-hidden="true" style="width:48px;height:48px;border-radius:50%;background:#f2874a;color:#1b0d04;display:grid;place-items:center;font-size:26px;line-height:1">✻</span>
            <span style="font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase">QG · Annecy</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;pointer-events:auto">
            <button onClick=${() => this.openMe()} style="min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(243,239,230,.38);background:rgba(8,19,28,.45);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#f3efe6;font-weight:500;font-size:14px;cursor:pointer;white-space:nowrap" style-hover="border-color:#f3efe6">${v.me ? `Salut ${v.me}` : 'Tu es qui' + NB + '?'}</button>
            <button onClick=${() => { const t = st.theme === 'light' ? 'dark' : 'light'; this.save('theme', t); this.setState({ theme: t }); }} aria-label=${st.theme === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair'} title=${st.theme === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair'} style="width:44px;height:44px;flex:none;border-radius:50%;border:1px solid rgba(243,239,230,.38);background:rgba(8,19,28,.45);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);color:#f3efe6;font-size:20px;line-height:1;cursor:pointer" style-hover="border-color:#f3efe6">◐</button>
          </div>
        </div>

        <div style="padding:clamp(24px,6vh,64px) clamp(16px,5vw,64px) 0;display:flex;flex-direction:column;gap:16px;pointer-events:none">
          <p style="margin:0;font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase">Le week-end · ${v.dateLabel}</p>
          <h1 style="margin:0;padding-top:.14em;font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(64px,20vw,270px);line-height:.84;text-transform:uppercase;text-shadow:0 2px 32px rgba(0,0,0,.35)">Opération<br />Reblochon</h1>
        </div>

        <div style="margin-top:auto;padding:48px clamp(16px,5vw,64px) clamp(40px,7vh,72px);display:flex;flex-direction:column;gap:32px;pointer-events:none">
          <p style="margin:0;max-width:22ch;font-weight:500;font-size:clamp(24px,4.4vw,40px);line-height:1.15;text-wrap:balance">Quatre jours, un lac, huit potes. Neuf si Axel se décide.</p>

          ${v.phase === 'before' && html`<div style="display:flex;flex-direction:column;gap:16px">
            <span style="font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#c9d1d6">Le QG ouvre dans</span>
            <div role="timer" style="display:flex;align-items:flex-end;flex-wrap:wrap;gap:16px clamp(16px,4vw,48px);font-variant-numeric:tabular-nums">
              <div style="display:flex;flex-direction:column;gap:8px"><span style=${big + ';color:#f2874a'}>${String(v.d)}</span><span style=${cdLabel}>${v.d > 1 ? 'jours' : 'jour'}</span></div>
              <div style="display:flex;flex-direction:column;gap:8px"><span style=${big}>${v.cdH}</span><span style=${cdLabel}>heures</span></div>
              <div style="display:flex;flex-direction:column;gap:8px"><span style=${big}>${v.cdM}</span><span style=${cdLabel}>minutes</span></div>
              <div style="display:flex;flex-direction:column;gap:8px;padding-bottom:2px"><span style="color:#f3efe6">${v.secondsEl}</span><span style=${cdLabel}>secondes</span></div>
            </div>
          </div>`}
          ${v.phase === 'during' && html`<div style="display:flex;flex-direction:column;gap:8px">
            <span style=${big + ';text-transform:uppercase;color:#f2874a'}>On y est.</span>
            <span style="font-size:18px;font-weight:500;color:#c9d1d6">Jour ${v.dayN} sur ${v.nDays}. Le téléphone, c’est pour les photos.</span>
          </div>`}
          ${v.phase === 'after' && html`<div style="display:flex;flex-direction:column;gap:8px">
            <span style=${big + ';text-transform:uppercase;color:#f2874a'}>Il y a ${v.since} j.</span>
            <span style="font-size:18px;font-weight:500;color:#c9d1d6">depuis le retour. Les photos, c’est plus bas.</span>
          </div>`}

          <div style="pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;gap:12px">
            <button onClick=${() => this.go('programme')} style="min-height:56px;padding:0 32px;border-radius:999px;border:0;background:#f2874a;color:#1b0d04;font-weight:600;font-size:17px;display:inline-flex;align-items:center;gap:12px;cursor:pointer;transition:transform .2s cubic-bezier(.2,.7,.3,1)" style-hover="transform:translateY(-2px)" style-active="transform:scale(.98)">Voir le programme <span aria-hidden="true">↓</span></button>
            ${this.renderInstall()}
          </div>
        </div>
      </header>`;
    }

    renderNav(v) {
      const st = v.st;
      return html`<nav aria-label="Sections" style="position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:1000;width:min(600px,calc(100% - 16px));display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;padding:5px;border-radius:999px;background:rgba(8,19,28,.8);backdrop-filter:blur(16px) saturate(1.4);-webkit-backdrop-filter:blur(16px) saturate(1.4);border:1px solid rgba(243,239,230,.14);box-shadow:0 16px 40px rgba(0,0,0,.35)">
        ${App.SECTIONS.map(([id, num, label]) => {
          const on = st.active === id;
          return html`<button key=${id} onClick=${() => this.go(id)} aria-current=${on ? 'true' : undefined} style=${`min-height:52px;min-width:0;padding:0;border:0;border-radius:999px;background:${on ? '#f2874a' : 'transparent'};color:${on ? '#1b0d04' : '#c9d1d6'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;transition:background .3s cubic-bezier(.2,.7,.3,1),color .3s`}>
            <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:17px;line-height:1">${num}</span>
            <span style="font-weight:600;font-size:10.5px;line-height:1;white-space:nowrap">${label}</span>
          </button>`;
        })}
      </nav>`;
    }

    renderProgramme(v) {
      const st = v.st;
      const visibleDays = st.wide ? v.progDays : [v.progDays[v.dayIdx]];
      return html`<section id="programme" style=${S.section}>
        <div style=${S.wrap}>
          <div style=${S.head}>
            ${Eyebrow('01', 'Le programme')}
            <h2 style=${S.h2}>Le plan que personne ne suivra</h2>
            <p style=${S.lead}>Rien n’est calé, et c’est voulu. Chacun dit quand il arrive, propose une idée dans un créneau libre, et vote pour celles des autres.</p>
          </div>

          <div style="display:flex;flex-direction:column;gap:16px">
            <span style="font-weight:600;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink2)">La météo à Annecy</span>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:8px">
              ${v.weatherDays.map((w) => html`<div key=${w.key} style="padding:16px;border-radius:20px;background:var(--bg2);display:flex;flex-direction:column;gap:8px;min-width:0">
                <span style="font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--ink2)">${w.day}</span>
                <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:clamp(36px,8vw,56px);line-height:.9;color:var(--acc-text)">${w.max}</span>
                <span style="font-size:14px;line-height:1.35;color:var(--ink2)">${w.min} · ${w.desc}</span>
              </div>`)}
            </div>
            <p style="margin:0;font-size:14px;line-height:1.5;color:var(--ink2)">${v.W ? 'Prévisions Open-Meteo, mises à jour à chaque visite.' : 'Normales de décembre en attendant les vraies prévisions, qui arrivent à J-15. Bonnet, écharpe et seconde couche obligatoires.'}</p>
          </div>

          ${v.pending.length > 0 && html`<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;padding:20px 24px;border-radius:24px;border:1.5px dashed var(--line2)">
            <p style="margin:0;max-width:56ch;font-size:16px;line-height:1.5"><strong style="font-weight:600">Pas encore dit quand ils arrivent${NB}:</strong> <span style="color:var(--ink2)">${v.pending.length <= 1 ? v.pending.join('') : v.pending.slice(0, -1).join(', ') + ' et ' + v.pending[v.pending.length - 1]}.</span></p>
            <button onClick=${() => this.openMe()} style=${S.btnSm + ';white-space:nowrap'}>Je remplis ma fiche</button>
          </div>`}

          ${!st.wide && html`<div role="tablist" aria-label="Jour" style="position:sticky;top:12px;z-index:30;display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:4px;padding:4px;border-radius:999px;background:var(--bg2);box-shadow:0 8px 24px rgba(0,0,0,.18)">
            ${v.days.map((x, i) => { const on = v.dayIdx === i; return html`<button key=${x.key} role="tab" aria-selected=${on} onClick=${() => this.setState({ day: i })} style=${`min-height:48px;min-width:0;padding:0 4px;border:0;border-radius:999px;background:${on ? 'var(--acc)' : 'transparent'};color:${on ? 'var(--on-acc)' : 'var(--ink)'};font-weight:600;font-size:15px;cursor:pointer;white-space:nowrap;transition:background .25s cubic-bezier(.2,.7,.3,1)`}>${v.tabLabel(x.date)}</button>`; })}
          </div>`}

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:48px 24px">
            ${visibleDays.map((day) => html`<div key=${day.key} style="display:flex;flex-direction:column;gap:16px;min-width:0">
              ${day.showTitle && html`<h3 style=${S.h3 + ';margin:0 0 8px'}>${day.title}</h3>`}
              ${day.hasMoves && html`<div style="padding:16px 20px;border-radius:20px;background:var(--bg3);display:flex;flex-direction:column;gap:6px;font-size:15px;line-height:1.45">
                ${day.hasArrivals && html`<span><strong style="font-weight:600;color:var(--acc-text)">Arrivées</strong> · ${day.arrivals}</span>`}
                ${day.hasLeaves && html`<span><strong style="font-weight:600">Départs</strong> · ${day.leaves}</span>`}
              </div>`}
              ${day.blocks.map((b) => html`<div key=${b.id} style="display:grid;grid-template-columns:56px minmax(0,1fr);gap:12px;align-items:start">
                <div style="padding-top:18px;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:24px;line-height:1;font-variant-numeric:tabular-nums">${b.time}</div>
                <div style=${`padding:16px 20px;border-radius:20px;background:${b.cardBg};border:1.5px ${b.cardBd};display:flex;flex-direction:column;gap:12px;min-width:0`}>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap">
                    <span style="font-weight:600;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:var(--acc-text)">${b.label}</span>
                    ${b.hasProposal && html`<span style="font-size:14px;color:var(--ink2)">idée de ${b.proposalBy}</span>`}
                  </div>
                  ${b.hasProposal && html`<div style="font-weight:600;font-size:18px;line-height:1.3;text-wrap:pretty">${b.proposalTitle}</div>`}
                  ${b.noProposal && html`<div style="font-size:15px;line-height:1.45;color:var(--ink2);text-wrap:pretty">${b.hint}</div>`}
                  ${b.editing && html`<div style="display:flex;flex-direction:column;gap:8px">
                    <input id=${'slot-' + b.id} value=${b.draft} onChange=${b.onDraft} placeholder="Ton idée, en une ligne" aria-label="Ton idée" style=${S.input} />
                    <div style="display:flex;flex-wrap:wrap;gap:6px">
                      ${b.quick.map((qk) => html`<button key=${qk.id} onClick=${qk.pick} style="min-height:36px;padding:0 12px;border-radius:999px;border:1px solid var(--line2);background:transparent;color:var(--ink2);font-size:13px;font-weight:500;cursor:pointer" style-hover="color:var(--ink);border-color:var(--ink)">${qk.text}</button>`)}
                    </div>
                    <div style="display:flex;flex-wrap:wrap;gap:8px">
                      <button onClick=${b.submit} style=${S.btnSm}>Proposer</button>
                      <button onClick=${b.cancel} style="min-height:48px;padding:0 16px;border-radius:999px;border:0;background:transparent;color:var(--ink2);font-weight:600;font-size:15px;cursor:pointer">Annuler</button>
                    </div>
                  </div>`}
                  ${b.notEditing && html`<button onClick=${b.startEdit} style="align-self:flex-start;min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid var(--line2);background:transparent;color:var(--ink);font-weight:600;font-size:15px;cursor:pointer" style-hover="border-color:var(--ink)">${b.cta}</button>`}
                </div>
              </div>`)}
            </div>`)}
          </div>

          <div style="display:flex;flex-direction:column;gap:16px;max-width:760px">
            <h3 style="margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:clamp(40px,7vw,64px);line-height:.9;text-transform:uppercase">Les idées en lice</h3>
            <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Tape sur «${NB}Chaud${NB}» si ça te tente. Les plus populaires remontent, Romain tranche.</p>
            <div style="display:flex;flex-direction:column">
              ${v.ideasSorted.map((i) => { const voted = !!v.me && i.votes.includes(v.me), c = v.chip(voted); return html`<div key=${i.id} style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)">
                <div style="min-width:0"><div style="font-weight:600;font-size:17px;line-height:1.35;text-wrap:pretty">${i.text}</div><div style="font-size:14px;line-height:1.4;color:var(--ink2)">${i.by ? `Proposé par ${i.by}` : 'Envisagé par la bande'}</div></div>
                <button onClick=${() => this.toggleVote(i.id)} aria-pressed=${voted} style=${S.chipBtn(c) + ';white-space:nowrap'}>Chaud · ${i.votes.length}</button>
              </div>`; })}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <input id="idea-draft" value=${st.ideaDraft} onChange=${(e) => this.setState({ ideaDraft: e.target.value })} onKeyDown=${(e) => { if (e.key === 'Enter') this.addIdea(); }} placeholder="Une autre idée ?" aria-label="Nouvelle idée" style="flex:1 1 220px;min-width:0;min-height:48px;padding:12px 16px;border-radius:14px;border:1px solid var(--line2);background:var(--bg);color:var(--ink);font-size:16px" />
              <button onClick=${() => this.addIdea()} style=${S.btnSm}>Ajouter l’idée</button>
            </div>
          </div>
        </div>
      </section>`;
    }

    renderBande(v) {
      const st = v.st;
      return html`<section id="bande" style=${S.section}>
        <div style=${S.wrap}>
          <div style=${S.head}>
            ${Eyebrow('02', 'Qui vient')}
            <h2 style=${S.h2}>La bande, presque au complet</h2>
            <p style=${S.lead}>Chacun remplit sa fiche${NB}: quand il arrive, quand il repart, ce qu’il ramène. Pas de compte, pas de mot de passe, on se fait confiance.</p>
          </div>

          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px 40px">
            <div style="display:flex;align-items:baseline;gap:8px">
              <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(88px,18vw,160px);line-height:.8;color:var(--acc-text)">${v.nC}</span>
              <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:40px;line-height:.9">/ ${st.people.length}</span>
            </div>
            <p style="margin:0;max-width:44ch;font-size:17px;line-height:1.5;color:var(--ink2)">${'confirmés.' + (v.parts.length ? ' ' + v.parts.join(', ') + '.' : ' Tout le monde vient, c’est historique.')}</p>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:16px">
            ${v.peopleRows.map((p) => html`<article key=${p.id} style="padding:24px;border-radius:24px;background:var(--bg2);display:flex;flex-direction:column;gap:16px;min-width:0">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
                <div style="display:flex;flex-direction:column;gap:6px;min-width:0">
                  <h3 style="margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:44px;line-height:.9;text-transform:uppercase;overflow-wrap:anywhere">${p.name}</h3>
                  ${p.hasBadge && html`<span style="font-size:13px;font-weight:600;color:var(--acc-text)">${p.badge}</span>`}
                </div>
                <button onClick=${p.cycle} title="Changer le statut" style=${`flex:none;min-height:44px;padding:0 16px;border-radius:999px;border:${p.pillBd};background:${p.pillBg};color:${p.pillFg};font-weight:600;font-size:14px;cursor:pointer;white-space:nowrap;transition:background .25s,color .25s`}>${p.statusLabel}</button>
              </div>
              ${p.coming && html`<div style="display:flex;flex-direction:column;gap:6px;font-size:15px;line-height:1.4">
                <span><span style="color:var(--ink2)">Part de</span> ${p.fromText}</span>
                <span><span style="color:var(--ink2)">Arrive</span> ${p.arriveText}</span>
                <span><span style="color:var(--ink2)">Repart</span> ${p.leaveText}</span>
              </div>`}
              ${p.hasTags && html`<div style="display:flex;flex-wrap:wrap;gap:8px">
                ${p.tags.map((t) => html`<span key=${t} style="padding:6px 12px;border-radius:999px;background:var(--bg3);font-size:13px;font-weight:600">${t}</span>`)}
              </div>`}
              ${p.hasNote && html`<p style="margin:0;font-size:16px;line-height:1.45;color:var(--ink2);text-wrap:pretty">${p.note}</p>`}
              <button onClick=${p.edit} style="align-self:flex-start;margin-top:auto;min-height:44px;padding:0;border:0;background:none;color:var(--ink);font-weight:600;font-size:15px;text-decoration:underline;text-underline-offset:4px;cursor:pointer" style-hover="color:var(--acc-text)">${p.editLabel}</button>
            </article>`)}
            <div style="padding:24px;border-radius:24px;border:1.5px dashed var(--line2);display:flex;flex-direction:column;justify-content:center;gap:16px;min-width:0">
              <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:32px;line-height:.95;text-transform:uppercase">Un +1 de dernière minute${NB}?</span>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <input id="new-person" value=${st.newPerson} onChange=${(e) => this.setState({ newPerson: e.target.value })} onKeyDown=${(e) => { if (e.key === 'Enter') this.addPerson(); }} placeholder="Prénom" aria-label="Prénom" style="flex:1 1 140px;min-width:0;min-height:48px;padding:12px 16px;border-radius:14px;border:1px solid var(--line2);background:var(--bg);color:var(--ink);font-size:16px" />
                <button onClick=${() => this.addPerson()} style=${S.btnSm}>Ajouter</button>
              </div>
            </div>
          </div>
        </div>
      </section>`;
    }

    renderTricount(v) {
      const st = v.st, people = st.people;
      const tile = 'padding:24px;border-radius:24px;background:var(--bg2);display:flex;flex-direction:column;gap:12px';
      const tileLabel = 'font-size:13px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--ink2)';
      const tileNum = "font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(48px,9vw,72px);line-height:.85;font-variant-numeric:tabular-nums";
      const hasExpenses = st.expenses.length > 0;
      return html`<section id="tricount" style=${S.section}>
        <div style=${S.wrap}>
          <div style=${S.head}>
            ${Eyebrow('03', 'Le tricount')}
            <h2 style=${S.h2}>Les bons comptes font les bons potes</h2>
            <p style=${S.lead}>Ajoute chaque dépense, le site fait les maths et trouve le minimum de virements. Plus aucune excuse.</p>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:8px">
            <div style=${tile}><span style=${tileLabel}>Total dépensé</span><span style=${tileNum + ';color:var(--acc-text)'}>${v.eur(v.total)}</span></div>
            <div style=${tile}><span style=${tileLabel}>Part moyenne</span><span style=${tileNum}>${v.eur(v.activeNames.length ? v.total / v.activeNames.length : 0)}</span></div>
            <div style=${tile}><span style=${tileLabel}>Virements pour solder</span><span style=${tileNum}>${String(v.tr.length)}</span></div>
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:48px 32px;align-items:start">
            <div style="display:flex;flex-direction:column;gap:40px;min-width:0">
              <div style="display:flex;flex-direction:column;gap:12px">
                <h3 style=${S.h3 + ';margin:0 0 4px'}>Qui doit quoi à qui</h3>
                ${v.transferRows.map((t) => html`<div key=${t.key} style=${`display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center;padding:16px 20px;border-radius:20px;background:${t.bg};border:1.5px solid ${t.bd}`}>
                  <div style="font-size:17px;line-height:1.35;min-width:0"><strong style="font-weight:600">${t.from}</strong> <span style="color:var(--ink2)">rembourse</span> <strong style="font-weight:600">${t.to}</strong></div>
                  <div style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:32px;line-height:1;color:var(--acc-text);white-space:nowrap;font-variant-numeric:tabular-nums">${t.amountFmt}</div>
                </div>`)}
                ${v.tr.length === 0 && html`<p style="margin:0;max-width:40ch;font-size:17px;line-height:1.5;color:var(--ink2)">${hasExpenses ? 'Tout le monde est quitte. Profitez-en, ça ne durera pas.' : 'Aucune dépense pour l’instant. Le premier qui paie une tournée de vin chaud, c’est ici.'}</p>`}
              </div>
              ${hasExpenses && html`<div style="display:flex;flex-direction:column">
                <h3 style=${S.h3 + ';margin:0 0 12px'}>Le détail par tête</h3>
                ${v.balanceRows.map((r) => html`<div key=${r.key} style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)">
                  <div style="min-width:0"><div style="font-weight:600;font-size:16px">${r.name}</div><div style="font-size:14px;line-height:1.4;color:var(--ink2)">${r.meta}</div></div>
                  <div style="text-align:right"><div style=${`font-weight:700;font-size:17px;color:${r.color};white-space:nowrap;font-variant-numeric:tabular-nums`}>${r.netFmt}</div><div style="font-size:13px;color:var(--ink2)">${r.netLabel}</div></div>
                </div>`)}
              </div>`}
            </div>

            <div style="display:flex;flex-direction:column;gap:32px;min-width:0">
              <div style="padding:24px;border-radius:24px;background:var(--bg2);display:flex;flex-direction:column;gap:20px">
                <h3 style=${S.h3}>Ajouter une dépense</h3>
                <label style=${S.label}>Pour quoi
                  <input id="e-label" value=${st.eLabel} onChange=${(e) => this.setState({ eLabel: e.target.value, eError: '' })} placeholder="Ex. : la tournée de vin chaud" style=${S.input} />
                </label>
                <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px">
                  <label style=${S.label + ';min-width:0'}>Combien (€)
                    <input id="e-amount" value=${st.eAmount} onChange=${(e) => this.setState({ eAmount: e.target.value, eError: '' })} inputMode="decimal" placeholder="0,00" style=${S.input} />
                  </label>
                  <label style=${S.label + ';min-width:0'}>Payé par
                    <select id="e-payer" value=${v.payer} onChange=${(e) => this.setState({ ePayer: e.target.value })} style=${S.input}>${v.options}</select>
                  </label>
                </div>
                <div style="display:flex;flex-direction:column;gap:12px">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
                    <span style="font-size:14px;font-weight:600;color:var(--ink2)">Pour qui · ${v.forList.length > 1 ? `${v.forList.length} personnes` : `${v.forList.length} personne`}</span>
                    <button onClick=${() => this.setState({ eFor: v.allOn ? [] : people.map((p) => p.name), eError: '' })} style=${S.link}>${v.allOn ? 'Personne' : 'Tout le monde'}</button>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:8px">
                    ${people.map((p) => { const on = v.forList.includes(p.name), c = v.chip(on); return html`<button key=${p.id} onClick=${() => this.setState({ eFor: on ? v.forList.filter((n) => n !== p.name) : [...v.forList, p.name], eError: '' })} aria-pressed=${on} style=${S.chipBtn(c)}>${p.name}</button>`; })}
                  </div>
                </div>
                ${st.eError && html`<p role="alert" style="margin:0;font-size:15px;line-height:1.45;color:var(--acc-text);font-weight:600">${st.eError}</p>`}
                <button onClick=${() => this.addExpense(v.payer, v.forList)} style=${S.btn} style-active="transform:scale(.98)">Ajouter la dépense</button>
              </div>

              ${hasExpenses && html`<div style="display:flex;flex-direction:column">
                <h3 style=${S.h3 + ';margin:0 0 4px'}>Les dépenses</h3>
                ${v.expenseRows.map((e) => html`<div key=${e.id} style="display:grid;grid-template-columns:minmax(0,1fr) auto 44px;gap:8px 12px;align-items:center;padding:12px 0;border-bottom:1px solid var(--line)">
                  <div style="min-width:0"><div style="font-weight:600;font-size:16px;line-height:1.35">${e.label}</div><div style="font-size:14px;line-height:1.4;color:var(--ink2)">${e.meta}</div></div>
                  <div style="font-weight:700;font-size:16px;white-space:nowrap;font-variant-numeric:tabular-nums">${e.amountFmt}</div>
                  <button onClick=${e.remove} aria-label=${e.removeLabel} style="width:44px;height:44px;border-radius:50%;border:0;background:transparent;color:var(--ink2);font-size:22px;line-height:1;cursor:pointer" style-hover="background:var(--bg2);color:var(--ink)">×</button>
                </div>`)}
              </div>`}
            </div>
          </div>
        </div>
      </section>`;
    }

    renderPhotos(v) {
      const st = v.st;
      const ph = v.photos;
      const placeholder = (txt) => html`<div key=${txt} style="aspect-ratio:4/5;max-width:100%;border-radius:16px;border:1px solid var(--line);background:repeating-linear-gradient(135deg,var(--bg2) 0 10px,transparent 10px 20px);display:flex;align-items:flex-end;padding:16px"><span style="font-family:ui-monospace,Menlo,monospace;font-size:12px;line-height:1.4;color:var(--ink2)">${txt}</span></div>`;
      return html`<section id="photos" style=${S.section}>
        <div style=${S.wrap}>
          <div style=${S.head}>
            ${Eyebrow('04', 'La photothèque')}
            <h2 style=${S.h2}>Pièces à conviction</h2>
            <p style=${S.lead}>Ce qui se passe à Annecy reste sur ce site. Chaque photo est signée par celui qui l’a postée.</p>
          </div>

          <div onDragOver=${(e) => { e.preventDefault(); if (!st.dragging) this.setState({ dragging: true }); }} onDragLeave=${() => this.setState({ dragging: false })} onDrop=${(e) => { e.preventDefault(); this.setState({ dragging: false }); this.addFiles(e.dataTransfer && e.dataTransfer.files); }} style=${`padding:clamp(40px,6vw,64px) 24px;border-radius:28px;border:2px dashed ${st.dragging ? 'var(--acc)' : 'var(--line2)'};background:${st.dragging ? 'var(--bg3)' : 'var(--bg2)'};display:flex;flex-direction:column;align-items:center;text-align:center;gap:16px;transition:background .2s,border-color .2s`}>
            <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(40px,8vw,72px);line-height:.88;text-transform:uppercase;text-wrap:balance">Balance tes photos</span>
            <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Glisse-les ici, ou${NB}:</p>
            <button onClick=${() => this.fileRef.current && this.fileRef.current.click()} style="min-height:52px;padding:0 28px;border-radius:999px;border:0;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:16px;cursor:pointer" style-active="transform:scale(.98)">Choisir des photos</button>
            <p style="margin:0;font-size:14px;line-height:1.5;color:var(--ink2)">${v.me ? `Tes photos seront signées ${v.me}. Elles sont réduites à 1${NB}280 px pour rester légères.` : 'On te demandera ton prénom avant l’envoi.'}</p>
            <input id="photo-files" ref=${this.fileRef} type="file" accept="image/*" multiple onChange=${(e) => { const fl = e.target.files; this.addFiles(fl); e.target.value = ''; }} style="display:none" />
          </div>

          ${ph.length > 0 && html`<div style="columns:3 220px;column-gap:8px">
            ${ph.map((p, i) => html`<button key=${p.id} onClick=${() => this.setState({ lightbox: i })} aria-label=${`Photo postée par ${p.by}`} style="display:block;width:100%;margin:0 0 8px;padding:0;border:0;border-radius:16px;overflow:hidden;position:relative;break-inside:avoid;cursor:zoom-in;background:var(--bg2)">
              <img src=${p.src} alt=${`Photo postée par ${p.by}`} loading="lazy" style="display:block;width:100%;height:auto" />
              <span style="position:absolute;left:8px;bottom:8px;padding:6px 12px;border-radius:999px;background:rgba(8,19,28,.8);color:#f3efe6;font-size:13px;font-weight:600">${p.by}</span>
            </button>`)}
          </div>`}
          ${ph.length === 0 && html`<div style="display:flex;flex-direction:column;gap:24px">
            <p style="margin:0;max-width:28ch;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:clamp(32px,5vw,48px);line-height:1;text-transform:uppercase;text-wrap:balance">Aucune photo pour l’instant. C’est que personne n’a encore fait de bêtise.</p>
            <div aria-hidden="true" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:8px">
              ${placeholder('la photo de groupe ratée')}${placeholder('le marché de Noël, flou')}${placeholder('Fafa face à la fondue')}
            </div>
          </div>`}
        </div>
      </section>`;
    }

    renderPunchlines(v) {
      const st = v.st;
      const postit = 'padding:24px;border-radius:6px 6px 24px 6px';
      return html`<section id="punchlines" style=${S.section}>
        <div style=${S.wrap}>
          <div style=${S.head}>
            ${Eyebrow('05', 'Le mur de punchlines')}
            <h2 style=${S.h2}>Ils l’ont vraiment dit</h2>
            <p style=${S.lead}>Les phrases cultes, avec l’auteur et le moment du crime. Les plus votées remontent en haut du mur.</p>
          </div>

          ${!st.qOpen && html`<button onClick=${() => this.requireMe(() => this.setState({ qOpen: true }))} style="align-self:flex-start;min-height:52px;padding:0 28px;border-radius:999px;border:0;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:16px;cursor:pointer" style-active="transform:scale(.98)">Ajouter une punchline</button>`}
          ${st.qOpen && html`<div style="max-width:640px;padding:24px;border-radius:24px;background:var(--bg2);display:flex;flex-direction:column;gap:16px">
            <label style=${S.label}>La phrase
              <textarea id="q-text" value=${st.qText} onChange=${(e) => this.setState({ qText: e.target.value })} rows="3" placeholder="« On rentre à minuit, max. »" style="width:100%;padding:12px 16px;border-radius:14px;border:1px solid var(--line2);background:var(--bg);color:var(--ink);font-size:18px;line-height:1.4;font-weight:400;resize:vertical"></textarea>
            </label>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px">
              <label style=${S.label + ';min-width:0'}>Qui l’a dit
                <select id="q-author" value=${v.qAuthor} onChange=${(e) => this.setState({ qAuthor: e.target.value })} style=${S.input}>${v.options}</select>
              </label>
              <label style=${S.label + ';min-width:0'}>Quand
                <input id="q-moment" value=${st.qMoment} onChange=${(e) => this.setState({ qMoment: e.target.value })} placeholder="Samedi, 2 h du mat’" style=${S.input} />
              </label>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button onClick=${() => this.addQuote(v.qAuthor)} style=${S.btn}>Afficher au mur</button>
              <button onClick=${() => this.setState({ qOpen: false })} style=${S.ghost}>Annuler</button>
            </div>
          </div>`}

          ${v.quoteItems.length === 0 && html`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:24px;padding:8px 4px">
            <div style=${postit + ';border:1.5px dashed var(--line2);min-height:240px;display:flex;flex-direction:column;justify-content:space-between;gap:16px;transform:rotate(-1deg)'}>
              <p style="margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:36px;line-height:.95;text-transform:uppercase;text-wrap:balance">Le mur est vide.</p>
              <p style="margin:0;font-size:16px;line-height:1.45;color:var(--ink2)">Soit vous êtes sages, soit le week-end n’a pas commencé. On parie sur la deuxième option.</p>
            </div>
          </div>`}
          ${v.quoteItems.length > 0 && html`<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:24px;padding:8px 4px">
            ${v.quoteItems.map((q) => html`<figure key=${q.id} style=${`margin:0;${postit};background:${q.bg};color:#0f2130;transform:rotate(${q.rot}deg);box-shadow:0 12px 32px rgba(0,0,0,.22);display:flex;flex-direction:column;gap:16px;min-height:240px;min-width:0;transition:transform .35s cubic-bezier(.2,.7,.3,1)`} style-hover="transform:rotate(0deg) translateY(-4px)">
              ${q.top && html`<span style="align-self:flex-start;padding:4px 10px;border-radius:999px;background:#0f2130;color:#f3efe6;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">N°1 du mur</span>`}
              <blockquote style="margin:0;font-size:22px;font-weight:500;line-height:1.3;text-wrap:pretty">«${NB}${q.text}${NB}»</blockquote>
              <figcaption style="margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:12px">
                <div style="font-size:14px;line-height:1.4;min-width:0"><strong style="display:block;font-size:16px;font-weight:700">${q.author}</strong><span style=${'color:' + q.sub}>${q.moment}</span></div>
                <button onClick=${q.like} aria-pressed=${q.liked} style=${`flex:none;min-height:44px;padding:0 14px;border-radius:999px;border:1.5px solid #0f2130;background:${q.likeBg};color:${q.likeFg};font-weight:700;font-size:14px;cursor:pointer;white-space:nowrap`}>Culte · ${q.likes}</button>
              </figcaption>
            </figure>`)}
          </div>`}
        </div>
      </section>`;
    }

    renderCarte(v) {
      const st = v.st, C = App, sel = v.sel, sd = st.sDraft;
      return html`<section id="carte" style=${S.section}>
        <div style="max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:40px">
          <div style=${S.head}>
            ${Eyebrow('06', 'La carte')}
            <h2 style=${S.h2}>Les bons spots de décembre</h2>
            <p style=${S.lead}>Quelques classiques pour démarrer, et surtout les vôtres${NB}: chacun peut ajouter ses adresses. Les temps sont estimés depuis l’Airbnb.</p>
          </div>

          <div role="group" aria-label="Filtrer par catégorie" style="display:flex;flex-wrap:wrap;gap:8px">
            ${v.catChips.map((c) => html`<button key=${c.key} onClick=${c.select} aria-pressed=${c.on} style=${S.chipBtn(c) + ';display:inline-flex;align-items:center;gap:8px'}>${c.label}<span style="font-weight:500;opacity:.8">${c.count}</span></button>`)}
          </div>

          <div style=${`display:grid;grid-template-columns:${st.wide ? 'minmax(0,1.6fr) minmax(0,1fr)' : 'minmax(0,1fr)'};gap:16px;align-items:start`}>
            <div style="position:relative;isolation:isolate;z-index:0;border-radius:28px;overflow:hidden;background:var(--bg2);border:1px solid var(--line)">
              <div ref=${this.mapRef} role="application" aria-label="Carte des spots autour du lac d’Annecy" style="height:clamp(380px,62vh,620px);width:100%;background:var(--bg2)"></div>
              ${st.placing && html`<div style="position:absolute;left:12px;right:72px;top:12px;z-index:1001;padding:12px 16px;border-radius:16px;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:15px;line-height:1.35;display:flex;align-items:center;justify-content:space-between;gap:12px;box-shadow:0 8px 24px rgba(0,0,0,.3)">
                <span>Tape sur la carte pour placer «${NB}${sd.name}${NB}»</span>
                <button onClick=${() => this.setState({ placing: false, sBusy: false })} style="flex:none;min-height:40px;padding:0 14px;border-radius:999px;border:1.5px solid var(--on-acc);background:transparent;color:var(--on-acc);font-weight:600;font-size:14px;cursor:pointer">Annuler</button>
              </div>`}
            </div>
            <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
              <div style="padding:24px;border-radius:24px;background:var(--bg2);display:flex;flex-direction:column;gap:12px">
                <span style="font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--acc-text)">${sel.id === 'home' ? 'Le QG' : C.CATS[sel.cat]}</span>
                <h3 style="margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:44px;line-height:.9;text-transform:uppercase;text-wrap:balance">${sel.name}</h3>
                <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2);text-wrap:pretty">${sel.desc}</p>
                <div style="display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px"><span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:32px;line-height:1;color:var(--acc-text)">${this.travel(sel)}</span><span style="font-size:14px;color:var(--ink2)">${sel.id === 'home' ? 'tous les trajets partent d’ici' : 'depuis l’Airbnb'}</span></div>
                ${!!sel.by && html`<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:8px;border-top:1px solid var(--line)">
                  <span style="font-size:14px;color:var(--ink2)">Ajouté par ${sel.by}</span>
                  <button onClick=${() => this.removeSpot(sel.id)} style="min-height:44px;padding:0;border:0;background:none;color:var(--ink2);font-size:14px;text-decoration:underline;text-underline-offset:4px;cursor:pointer">Retirer</button>
                </div>`}
              </div>

              ${!st.sOpen && html`<button onClick=${() => this.setState({ sOpen: true })} style=${S.btn} style-active="transform:scale(.98)">Ajouter une adresse</button>`}
              ${st.sOpen && html`<div style="padding:24px;border-radius:24px;border:1.5px solid var(--line2);display:flex;flex-direction:column;gap:16px">
                <h3 style="margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:32px;line-height:.9;text-transform:uppercase">Ton adresse</h3>
                <label style=${S.label}>Nom du lieu
                  <input id="s-name" value=${sd.name} onChange=${(e) => this.setState({ sDraft: { ...sd, name: e.target.value } })} placeholder="Ex. : le bar à vin de la rue Royale" style=${S.input} />
                </label>
                <div style="display:flex;flex-direction:column;gap:8px">
                  <span style="font-size:14px;font-weight:600;color:var(--ink2)">Catégorie</span>
                  <div style="display:flex;flex-wrap:wrap;gap:8px">
                    ${Object.keys(C.CATS).map((k) => { const on = sd.cat === k, c = v.chip(on); return html`<button key=${k} onClick=${() => this.setState({ sDraft: { ...sd, cat: k } })} aria-pressed=${on} style=${S.chipBtn(c, 14)}>${C.CATS[k]}</button>`; })}
                  </div>
                </div>
                <label style=${S.label}>Un mot dessus
                  <input id="s-desc" value=${sd.desc} onChange=${(e) => this.setState({ sDraft: { ...sd, desc: e.target.value } })} placeholder="Pourquoi on doit absolument y aller" style=${S.input} />
                </label>
                <label style=${S.label}>Adresse (facultatif)
                  <input id="s-addr" value=${sd.addr} onChange=${(e) => this.setState({ sDraft: { ...sd, addr: e.target.value } })} placeholder="Ex. : 5 rue Royale, Annecy" style=${S.input} />
                </label>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button onClick=${() => { if (!st.sBusy && !st.placing) this.submitSpot(); }} style=${S.btn}>${st.sBusy ? 'Recherche…' : st.placing ? 'En attente du point…' : 'Ajouter à la carte'}</button>
                  <button onClick=${() => this.setState({ sOpen: false, placing: false, sBusy: false, sDraft: C.EMPTY_SPOT })} style=${S.ghost}>Annuler</button>
                </div>
              </div>`}

              <div style="display:flex;flex-direction:column;gap:4px">
                ${v.spotRows.map((s) => html`<button key=${s.id} onClick=${s.select} aria-pressed=${s.on} style=${`display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;min-height:56px;padding:10px 16px;border:0;border-radius:16px;background:${s.bg};color:var(--ink);text-align:left;cursor:pointer`} style-hover="background:var(--bg2)">
                  <span style="min-width:0"><span style="display:block;font-weight:600;font-size:16px;line-height:1.3">${s.name}</span><span style="display:block;font-size:13px;line-height:1.3;color:var(--ink2)">${s.cat}</span></span>
                  <span style="font-size:14px;color:var(--ink2);text-align:right">${s.time}</span>
                </button>`)}
              </div>
            </div>
          </div>
        </div>
      </section>`;
    }

    renderPlaylist(v) {
      const st = v.st, me = v.me;
      const showForm = !st.playlistUrl || st.plEditing;
      const hasEmbed = !!(st.playlistUrl && v.em) && !st.plEditing;
      const noEmbed = !!st.playlistUrl && !v.em && !st.plEditing;
      const openLabel = v.pf ? 'Ouvrir dans ' + v.pf : 'Ouvrir la playlist';
      const openLink = html`<a href=${st.playlistUrl || '#'} target="_blank" rel="noopener" style="display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:999px;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:15px;text-decoration:none">${openLabel} ↗</a>`;
      const editBtn = html`<button onClick=${() => this.setState({ plEditing: true, plDraft: st.playlistUrl })} style=${S.link}>Changer le lien</button>`;
      const tracks = [...st.tracks].sort((x, y) => y.votes.length - x.votes.length || (x.at || 0) - (y.at || 0));
      return html`<section id="playlist" style=${S.section}>
        <div style=${S.wrap}>
          <div style=${S.head}>
            ${Eyebrow('07', 'La playlist')}
            <h2 style=${S.h2}>Le son du QG</h2>
            <p style=${S.lead}>Une playlist commune pour la route, l’apéro et la soirée. Colle le lien, propose tes sons, vote pour les bangers.</p>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:48px 32px;align-items:start">
            <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
              ${hasEmbed && html`<div style="display:flex;flex-direction:column;gap:12px">
                <iframe key=${v.em.src} src=${v.em.src} title=${'Playlist ' + v.em.name} width="100%" height=${v.em.h} loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" style="border:0;border-radius:20px;display:block;background:var(--bg2)"></iframe>
                <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px">${openLink}${editBtn}</div>
              </div>`}
              ${noEmbed && html`<div style="padding:32px 24px;border-radius:24px;background:var(--bg2);display:flex;flex-direction:column;gap:16px">
                <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:40px;line-height:.9;text-transform:uppercase">La playlist est prête</span>
                <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Pas d’aperçu pour ce lien, mais il marche très bien en vrai.</p>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px">${openLink}${editBtn}</div>
              </div>`}
              ${showForm && html`<div style="padding:24px;border-radius:24px;border:1.5px dashed var(--line2);display:flex;flex-direction:column;gap:16px">
                <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:40px;line-height:.9;text-transform:uppercase">Colle le lien de la playlist</span>
                <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Spotify, Deezer, Apple Music ou YouTube. Crée-la en mode collaboratif pour que tout le monde puisse ajouter ses sons directement.</p>
                <input id="pl-draft" value=${st.plDraft} onChange=${(e) => this.setState({ plDraft: e.target.value })} inputMode="url" placeholder="https://open.spotify.com/playlist/…" aria-label="Lien de la playlist" style=${S.input} />
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  <button onClick=${() => this.savePlaylist()} style=${S.btn}>Enregistrer</button>
                  ${!!st.playlistUrl && st.plEditing && html`<button onClick=${() => this.setState({ plEditing: false, plDraft: '' })} style=${S.ghost}>Annuler</button>`}
                </div>
              </div>`}
            </div>
            <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
              <h3 style=${S.h3}>Les propositions</h3>
              <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Pas encore sur la playlist${NB}? Propose ici. Les plus votés y entrent, les autres restent entre nous.</p>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px">
                <input id="t-title" value=${st.tTitle} onChange=${(e) => this.setState({ tTitle: e.target.value })} onKeyDown=${(e) => { if (e.key === 'Enter') this.addTrack(); }} placeholder="Titre" aria-label="Titre du morceau" style=${S.input} />
                <input id="t-artist" value=${st.tArtist} onChange=${(e) => this.setState({ tArtist: e.target.value })} onKeyDown=${(e) => { if (e.key === 'Enter') this.addTrack(); }} placeholder="Artiste" aria-label="Artiste" style=${S.input} />
              </div>
              <button onClick=${() => this.addTrack()} style=${S.btn + ';align-self:flex-start'} style-active="transform:scale(.98)">Proposer ce son</button>
              ${tracks.length > 0 && html`<div style="display:flex;flex-direction:column">
                ${tracks.map((t, i) => { const voted = !!me && t.votes.includes(me), c = v.chip(voted); return html`<div key=${t.id} style="display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:12px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)">
                  <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:28px;line-height:1;color:var(--acc-text);font-variant-numeric:tabular-nums">${v.pad(i + 1)}</span>
                  <div style="min-width:0"><div style="font-weight:600;font-size:17px;line-height:1.3;overflow-wrap:anywhere">${t.title}</div><div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;font-size:14px;line-height:1.4;color:var(--ink2)"><span>${(t.artist ? t.artist + ' · ' : '') + 'proposé par ' + t.by}</span>${t.by === me && html`<button onClick=${() => this.removeTrack(t.id)} style="min-height:32px;padding:0;border:0;background:none;color:var(--ink2);font-size:13px;text-decoration:underline;text-underline-offset:3px;cursor:pointer">Retirer</button>`}</div></div>
                  <button onClick=${() => this.toggleTrackVote(t.id)} aria-pressed=${voted} style=${S.chipBtn(c, 14) + ';white-space:nowrap'}>Banger · ${t.votes.length}</button>
                </div>`; })}
              </div>`}
              ${tracks.length === 0 && html`<p style="margin:0;padding:24px;border-radius:20px;border:1.5px dashed var(--line2);font-size:16px;line-height:1.5;color:var(--ink2)">Aucun son proposé pour l’instant. Le premier qui met du Jul assume.</p>`}
            </div>
          </div>
        </div>
      </section>`;
    }

    renderFooter(v) {
      const st = v.st;
      const credits = [['La locale de l’étape', 'Elodie'], ['Orga en chef, depuis Nancy', 'Romain'], ['Délégation niçoise', 'Margaud'], ['Délégation niçoise, bis', 'Bastien'], ['Délégation niçoise, ter', 'Karla'], ['Aka Fafa, de Versailles', 'Fabrice'], ['Venu de Rennes, sous la pluie', 'Clement'], ['Envoyée spéciale de Saint-Étienne', 'Alice'], ['Peut-être, depuis Chaumont', 'Axel'], ['Absent excusé', 'Manu']];
      const syncText = this.store.remote
        ? (st.synced ? 'Données partagées en direct avec toute la bande.' : 'Connexion à la base en cours…')
        : 'Mode local : rien n’est partagé tant que Supabase n’est pas branché.';
      return html`<footer id="fin" style="margin-top:clamp(96px,14vw,160px);padding:clamp(80px,12vw,144px) clamp(16px,5vw,64px) 144px;border-radius:32px 32px 0 0;background:#08131c;color:#f3efe6">
        <div style="max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:64px">
          <h2 style="margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(56px,13vw,180px);line-height:.84;text-transform:uppercase;text-wrap:balance">À l’année prochaine.<br /><span style="color:#b7c1c7">Si on se parle encore.</span></h2>
          <div style="display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px 32px">
            <span style="font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:clamp(96px,20vw,220px);line-height:.8;color:#f2874a;font-variant-numeric:tabular-nums">${v.footerBig}</span>
            <p style="margin:0;max-width:28ch;font-size:18px;line-height:1.45;color:#c9d1d6;padding-bottom:8px">${v.footerSub}</p>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:32px;padding-top:40px;border-top:1px solid rgba(243,239,230,.16)">
            ${credits.map(([role, name]) => html`<div key=${name} style="display:flex;flex-direction:column;gap:6px"><span style="font-size:13px;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:#b7c1c7">${role}</span><span style="font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:36px;line-height:.9;text-transform:uppercase">${name}</span></div>`)}
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;font-size:14px;line-height:1.5;color:#b7c1c7">
            <span>Fait avec trop de vin chaud. Carte © OpenStreetMap et OpenFreeMap, météo Open-Meteo. ${syncText}</span>
            <button onClick=${() => window.scrollTo({ top: 0, behavior: 'smooth' })} style="min-height:44px;padding:0 20px;border-radius:999px;border:1px solid rgba(243,239,230,.38);background:transparent;color:#f3efe6;font-weight:600;font-size:14px;cursor:pointer" style-hover="border-color:#f3efe6">Remonter ↑</button>
          </div>
        </div>
      </footer>`;
    }

    renderLightbox(v) {
      const lb = v.lb; if (!lb) return null;
      const stop = (e) => e.stopPropagation();
      const round = 'width:48px;height:48px;border-radius:50%;border:1px solid rgba(243,239,230,.38);background:transparent;color:#f3efe6;cursor:pointer';
      return html`<div role="dialog" aria-modal="true" aria-label="Photo" onClick=${() => this.setState({ lightbox: null })} style="position:fixed;inset:0;z-index:1200;background:rgba(5,12,18,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:72px 16px 24px">
        <button onClick=${() => this.setState({ lightbox: null })} aria-label="Fermer" style=${round + ';position:absolute;top:16px;right:16px;font-size:24px;line-height:1'}>×</button>
        <img onClick=${stop} src=${lb.src} alt=${`Photo postée par ${lb.by}`} style="max-width:100%;max-height:calc(100svh - 200px);border-radius:16px;object-fit:contain" />
        <div onClick=${stop} style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:8px 16px;color:#f3efe6">
          <button onClick=${() => this.stepLb(-1)} aria-label="Photo précédente" style=${round + ';font-size:20px'}>←</button>
          <span style="font-size:15px;line-height:1.4;text-align:center">Par <strong>${lb.by}</strong> · ${v.f(new Date(lb.at), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
          <button onClick=${() => this.stepLb(1)} aria-label="Photo suivante" style=${round + ';font-size:20px'}>→</button>
          <button onClick=${() => this.deletePhoto()} style="min-height:44px;padding:0 12px;border:0;background:transparent;color:#c9d1d6;font-size:14px;text-decoration:underline;text-underline-offset:4px;cursor:pointer">Supprimer</button>
        </div>
      </div>`;
    }

    renderSheet(v) {
      const st = v.st; if (!st.sheet) return null;
      const fd = v.fd, fp = v.fp, fIsMe = v.fIsMe, me = v.me;
      const stop = (e) => e.stopPropagation();
      const sheetForm = st.sheet === 'form' && !!fd && !!fp;
      const big = "margin:0;font-family:'Big Shoulders Display',sans-serif;font-weight:900;font-size:56px;line-height:.85;text-transform:uppercase";
      const q = 'font-size:15px;font-weight:600';
      const chips = (list, padX) => list.map((c) => html`<button key=${c.key || c.label} onClick=${c.pick} aria-pressed=${c.on} style=${`min-height:44px;padding:0 ${padX}px;border-radius:999px;border:1.5px solid ${c.bd};background:${c.bg};color:${c.fg};font-weight:600;font-size:${padX === 18 ? 15 : 14}px;cursor:pointer`}>${c.label}</button>`);
      const timeInput = 'min-height:44px;padding:0 12px;border-radius:999px;border:1.5px solid var(--line2);background:var(--bg);color:var(--ink);font-size:15px';
      const fTitle = fp ? (fIsMe ? `Salut ${fp.name}` : (/^[aeiouyéèêàâîïôûh]/i.test(fp.name) ? 'La fiche d’' : 'La fiche de ') + fp.name) : '';
      return html`<div onClick=${() => this.closeSheet()} style="position:fixed;inset:0;z-index:1100;background:rgba(5,12,18,.6);display:flex;align-items:flex-end;justify-content:center">
        <div role="dialog" aria-modal="true" aria-label=${st.sheet === 'who' ? 'Qui es-tu ?' : 'Ta fiche'} onClick=${stop} style="width:min(600px,100%);max-height:88svh;overflow:auto;padding:32px 20px calc(32px + env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;gap:24px;box-shadow:0 -16px 48px rgba(0,0,0,.35)">
          ${st.sheet === 'who' && html`<div style="display:flex;flex-direction:column;gap:16px">
            <h2 style=${big}>Tu es qui${NB}?</h2>
            <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Pour signer tes photos, tes votes et tes idées. Ça reste sur ton téléphone.</p>
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">
              ${st.people.map((p) => { const c = v.chip(p.name === me); return html`<button key=${p.id} onClick=${() => this.pickMe(p.name)} style=${`min-height:56px;padding:0 12px;border-radius:16px;border:1.5px solid ${c.bd};background:${c.bg};color:${c.fg};font-family:'Big Shoulders Display',sans-serif;font-weight:800;font-size:26px;text-transform:uppercase;cursor:pointer`}>${p.name}</button>`; })}
            </div>
          </div>`}
          ${sheetForm && html`<${React.Fragment}>
            <div style="display:flex;flex-direction:column;gap:8px">
              <h2 style=${big}>${fTitle}</h2>
              <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px">
                <p style="margin:0;font-size:16px;line-height:1.5;color:var(--ink2)">Trente secondes, promis. Tout est modifiable plus tard.</p>
                ${fIsMe && html`<button onClick=${() => this.setState({ sheet: 'who' })} style=${S.link}>Pas toi${NB}? Changer</button>`}
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px">
              <span style=${q}>${fIsMe ? 'Tu viens' + NB + '?' : `${fp.name} vient${NB}?`}</span>
              <div style="display:flex;flex-wrap:wrap;gap:8px">
                ${chips([['confirmé', 'Oui'], ['à confirmer', 'Peut-être'], ['absent', 'Non']].map(([val, label]) => { const on = fd.status === val; return { key: val, label, on, ...v.chip(on), pick: () => this.setFD({ status: val }) }; }), 18)}
              </div>
            </div>
            ${fd.status !== 'absent' && html`<${React.Fragment}>
              <div style="display:flex;flex-direction:column;gap:10px">
                <span style=${q}>${fIsMe ? 'Tu arrives quand' + NB + '?' : 'Arrivée prévue' + NB + '?'}</span>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  ${chips(v.dayChips('arriveDay'), 14)}
                  ${this.renderTimeField(fd, 'arrive', 'arriveTime', 'Heure d’arrivée')}
                </div>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px">
                <span style=${q}>${fIsMe ? 'Et tu repars quand' + NB + '?' : 'Départ prévu' + NB + '?'}</span>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  ${chips(v.dayChips('leaveDay'), 14)}
                  ${this.renderTimeField(fd, 'leave', 'leaveTime', 'Heure de départ')}
                </div>
              </div>
              <label style="display:flex;flex-direction:column;gap:10px;font-size:15px;font-weight:600">${fIsMe ? 'Tu pars d’où' + NB + '?' : 'Part d’où' + NB + '?'}
                <input id="f-from" value=${fd.from} onChange=${(e) => this.setFD({ from: e.target.value })} placeholder="Ex. : Lyon" style=${S.input} />
              </label>
              <div style="display:flex;flex-direction:column;gap:10px">
                <span style=${q}>${fIsMe ? 'Tu ramènes quoi' + NB + '?' : 'Ramène quoi' + NB + '?'}</span>
                <div style="display:flex;flex-wrap:wrap;gap:8px">
                  ${chips(App.TAGS.map((t) => { const on = fd.tags.includes(t); return { key: t, label: t, on, ...v.chip(on), pick: () => this.setFD({ tags: on ? fd.tags.filter((x) => x !== t) : [...fd.tags, t] }) }; }), 14)}
                </div>
                <input id="f-note" value=${fd.note} onChange=${(e) => this.setFD({ note: e.target.value })} placeholder="Le détail : 4 places dans la voiture, un Time’s Up, du génépi…" aria-label="Le détail" style=${S.input} />
              </div>
              <label style="display:flex;flex-direction:column;gap:10px;font-size:15px;font-weight:600">${fIsMe ? 'Une idée d’activité' + NB + '?' : 'Une idée d’activité de sa part' + NB + '?'}
                <input id="f-idea" value=${fd.idea} onChange=${(e) => this.setFD({ idea: e.target.value })} placeholder="Elle part direct dans « Les idées en lice »" style=${S.input} />
                <span style="font-size:14px;font-weight:400;color:var(--ink2)">Une adresse précise${NB}? Ajoute-la plutôt sur la carte, section 06.</span>
              </label>
            <//>`}
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button onClick=${() => this.saveForm()} style="min-height:52px;padding:0 28px;border-radius:999px;border:0;background:var(--acc);color:var(--on-acc);font-weight:600;font-size:16px;cursor:pointer">Enregistrer</button>
              <button onClick=${() => this.closeSheet()} style=${S.ghost}>Plus tard</button>
            </div>
          <//>`}
        </div>
      </div>`;
    }
  }

  const props = {
    dateDepart: CFG.dateDepart, dateRetour: CFG.dateRetour,
    modeParDefaut: CFG.modeParDefaut || 'sombre', grain: CFG.grain !== false
  };
  ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App, props));
})();
