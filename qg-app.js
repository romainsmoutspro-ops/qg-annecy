// Le QG : application façon réseau social (portage du canevas « Version réseau social »).
// React 18 + htm, sans étape de build. Les données partagées passent par QGStore (Supabase).
// Les formats de données de la v1 sont conservés : rien n'est perdu en passant à cette version.
(function () {
  const CFG = window.QG_CONFIG || {};
  const QL = window.QGLogic;
  const QM = window.QGMedia;

  // --- htm + styles en ligne (style="…", style-hover, style-active) -----------------------------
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

  // --- icônes au trait -----------------------------------------------------------------------
  const I = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
    cal: 'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3zM8 3v4M16 3v4M3 10h18',
    plus: 'M12 5v14M5 12h14',
    wallet: 'M6 6h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM3 10h18M16 15h2',
    user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0',
    bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5',
    sliders: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM9 10.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM17 16.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6z',
    snow: 'M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5',
    back: 'M19 12H5M11 6l-6 6 6 6',
    mountain: 'm2 20 7-11 4 6 3-4 6 9z',
    cup: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 3v2M12 3v2',
    pot: 'M4 11h16a8 8 0 0 1-16 0zM8 7c0-1.5 1-2 1-3.5M12 7c0-1.5 1-2 1-3.5M16 7c0-1.5 1-2 1-3.5',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
    euro: 'M17 6.5A6.5 6.5 0 0 0 7.6 9M17 17.5A6.5 6.5 0 0 1 7.6 15M5 10.5h8M5 13.5h8',
    image: 'M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM9 8a1.8 1.8 0 1 0 0 3.6A1.8 1.8 0 0 0 9 8zM21 16l-5-5-9 9',
    quote: 'M7 7h4v4c0 3-1.5 5-4 6M14 7h4v4c0 3-1.5 5-4 6',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
    pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    wifi: 'M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
    eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    copy: 'M10.5 8h7A2.5 2.5 0 0 1 20 10.5v7a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 8 17.5v-7A2.5 2.5 0 0 1 10.5 8zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2',
    map: 'm9 4-6 2.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5zM9 4v13.5M15 6.5V20',
    music: 'M9 18V6l11-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM20 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
    moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    flag: 'M5 21V4h11l-2 4 2 4H5',
    logout: 'M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 16l-4-4 4-4M6 12h10',
    replay: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4',
    chevron: 'm9 6 6 6-6 6',
    up: 'm6 15 6-6 6 6',
    check: 'm5 12.5 4.5 4.5L19 7.5',
    trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
    zoom: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
    pen: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4',
    share: 'M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6',
    bag: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',
    walk: 'M13 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM10 21l2-6-3-3 1-4 4 2 2 3M9 12l-3 2',
    nav: 'M3 11 21 3l-8 18-2-8z',
    play: 'M8 5.5v13l11-6.5z',
    gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 2 4.5 3.5 6.5 7M12 7c3-5 7.5-3.5 5.5 0',
    chat: 'M4 20l1.3-3.9A8 8 0 1 1 8 19zM9 10h6M9 13.5h4',
    wheel: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4',
    car: 'M5 17h14M6.5 17l1.6-5.2A2 2 0 0 1 10 10.4h4a2 2 0 0 1 1.9 1.4L17.5 17M5 17v2M19 17v2M8 14.5h.01M16 14.5h.01',
    out: 'M7 17 17 7M8 7h9v9',
    flame: 'M12 21c-4 0-7-2.8-7-6.6 0-3.2 2.3-5.4 4-7.4.4 2 1.4 3 2.6 3.6C11.5 7.4 13 5 15.5 3c-.2 3 1.2 4.6 2.5 6.3 1 1.3 1.5 2.8 1.5 4.6C19.5 18 16 21 12 21z'
  };
  const Ico = (d, size, sw, extra) => html`<svg aria-hidden="true" width=${size || 22} height=${size || 22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth=${sw || 2} strokeLinecap="round" strokeLinejoin="round" style=${'flex:none;' + (extra || '')}><path d=${d} /></svg>`;
  const Dots = (color) => html`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill=${color || 'currentColor'}><circle cx="12" cy="5" r="1.7" /><circle cx="12" cy="12" r="1.7" /><circle cx="12" cy="19" r="1.7" /></svg>`;
  const Flame = (on) => html`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill=${on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d=${I.flame} /></svg>`;
  const Av = (a, size, font, extra) => html`<span aria-hidden="true" style=${`width:${size}px;height:${size}px;flex:none;border-radius:50%;overflow:hidden;background:${a.bg};color:${a.fg};display:grid;place-items:center;font-weight:800;font-size:${font}px;${extra || ''}`}>${a.photo ? html`<img src=${a.photo} alt="" style="width:100%;height:100%;object-fit:cover" />` : a.initial}</span>`;

  // --- styles récurrents ----------------------------------------------------------------------
  const S = {
    h1: 'margin:0;font-size:30px;font-weight:800;line-height:1.1;letter-spacing:-0.02em',
    h2: 'margin:0;font-size:17px;font-weight:700',
    sub: 'margin:0;font-size:15px;line-height:1.4;color:var(--heroink2)',
    label: 'font-size:12px;font-weight:600;color:var(--ink2)',
    field: 'display:flex;flex-direction:column;gap:4px;font-size:12px;font-weight:600;color:var(--ink2)',
    line: 'min-height:44px;border:0;border-bottom:1.5px solid var(--line);background:transparent;font:inherit;font-size:16px;font-weight:600;color:var(--ink);padding:0;outline:none;border-radius:0',
    box: 'min-height:46px;padding:0 14px;border-radius:14px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:15px;outline:none',
    cta: 'min-height:56px;border-radius:20px;border:0;background:var(--pri);color:#ffffff;font-weight:700;font-size:16px;cursor:pointer',
    ghost: 'min-height:52px;border-radius:18px;border:0;background:var(--bg2);color:var(--ink);font-weight:700;font-size:15px;cursor:pointer',
    card: 'border-radius:26px;background:var(--card);border:1px solid var(--line);box-shadow:0 10px 30px var(--shadow)',
    icoBtn: 'width:44px;height:44px;flex:none;border:0;border-radius:50%;background:transparent;color:var(--ink2);display:grid;place-items:center;cursor:pointer',
    tile: (bg, fg, size) => `width:${size || 48}px;height:${size || 48}px;flex:none;border-radius:16px;background:${bg};color:${fg};display:grid;place-items:center`,
    chip: (on, solid) => `min-height:40px;padding:0 14px;border-radius:12px;border:0;background:${on ? (solid ? 'var(--pri)' : 'var(--accsoft)') : 'var(--bg2)'};color:${on ? (solid ? '#ffffff' : 'var(--acctext)') : 'var(--ink2)'};font-weight:600;font-size:14px;cursor:pointer`
  };
  const TINTS = [['#e7eefc', '#3f51e6'], ['#ecebff', '#5a48d6'], ['#ffe8f0', '#c81e5c'], ['#e3f0ff', '#1d5fc4']];

  // --- photos et vidéos d'un post ---------------------------------------------------------------
  // Une seule, ou plusieurs à faire glisser du doigt. Dans le fil : des images seulement (une vidéo
  // montre son aperçu). En grand (full) : la vidéo affichée se lance, les autres ne chargent rien.
  class Media extends React.Component {
    constructor(props) {
      super(props);
      this.state = { i: Math.min(props.start || 0, props.media.length - 1) };
      this.box = React.createRef();
      this.onScroll = () => {
        const b = this.box.current; if (!b || !b.clientWidth) return;
        const i = Math.max(0, Math.min(this.props.media.length - 1, Math.round(b.scrollLeft / b.clientWidth)));
        if (i !== this.state.i) { this.setState({ i }); if (this.props.onIndex) this.props.onIndex(i); }
      };
      this.onKey = (e) => { if (e.key === 'ArrowRight') this.move(1); if (e.key === 'ArrowLeft') this.move(-1); };
    }
    componentDidMount() {
      const b = this.box.current;
      if (b && this.state.i) { b.style.scrollBehavior = 'auto'; b.scrollLeft = this.state.i * b.clientWidth; b.style.scrollBehavior = ''; }
      if (this.props.full) window.addEventListener('keydown', this.onKey);
    }
    componentWillUnmount() { window.removeEventListener('keydown', this.onKey); }
    move(d) {
      const b = this.box.current; if (!b) return;
      const i = Math.max(0, Math.min(this.props.media.length - 1, this.state.i + d));
      b.scrollTo({ left: i * b.clientWidth, behavior: this.props.reduced ? 'auto' : 'smooth' });
    }
    render() {
      const { media, by, place, full, onOpen, onClose } = this.props, n = media.length, cur = Math.min(this.state.i, media.length - 1);
      const who = by || 'quelqu’un';
      const round = 'border-radius:50%;border:0;background:rgba(15,19,48,.62);color:#ffffff;display:grid;place-items:center;cursor:pointer';
      const slide = (m, i) => {
        const video = m.type === 'video', what = (video ? 'Vidéo' : 'Photo') + ' de ' + who + (n > 1 ? ', ' + (i + 1) + ' sur ' + n : '');
        if (full) return html`<div key=${i} onClick=${(e) => { if (e.target === e.currentTarget) onClose(); }} style="height:100%;box-sizing:border-box;padding:calc(84px + env(safe-area-inset-top)) 12px calc(64px + env(safe-area-inset-bottom));display:flex;align-items:center;justify-content:center">
          ${video
            ? (i === cur ? html`<video key=${m.src} src=${m.src} poster=${m.poster || undefined} controls=${true} autoPlay=${true} playsInline=${true} preload="metadata" aria-label=${what} style="max-width:100%;max-height:100%;border-radius:20px;background:#000000"></video>` : html`<img src=${m.poster} alt=${what} style="max-width:100%;max-height:100%;border-radius:20px;object-fit:contain" />`)
            : html`<img src=${m.src} alt=${what} loading=${Math.abs(i - cur) <= 1 ? 'eager' : 'lazy'} style="max-width:100%;max-height:100%;border-radius:20px;object-fit:contain" />`}
        </div>`;
        return html`<button key=${i} onClick=${() => onOpen(i)} aria-label=${(video ? 'Lire : ' : 'Voir en grand : ') + what} style=${'position:relative;padding:0;border:0;background:var(--bg2);cursor:' + (video ? 'pointer' : 'zoom-in')}>
          <img src=${video ? m.poster : m.src} alt=${what + (place ? ', ' + place : '')} loading="lazy" decoding="async" onLoad=${(e) => { e.currentTarget.style.opacity = '1'; }} onError=${(e) => { e.currentTarget.style.opacity = '1'; }} style="display:block;width:100%;height:${n > 1 ? 280 : 240}px;object-fit:cover;opacity:0;transition:opacity var(--qg-slow) var(--qg-ease)" />
          ${video && html`<${React.Fragment}>
            <span aria-hidden="true" style="position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;background:rgba(15,19,48,.62);color:#ffffff;display:grid;place-items:center"><svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d=${I.play} /></svg></span>
            ${m.dur ? html`<span style="position:absolute;left:12px;bottom:12px;padding:4px 9px;border-radius:999px;background:rgba(15,19,48,.62);color:#ffffff;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums">${Math.floor(m.dur / 60) + ':' + String(Math.floor(m.dur % 60)).padStart(2, '0')}</span>` : null}
          <//>`}
        </button>`;
      };
      const arrow = (d, label) => html`<button className="qg-arrow" onClick=${(e) => { e.stopPropagation(); this.move(d); }} aria-label=${label} style=${'position:absolute;top:50%;width:40px;height:40px;margin-top:-20px;' + (d < 0 ? 'left:10px' : 'right:10px') + ';' + round}>${Ico(d < 0 ? 'm15 6-6 6 6 6' : I.chevron, 20, 2.4)}</button>`;
      const count = n > 1 && html`<span aria-live="polite" style=${'padding:5px 11px;border-radius:999px;color:#ffffff;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;background:' + (full ? 'rgba(255,255,255,.14)' : 'rgba(15,19,48,.62);position:absolute;top:17px;left:12px;pointer-events:none')}>${cur + 1}/${n}</span>`;
      const dots = n > 1 && n <= 8 && html`<span aria-hidden="true" style=${'display:flex;justify-content:center;gap:6px;' + (full ? 'position:absolute;left:0;right:0;bottom:calc(30px + env(safe-area-inset-bottom));pointer-events:none' : '')}>${media.map((_, j) => html`<span key=${j} style=${'width:7px;height:7px;border-radius:50%;transition:background .2s;background:' + (j === cur ? (full ? '#ffffff' : 'var(--pri)') : (full ? 'rgba(255,255,255,.35)' : 'var(--line)'))}></span>`)}</span>`;
      if (full) return html`<${React.Fragment}>
        <div ref=${this.box} className="qg-swipe" onScroll=${this.onScroll} style="width:100%;height:100%">${media.map(slide)}</div>
        ${n > 1 && cur > 0 && arrow(-1, 'Précédente')}${n > 1 && cur < n - 1 && arrow(1, 'Suivante')}
        <div style="position:absolute;top:calc(18px + env(safe-area-inset-top));left:18px;right:18px;display:flex;align-items:center;gap:10px;pointer-events:none">
          ${count}<span style="flex:1"></span><button onClick=${onClose} aria-label="Fermer" style="pointer-events:auto;width:48px;height:48px;border-radius:50%;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#ffffff;font-size:24px;line-height:1;cursor:pointer">×</button>
        </div>
        ${dots}
      <//>`;
      return html`<div style="display:flex;flex-direction:column;gap:10px">
        <div role=${n > 1 ? 'group' : undefined} aria-label=${n > 1 ? QL.mediaLabel(media) + ', à faire glisser' : undefined} style="position:relative;border-radius:20px;overflow:hidden;background:var(--bg2)">
          <div ref=${this.box} className="qg-swipe" onScroll=${this.onScroll}>${media.map(slide)}</div>
          ${n > 1 && cur > 0 && arrow(-1, 'Précédente')}${n > 1 && cur < n - 1 && arrow(1, 'Suivante')}
          ${count}
        </div>
        ${dots}
      </div>`;
    }
  }

  class App extends React.Component {
    static TAGS = ['Voiture', 'Bouffe', 'Boissons', 'Enceinte', 'Jeux', 'Matériel'];
    static STATUS = [['confirmé', 'Oui'], ['à confirmer', 'Peut-être'], ['absent', 'Non']];
    static TITLES = ['L’orga', 'Chef raclette', 'Le DJ', 'Délégation niçoise', 'Reine du vin chaud', 'Champion de luge'];
    static D_START = '2026-12-11T16:00:00+01:00';
    static D_END = '2026-12-14T11:00:00+01:00';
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
    static EMPTY_SPOT = { name: '', cat: 'manger', desc: '', addr: '' };
    static EMPTY_PUB = { type: 'photo', files: [], caption: '', place: '', text: '', author: '', moment: '', label: '', amount: '', payer: '', forWho: null, custom: {}, editId: null, idea: '', iday: '', itime: '', error: '' };

    constructor(props) {
      super(props);
      this.store = new window.QGStore(CFG);
      this.mapRef = React.createRef();
      this.fileRef = React.createRef();
      this.avatarRef = React.createRef();
      this.rootRef = React.createRef();
      this.animT = [];
      try { this.reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { this.reduced = false; }
      let apercu = null;
      try { apercu = new URLSearchParams(location.search).get('apercu'); } catch (e) { apercu = null; }
      this.apercu = ['avant', 'live', 'fini'].includes(apercu) ? apercu : null;
      const me = this.load('me', null);
      // ?ecran=profil : ouvert depuis la notification « photo de profil ».
      let ecran = null;
      try { ecran = new URLSearchParams(location.search).get('ecran'); } catch (e) { ecran = null; }
      this.startProfil = !!(me && ecran === 'profil');
      // ?ecran=idee : ouvert depuis la notification « propose tes idées ».
      this.startIdee = !!(me && ecran === 'idee');
      const ua = navigator.userAgent || '';
      this.isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      this.state = {
        now: Date.now(), synced: false, syncFailed: false,
        people: App.SEED_PEOPLE, expenses: [], photos: [], quotes: [], proposals: {}, ideas: App.SEED_IDEAS, spots: [], playlistUrl: '', tracks: [], info: [], events: [], payments: [],
        me, dark: this.load('dark', false), notifOn: this.load('notifOn', false), lastSeen: this.load('lastSeen', 0),
        screen: this.startProfil ? 'profil' : this.startIdee ? 'programme' : me ? 'accueil' : 'onb', prev: this.startProfil ? 'moi' : 'accueil', onbStep: 0, onbReturn: null, pick: me, demoStep: 0, platform: this.isIOS ? 'ios' : 'android',
        sheet: null, target: null, lightbox: '', saving: '', saveReady: '', upText: '', toast: '', busy: false,
        search: '', sort: 'recent', tab: 'tout', day: null,
        pub: Object.assign({}, App.EMPTY_PUB), fiche: null, prof: null,
        infosEdit: false, infosDraft: null, wifiShown: false, copied: '',
        cat: 'all', selected: 'home', mapZoom: 'near', routeMode: null, sOpen: false, sDraft: App.EMPTY_SPOT, sBusy: false, placing: false,
        slotDraft: '', plDraft: '', tTitle: '', tArtist: '',
        anim: null, animStage: 0, phaseOverride: null, timeEdit: '', installHelp: false,
        tuto: null, tutoBox: null,
        evDraft: null, evError: '', evConfirm: false, pop: null, payDraft: null, payError: '', annWhen: '2026-12-12T10:00', annError: '', annConfirm: false, santa: { step: 'duo', stage: 0, shown: false, data: null, err: '' }, santaConfirm: false, wheel: { rot: 0, spinning: false, result: null, names: [] }
      };
    }

    // ---------- stockage local (propre à ce téléphone) ----------
    load(k, fb) { try { const v = localStorage.getItem(App.LOCAL + k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
    save(k, v) { try { localStorage.setItem(App.LOCAL + k, JSON.stringify(v)); return true; } catch (e) { return false; } }

    // ---------- données partagées : écriture optimiste puis envoi à Supabase ----------
    commit(k, v, msg) {
      const ops = this.store.diff(k, this.state[k], v);
      this.store.apply(k, ops);
      this.setState({ [k]: v });
      if (msg) this.flash(msg);
      this.lastCommit = this.store.write(k, ops).then(() => true, () => { this.flash('Pas réussi à enregistrer. Vérifie ta connexion et réessaie.'); return false; });
      return this.lastCommit;
    }
    // Message éphémère : entrée douce, puis sortie animée avant de disparaître.
    flash(msg) {
      clearTimeout(this.toastT); clearTimeout(this.toastOutT);
      this.setState({ toast: msg, toastOut: false });
      this.toastT = setTimeout(() => {
        this.setState({ toastOut: true });
        this.toastOutT = setTimeout(() => this.setState({ toast: '', toastOut: false }), this.reduced ? 0 : 200);
      }, 2600);
    }
    uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
    meP() { return this.state.people.find((p) => p.name === this.state.me) || null; }
    pName(n) { return this.state.people.find((p) => p.name === n) || null; }
    av(p, name) {
      const i = p ? this.state.people.indexOf(p) : -1;
      const t = TINTS[(i < 0 ? (name || '?').charCodeAt(0) : i) % TINTS.length];
      return { bg: t[0], fg: t[1], initial: ((p && p.name) || name || '?').charAt(0).toUpperCase(), photo: (p && p.photo) || '' };
    }
    fmtTime(t) { return t ? t.replace(/^0(\d)/, '$1').replace(':', ' h ').replace(/ h 00$/, ' h') : ''; }
    eur(n) { return (n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; }
    ago(at) {
      if (!at || at < 1e12) return 'avant le week-end';
      const m = Math.round((this.state.now - at) / 60000);
      if (m < 1) return 'à l’instant'; if (m < 60) return 'il y a ' + m + ' min';
      const h = Math.round(m / 60); if (h < 24) return 'il y a ' + h + ' h';
      const d = Math.round(h / 24); return d === 1 ? 'hier' : 'il y a ' + d + ' jours';
    }

    // ---------- dates du week-end ----------
    dates() {
      const ds = new Date(App.D_START), de = new Date(App.D_END);
      const s = new Date(CFG.dateDepart || ds), e = new Date(CFG.dateRetour || de);
      return { start: isNaN(s) ? ds : s, end: isNaN(e) ? de : e };
    }
    dayKey(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
    dayList() {
      const { start, end } = this.dates(), endK = this.dayKey(end), out = [];
      for (let i = 0; i < 7; i++) { const d = new Date(start.getTime() + i * 864e5), k = this.dayKey(d); if (k > endK) break; out.push({ key: k, date: d }); }
      return out.length ? out : [{ key: this.dayKey(start), date: start }];
    }
    fd(d, o) { return new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: 'Europe/Paris' }, o)).format(d); }
    dayShort(d) { const w = this.fd(d, { weekday: 'short' }); return w.charAt(0).toUpperCase() + w.slice(1).replace('.', '') + '.'; }
    dayLabel(key) { const d = this.dayList().find((x) => x.key === key); return d ? this.dayShort(d.date) + ' ' + this.fd(d.date, { day: 'numeric' }) : ''; }
    autoPhase() { const { start, end } = this.dates(), n = Date.now(); return n < start ? 'avant' : n < end ? 'live' : 'fini'; }
    phase() { return this.state.phaseOverride || this.apercu || this.autoPhase(); }

    // ---------- cycle de vie ----------
    componentDidMount() {
      // On retire ?ecran=… de l'adresse : un rechargement ramène ensuite à l'accueil.
      if (this.startProfil || this.startIdee) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* rien */ } }
      if (this.startIdee) this.openEvent(null, 'idea');
      // Retour dans l'appli après 10 min : c'est une « nouvelle visite », les nouvelles idées s'ouvrent.
      this.onVis = () => {
        if (document.visibilityState === 'hidden') { this.hiddenAt = Date.now(); return; }
        const away = this.hiddenAt ? Date.now() - this.hiddenAt : 0; this.hiddenAt = 0;
        if (away > 10 * 60000) { clearTimeout(this.popT); this.popT = setTimeout(() => { this.popTried = false; this.forceUpdate(); }, 2500); }
      };
      document.addEventListener('visibilitychange', this.onVis);
      this.installEvt = window.__qgInstall || null;
      this.onInstallable = (e) => { e.preventDefault(); this.installEvt = e; this.forceUpdate(); };
      this.onInstalled = () => { this.installEvt = null; window.__qgInstall = null; this.forceUpdate(); };
      window.addEventListener('beforeinstallprompt', this.onInstallable);
      window.addEventListener('appinstalled', this.onInstalled);
      this.onKey = (e) => { if (e.key !== 'Escape') return; if (this.state.lightbox) this.closeLightbox(); else if (this.state.sheet) this.closeSheet(); else if (this.state.tuto != null) this.endTuto(''); else if (this.state.pop && this.state.pop.open) this.closePop(false); };
      this.onViewport = () => this.measureTuto();
      window.addEventListener('resize', this.onViewport);
      window.addEventListener('scroll', this.onViewport, { passive: true });
      window.addEventListener('keydown', this.onKey);
      this.lastPhase = this.phase();
      this.timer = setInterval(() => this.tick(), 20000);
      this.syncStore();
      this.applyChrome();
      this.runAnims();
      this.syncDemo();
      // Nouvelle version en ligne : le service worker la signale, on recharge au premier moment calme.
      window.__qgSafeReload = () => { this.pendingReload = true; this.tryReload(); };
      if (window.__qgUpdateReady) this.pendingReload = true;
    }
    // Calme = rien en cours de saisie ni d'envoi, aucune fenêtre ouverte. Sinon on réessaie plus tard.
    tryReload() {
      if (!this.pendingReload) return;
      const st = this.state, el = document.activeElement;
      const typing = !!(el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if (st.sheet || st.busy || st.anim || st.lightbox || st.infosEdit || st.tuto != null || (st.pop && st.pop.open) || (st.wheel && st.wheel.spinning) || typing || ['publier', 'onb', 'profil'].includes(st.screen) || (st.screen === 'santa' && st.santa.step !== 'recap')) return;
      this.pendingReload = false;
      try { location.reload(); } catch (e) { /* rien */ }
    }
    componentWillUnmount() {
      clearInterval(this.timer); clearInterval(this.demoT); clearTimeout(this.toastT); clearTimeout(this.toastOutT); clearTimeout(this.sheetT); clearTimeout(this.lbT); clearTimeout(this.mapT); clearTimeout(this.copyT); clearTimeout(this.wheelT); clearTimeout(this.santaT);
      this.clearAnim();
      window.removeEventListener('keydown', this.onKey);
      document.removeEventListener('visibilitychange', this.onVis); clearTimeout(this.popT);
      window.removeEventListener('resize', this.onViewport);
      window.removeEventListener('scroll', this.onViewport);
      window.removeEventListener('beforeinstallprompt', this.onInstallable);
      window.removeEventListener('appinstalled', this.onInstalled);
      this.store.unsubscribe();
      if (this.map) { this.map.remove(); this.map = null; }
    }
    componentDidUpdate(prevProps, prevState) {
      if (prevState.me && this.state.me && prevState.me !== this.state.me && this.state.notifOn) this.syncPush();
      if (prevState.screen !== this.state.screen || prevState.onbStep !== this.state.onbStep) {
        try { window.scrollTo(0, 0); } catch (e) { /* rien */ }
      }
      if (this.state.screen === 'carte' && !this.map) this.waitMap(0);
      if (this.state.screen !== 'carte' && this.map) { try { this.map.remove(); } catch (e) { /* rien */ } this.map = null; this.marks = []; }
      if (this.map && (prevState.cat !== this.state.cat || prevState.selected !== this.state.selected || prevState.spots !== this.state.spots)) this.drawMarkers();
      if (this.map && (prevState.mapZoom !== this.state.mapZoom || prevState.cat !== this.state.cat)) this.fitMap();
      if (this.map && prevState.dark !== this.state.dark) { this.styleMap(); this.drawMarkers(); }
      this.applyChrome();
      this.runAnims();
      this.syncDemo();
      if (this.progReady && this.state.synced && (prevState.ideas !== this.state.ideas || prevState.proposals !== this.state.proposals)) this.migrateProgramme();
      this.maybeTuto();
      this.maybePop();
      this.measureTuto();
      if (this.pendingReload) this.tryReload();
    }
    tick() {
      this.setState({ now: Date.now() });
      const p = this.phase();
      if (p !== this.lastPhase && !this.state.anim) {
        this.lastPhase = p;
        if (p === 'live') this.startAnim('live'); else if (p === 'fini') this.startAnim('fin');
      }
    }
    async syncStore() {
      try {
        const data = await this.store.load({ people: App.SEED_PEOPLE, ideas: App.SEED_IDEAS });
        this.setState(Object.assign({ synced: true, syncFailed: false, fiche: null, prof: null }, data));
        if (!this.subscribed) { this.store.subscribe((k, v) => this.setState({ [k]: v })); this.subscribed = true; }
        if (this.state.notifOn && this.state.me) this.syncPush();
        if (this.store.migratedCount) this.flash('Ce que tu avais rempli avant est maintenant visible par toute la bande.');
        this.maybePlayPhaseAnim();
        await this.migrateProgramme();
        this.progReady = true; this.forceUpdate();
      } catch (e) {
        this.setState({ synced: false, syncFailed: true });
        this.flash('Connexion à la base impossible. Tes modifs ne seront pas partagées.');
      }
    }
    // Les animations d'ouverture et de fin se jouent une fois par téléphone.
    maybePlayPhaseAnim() {
      if (this.apercu) { if (this.apercu === 'live') this.startAnim('live'); if (this.apercu === 'fini') this.startAnim('fin'); return; }
      const p = this.autoPhase();
      if (p === 'live' && !this.load('seenLive', false)) { this.save('seenLive', true); this.startAnim('live'); }
      if (p === 'fini' && !this.load('seenFin', false)) { this.save('seenFin', true); this.startAnim('fin'); }
    }
    applyChrome() {
      const t = { app: this.state.screen === 'santa' ? (this.state.santa.step === 'recap' ? '#1b2254' : '#151a3b') : this.theme().app };
      try {
        if (document.body.style.background !== t.app) document.body.style.background = t.app;
        const m = document.querySelector('meta[name="theme-color"]');
        if (m && m.getAttribute('content') !== t.app) m.setAttribute('content', t.app);
      } catch (e) { /* rien */ }
    }

    // ---------- animations (Web Animations API, rien de bloquant) ----------
    runAnims() {
      const root = this.rootRef.current;
      if (!root || this.reduced || typeof root.animate !== 'function') return;
      const fresh = (sel) => Array.from(root.querySelectorAll(sel)).filter((el) => !el.hasAttribute('data-on'));
      const go = (el, frames, opts) => { el.setAttribute('data-on', '1'); try { el.animate(frames, opts); } catch (e) { /* ignorée */ } };
      fresh('[data-flake]').forEach((el) => {
        const fall = Number(el.getAttribute('data-fall')) || 860, dur = Number(el.getAttribute('data-dur')) || 7000, dx = Number(el.getAttribute('data-dx')) || 0;
        go(el, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx + 'px,' + fall + 'px)' }], { duration: dur, iterations: Infinity, delay: -Math.random() * dur, easing: 'linear' });
      });
      fresh('[data-swing]').forEach((el) => go(el, [{ transform: 'rotate(0)' }, { transform: 'rotate(-14deg)' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0)' }], { duration: 1400, iterations: Infinity, easing: 'ease-in-out', endDelay: 900 }));
      fresh('[data-slide]').forEach((el) => go(el, [{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 250 + Number(el.getAttribute('data-slide')) * 260, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }));
      fresh('[data-rise]').forEach((el) => go(el, [{ transform: 'translateY(90px)' }, { transform: 'none' }], { duration: 1000, delay: Number(el.getAttribute('data-rise')) * 180, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' }));
      fresh('[data-pulse]').forEach((el) => go(el, [{ transform: 'scale(1)', opacity: 0.8 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 1300, iterations: Infinity, easing: 'ease-out' }));
      // Secret Santa : neige, paquet qui remue, duo qui se rejoint, révélation, confettis.
      const out = 'cubic-bezier(.2,.8,.2,1)', spring = 'cubic-bezier(.3,1.5,.5,1)';
      fresh('[data-sflake]').forEach((el) => {
        const y = el.offsetTop, dur = Number(el.getAttribute('data-sflake')) || 12000, H = (el.offsetParent && el.offsetParent.clientHeight) || 844;
        go(el, [{ transform: 'translateY(' + (-y - 20) + 'px)' }, { transform: 'translateY(' + (H + 20 - y) + 'px)' }], { duration: dur, iterations: Infinity, delay: -dur * (y + 20) / (H + 40), easing: 'linear' });
      });
      fresh('[data-swiggle]').forEach((el) => go(el, [{ transform: 'rotate(0)', offset: 0 }, { transform: 'rotate(0)', offset: 0.62 }, { transform: 'rotate(-5deg)', offset: 0.7 }, { transform: 'rotate(5deg)', offset: 0.78 }, { transform: 'rotate(-3deg)', offset: 0.86 }, { transform: 'rotate(2deg)', offset: 0.93 }, { transform: 'rotate(0)', offset: 1 }], { duration: 2600, iterations: Infinity, easing: 'ease-in-out' }));
      fresh('[data-sjoin]').forEach((el) => go(el, [{ opacity: 0, transform: 'translateX(' + el.getAttribute('data-sjoin') + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 150, fill: 'backwards', easing: out }));
      fresh('[data-spop]').forEach((el) => go(el, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: Number(el.getAttribute('data-spop')) || 0, fill: 'backwards', easing: spring }));
      fresh('[data-srise]').forEach((el) => go(el, [{ opacity: 0, transform: 'translateY(210px) scale(.35)' }, { opacity: 1, transform: 'none' }], { duration: 720, fill: 'backwards', easing: spring }));
      fresh('[data-sconf]').forEach((el) => { const c = el.getAttribute('data-sconf').split(',').map(Number); go(el, [{ opacity: 0, transform: 'translate(' + (160 - c[0]) + 'px,' + (254 - c[1]) + 'px) rotate(0)' }, { opacity: 1, transform: 'rotate(' + c[5] + 'deg)' }], { duration: 900, delay: 80, fill: 'backwards', easing: out }); });
      fresh('[data-shimmer]').forEach((el) => go(el, [{ opacity: 0.25, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'translateX(8px)' }, { opacity: 0.25, transform: 'translateX(-8px)' }], { duration: 2200 + Number(el.getAttribute('data-shimmer')) * 300, iterations: Infinity, easing: 'ease-in-out' }));
    }
    clearAnim() { (this.animT || []).forEach(clearTimeout); this.animT = []; }
    startAnim(kind) {
      this.clearAnim();
      const from = kind === 'live' ? 'avant' : 'live', to = kind === 'live' ? 'live' : 'fini';
      const T = this.reduced ? [20, 60, 100, 140, 900, 1200] : [60, 820, 2500, 2600, 4400, 5100];
      const at = (ms, fn) => this.animT.push(setTimeout(fn, ms));
      this.setState({ anim: kind, animStage: 0, phaseOverride: from, sheet: null, lightbox: '' });
      at(T[0], () => this.setState({ animStage: 1 }));
      at(T[1], () => this.setState({ animStage: 2 }));
      at(T[2], () => this.setState({ animStage: 3 }));
      at(T[3], () => this.setState((s) => ({ phaseOverride: this.apercu ? to : null, screen: s.screen === 'onb' ? 'onb' : 'accueil' })));
      at(T[4], () => this.setState({ animStage: 4 }));
      at(T[5], () => { this.lastPhase = this.phase(); this.setState({ anim: null, animStage: 0 }); this.flash(kind === 'live' ? 'Le QG est ouvert. Bon week-end' + NB + '!' : 'Merci la bande. À l’année prochaine' + NB + '!'); });
    }

    // ---------- tutoriel (5 étapes, vu une fois par version) ----------
    // Il démarre sur l'accueil, une fois les données arrivées, si la version vue (profil dans
    // la base, ou copie sur ce téléphone) est plus ancienne que QGLogic.TUTORIAL_VERSION.
    maybeTuto() {
      const st = this.state;
      if (st.tuto != null || !st.me || this.tutoFor === st.me || st.screen !== 'accueil' || st.anim || st.sheet || this.phase() === 'fini') return;
      if (this.store.remote && !st.synced && !st.syncFailed) return;
      this.tutoFor = st.me;
      const p = this.meP();
      if (QL.needsTutorial(p && p.tuto, this.load('tuto:' + st.me, 0))) this.startTuto();
    }
    startTuto() {
      try { window.scrollTo(0, 0); } catch (e) { /* rien */ }
      this.tutoFor = this.state.me;
      this.setState((s) => ({ screen: 'accueil', prev: s.screen === 'accueil' ? s.prev : s.screen, sheet: null, target: null, tuto: 0, tutoBox: null }));
    }
    endTuto(msg) {
      this.setState({ tuto: null, tutoBox: null });
      this.markTutoSeen();
      if (msg) this.flash(msg);
    }
    // « Vu » : sur ce téléphone tout de suite, et sur le profil dans la base (relu avant d'écrire).
    async markTutoSeen() {
      const v = QL.TUTORIAL_VERSION, p = this.meP();
      this.save('tuto:' + this.state.me, v); // par prénom : un autre qui se connecte ici le verra quand même
      if (!p || (Number(p.tuto) || 0) >= v) return;
      try {
        const list = await this.store.patch('people', p.id, (d) => Object.assign({}, d, { tuto: Math.max(Number(d.tuto) || 0, v) }));
        if (list) this.setState({ people: list });
      } catch (e) { /* la copie sur le téléphone suffit */ }
    }
    // Position de l'élément mis en avant, relue à chaque rendu et quand l'écran bouge.
    measureTuto() {
      const st = this.state; if (st.tuto == null) return;
      const key = (QL.TUTO[st.tuto] || QL.TUTO[0])[0];
      const el = this.rootRef.current && this.rootRef.current.querySelector('[data-tuto="' + key + '"]');
      if (!el) { if (st.tutoBox) this.setState({ tutoBox: null }); return; }
      const r = el.getBoundingClientRect();
      const box = { key, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
      const o = st.tutoBox;
      if (!o || o.key !== key || ['x', 'y', 'w', 'h'].some((f) => Math.abs(o[f] - box[f]) > 1)) this.setState({ tutoBox: box });
    }

    // ---------- navigation ----------
    // Se déconnecter : ce téléphone oublie qui tu es et revient à la page d'entrée. Rien n'est effacé dans la base.
    logout() {
      if (this.state.notifOn) this.disableNotifs(true);
      try { localStorage.removeItem(App.LOCAL + 'me'); localStorage.removeItem(App.LOCAL + 'onboarded'); } catch (e) { /* rien */ }
      this.setState({ me: null, pick: null, fiche: null, prof: null, screen: 'onb', onbStep: 0, onbReturn: null, sheet: null, target: null });
    }
    go(screen, extra) { this.setState((s) => Object.assign({ prev: s.screen === 'onb' ? 'accueil' : s.screen, screen, sheet: null, target: null }, extra || {})); }
    // Feuilles et photo en grand : on joue l'animation de sortie avant de démonter.
    openSheet(sheet, target) { clearTimeout(this.sheetT); this.setState((s) => ({ sheet, target: target === undefined ? s.target : target, sheetOut: false })); }
    closeSheet() {
      if (!this.state.sheet) return;
      clearTimeout(this.sheetT);
      if (this.reduced) { this.setState({ sheet: null, target: null, sheetOut: false }); return; }
      this.setState({ sheetOut: true });
      this.sheetT = setTimeout(() => this.setState({ sheet: null, target: null, sheetOut: false }), 200);
    }
    closeLightbox() {
      if (!this.state.lightbox) return;
      clearTimeout(this.lbT);
      if (this.reduced) { this.setState({ lightbox: '', lightboxOut: false }); return; }
      this.setState({ lightboxOut: true });
      this.lbT = setTimeout(() => this.setState({ lightbox: '', lightboxOut: false }), 180);
    }
    syncDemo() {
      const on = this.state.screen === 'onb' && this.state.onbStep === 1;
      if (on && !this.demoT) this.demoT = setInterval(() => this.setState((s) => ({ demoStep: (s.demoStep + 1) % 4 })), 1500);
      if (!on && this.demoT) { clearInterval(this.demoT); this.demoT = null; }
    }
    copy(text, key) {
      const ok = () => { this.setState({ copied: key }); clearTimeout(this.copyT); this.copyT = setTimeout(() => this.setState({ copied: '' }), 2000); };
      const ko = () => this.flash('Copie impossible ici. Garde le doigt appuyé sur le texte.');
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, ko); else ko(); } catch (e) { ko(); }
    }
    isStandalone() { try { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; } catch (e) { return false; } }
    async install() {
      const evt = this.installEvt; if (!evt) return false;
      try { evt.prompt(); const c = await evt.userChoice; if (c && c.outcome === 'accepted') this.flash('Appli installée. Elle t’attend sur l’écran d’accueil.'); } catch (e) { /* déjà utilisée */ }
      this.installEvt = null; window.__qgInstall = null; this.forceUpdate(); return true;
    }

    // ---------- fiche et profil ----------
    loadFiche() {
      // Pas avant l'arrivée des données de la base : sinon on éditerait les valeurs par défaut.
      if (this.store.remote && !this.state.synced && !this.state.syncFailed) return;
      const p = this.meP(); if (!p) return;
      this.setState({
        fiche: { status: p.status, arriveDay: p.arriveDay || '', arriveTime: p.arriveTime || '', leaveDay: p.leaveDay || '', leaveTime: p.leaveTime || '', tags: (p.tags || []).slice() },
        prof: { badge: p.badge || '', from: p.from || '', photo: p.photo || '', photoPath: p.photoPath || '' }
      });
    }
    setFiche(patch) { this.setState((s) => ({ fiche: Object.assign({}, s.fiche, patch) })); }
    saveFiche(msg, extra) {
      const p = this.meP(), f = this.state.fiche; if (!p || !f) return;
      this.commit('people', this.state.people.map((x) => x.id !== p.id ? x : Object.assign({}, x, { status: f.status, arriveDay: f.arriveDay, arriveTime: f.arriveTime, leaveDay: f.leaveDay, leaveTime: f.leaveTime, tags: f.tags.slice() }, extra || {})), msg);
    }
    // Photo choisie à l'arrivée : enregistrée avec la fiche (un seul envoi), l'ancienne est retirée.
    photoPatch() {
      const p = this.meP(), pr = this.state.prof; if (!p || !pr) return null;
      if ((pr.photo || '') === (p.photo || '')) return null;
      if (p.photoPath && p.photoPath !== pr.photoPath) this.store.removePhotoFile({ path: p.photoPath });
      return { photo: pr.photo || '', photoPath: pr.photoPath || '' };
    }
    async onAvatar(file) {
      if (!file || !/^image\//.test(file.type)) return;
      this.setState({ busy: true }); this.flash('Envoi de ta photo…');
      try {
        const up = await this.store.uploadPhoto(this.uid('av'), await this.shrink(file, 480));
        this.setState((s) => ({ prof: Object.assign({}, s.prof, { photo: up.src, photoPath: up.path || '' }), busy: false }));
        this.flash('Photo prête. Pense à enregistrer.');
      } catch (e) { this.setState({ busy: false }); this.flash('L’envoi a échoué. Vérifie ta connexion.'); }
    }
    saveProfil() {
      const p = this.meP(), pr = this.state.prof; if (!p || !pr) return;
      if (p.photoPath && p.photoPath !== pr.photoPath) this.store.removePhotoFile({ path: p.photoPath });
      this.commit('people', this.state.people.map((x) => x.id !== p.id ? x : Object.assign({}, x, { badge: pr.badge.trim(), from: pr.from.trim(), photo: pr.photo, photoPath: pr.photoPath })), 'Profil mis à jour.');
      this.go('moi');
    }

    // ---------- publication ----------
    setPub(patch) { this.setState((s) => ({ pub: Object.assign({}, s.pub, patch, { error: '' }) })); }
    shrink(file, max) {
      return new Promise((res, rej) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => {
          const r = Math.min(1, (max || 1280) / Math.max(img.width, img.height));
          const c = document.createElement('canvas'); c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = rej; img.src = url;
      });
    }
    async publish() {
      const s = this.state, p = s.pub, me = s.me, now = Date.now();
      const names = s.people.filter((x) => x.status !== 'absent').map((x) => x.name);
      const fail = (error) => this.setState({ pub: Object.assign({}, p, { error }) });
      if (p.type === 'photo') {
        if (!p.files.length) return fail('Choisis au moins une photo ou une vidéo.');
        const id = this.uid('ph'), n = p.files.length, media = []; let failed = 0, why = '';
        const say = (text) => this.setState({ upText: text });
        this.setState({ busy: true }); say('Envoi…');
        const sleep = p.files.some((f) => f.video) ? await QM.stayAwake() : () => {};
        for (let i = 0; i < n; i++) {
          const f = p.files[i], pre = n > 1 ? (i + 1) + '/' + n + ' · ' : '', key = id + '-' + (i + 1);
          try {
            if (f.video) {
              say(pre + 'Préparation de la vidéo…');
              const v = await QM.prepareVideo(f.file, (pct) => say(pre + 'Préparation de la vidéo ' + pct + ' %'));
              say(pre + 'Envoi de la vidéo…');
              const up = await this.store.uploadVideo(key, v.blob, v.type, v.ext, (pct) => say(pre + 'Envoi de la vidéo ' + pct + ' %'));
              const po = await this.store.uploadPhoto(key + '-apercu', v.poster);
              media.push({ type: 'video', src: up.src, path: up.path || '', poster: po.src, posterPath: po.path || '', w: v.w, h: v.h, dur: v.dur });
            } else {
              say(pre + 'Envoi de la photo…');
              const up = await this.store.uploadPhoto(key, await this.shrink(f.file, QM.PHOTO_SIDE));
              media.push({ type: 'image', src: up.src, path: up.path || '' });
            }
          } catch (e) { failed++; why = (e && e.say) || why; }
        }
        sleep();
        this.setState({ busy: false, upText: '' });
        if (!media.length) return fail(why || 'L’envoi a échoué. Vérifie ta connexion et réessaie.');
        p.files.forEach((f) => { try { URL.revokeObjectURL(f.url); } catch (e) { /* rien */ } });
        // src et path : première image, pour un téléphone resté sur l'ancienne version.
        const first = media[0], cover = first.type === 'video' ? { src: first.poster, path: first.posterPath } : { src: first.src, path: first.path };
        this.commit('photos', [Object.assign({ id, by: me, at: Date.now(), caption: p.caption.trim(), place: p.place.trim(), likes: [], media }, cover)].concat(this.state.photos)).then((ok) => ok && this.notify('photos', [id]));
        const done = QL.mediaLabel(media);
        return this.finishPub(failed ? 'Publié, mais ' + failed + ' fichier' + (failed > 1 ? 's n’ont' : ' n’a') + ' pas pu partir. ' + why : 'C’est en ligne : ' + done + '.');
      }
      if (p.type === 'quote') {
        const text = p.text.trim().replace(/^[«"\s]+|[»"\s]+$/g, '');
        if (!text) return fail('Il manque la phrase culte.');
        const qid = this.uid('q');
        this.commit('quotes', s.quotes.concat({ id: qid, text, author: p.author || me, by: me, moment: p.moment.trim() || 'Quelque part pendant le week-end', likes: [], at: now }));
        this.lastCommit.then((ok) => ok && this.notify('quotes', [qid]));
        return this.finishPub('Affichée au mur.');
      }
      if (p.type === 'expense') {
        // Parts en centimes : égales par défaut, les montants tapés restent fixes et le reste se
        // répartit. « for » garde la liste des personnes (lue par l'ancienne version) ; « shares »
        // n'est enregistré que si une part a été ajustée.
        const sp = QL.split(p.amount, p.forWho || names, p.custom, this.expenseNames(p));
        if (!p.label.trim()) return fail('Dis-nous pour quoi, sinon c’est louche.');
        const err = QL.splitError(sp, (n) => this.eur(n)); if (err) return fail(err);
        const shares = QL.sharesOf(sp);
        const data = { label: p.label.trim(), amount: sp.A / 100, payer: p.payer || me, for: sp.inc.slice() };
        if (p.editId) {
          const old = s.expenses.find((x) => x.id === p.editId);
          if (!old) return fail('Cette dépense a été supprimée entre-temps.');
          const next = Object.assign({}, old, data); if (shares) next.shares = shares; else delete next.shares;
          this.commit('expenses', s.expenses.map((x) => x.id === p.editId ? next : x));
          return this.finishPub('Dépense modifiée. Les comptes sont à jour.');
        }
        const eid = this.uid('e');
        this.commit('expenses', [Object.assign({ id: eid }, data, shares ? { shares } : {}, { at: now })].concat(s.expenses));
        this.lastCommit.then((ok) => ok && this.notify('expenses', [eid]));
        return this.finishPub('Dépense ajoutée. Les comptes sont à jour.');
      }
      if (!p.idea.trim()) return fail('Il manque ton idée.');
      if (!QL.timeOk(p.itime)) return fail('Il manque l’heure.');
      const iday = p.iday || this.progDay();
      this.commit('events', s.events.concat({ id: this.uid('ev'), day: iday, time: p.itime, title: p.idea.trim(), kind: 'idea', by: me, going: [], votes: [me], seen: [], createdAt: now }));
      this.setState({ day: iday });
      return this.finishPub('Idée ajoutée. Elle s’ouvrira chez les autres à leur prochaine visite.');
    }
    // Retour à l'écran d'où l'on vient (Tricount pour une dépense, Programme pour une idée), sinon au fil.
    finishPub(msg) {
      const back = this.state.prev === 'tricount' || this.state.prev === 'programme' ? this.state.prev : 'accueil';
      this.setState({ screen: back, tab: 'tout', search: '', pub: Object.assign({}, App.EMPTY_PUB) }); this.flash(msg);
    }

    // ---------- suppression ----------
    targetInfo() {
      const t = this.state.target; if (!t) return null;
      if (t.kind === 'expense') { const e = this.state.expenses.find((x) => x.id === t.id); return e ? { kind: 'expense', item: e } : null; }
      if (t.kind === 'quote') { const q = this.state.quotes.find((x) => x.id === t.id); return q ? { kind: 'quote', item: q } : null; }
      if (t.kind === 'photo') { const ph = this.posts().find((x) => x.ids.includes(t.id)); return ph ? { kind: 'photo', item: ph } : null; }
      if (t.kind === 'spot') { const sp = this.state.spots.find((x) => x.id === t.id); return sp ? { kind: 'spot', item: sp } : null; }
      if (t.kind === 'payment') { const r = (this.state.payments || []).find((x) => x.id === t.id); return r ? { kind: 'payment', item: r } : null; }
      return null;
    }
    doDelete() {
      const info = this.targetInfo(); if (!info) return this.closeSheet();
      const id = info.item.id;
      if (info.kind === 'photo') { const p = info.item; this.commit('photos', this.state.photos.filter((x) => !p.ids.includes(x.id)), (p.media.length > 1 ? 'Post supprimé.' : p.media[0] && p.media[0].type === 'video' ? 'Vidéo supprimée.' : 'Photo supprimée.') + ' Personne n’a rien vu.'); this.store.removeFiles(QL.mediaPaths(p.media)); }
      if (info.kind === 'quote') this.commit('quotes', this.state.quotes.filter((x) => x.id !== id), 'Dinguerie effacée. Personne n’a rien dit.');
      if (info.kind === 'expense') this.commit('expenses', this.state.expenses.filter((x) => x.id !== id), 'Dépense supprimée.');
      if (info.kind === 'payment') this.commit('payments', (this.state.payments || []).filter((x) => x.id !== id), 'Remboursement annulé. La dette revient dans les comptes.');
      if (info.kind === 'spot') { this.commit('spots', this.state.spots.filter((x) => x.id !== id), 'Adresse retirée.'); this.setState({ selected: 'home' }); }
      this.closeSheet();
    }

    // ---------- photos et vidéos ----------
    // Posts du fil, recalculés seulement quand les photos changent.
    posts() {
      if (this.postsOf !== this.state.photos) { this.postsOf = this.state.photos; this.postsList = QL.photoPosts(this.state.photos); }
      return this.postsList;
    }
    likePost(post) {
      const me = this.state.me; if (!me) return;
      const on = !post.likes.includes(me);
      this.commit('photos', this.state.photos.map((x) => !post.ids.includes(x.id) || (on && x.id !== post.id) ? x : Object.assign({}, x, { likes: QL.setMember(x.likes, me, on) })));
    }
    openMedia(post, i) { this.setState({ lightbox: { media: post.media, by: post.by, start: i || 0 }, lightboxOut: false, sheet: null, target: null, sheetOut: false }); }
    // Menu « trois points » d'un post : il porte sur la photo affichée quand on l'ouvre.
    openPostMenu(post) {
      const i = Math.min((this.shown && this.shown[post.id]) || 0, post.media.length - 1);
      this.setState({ saving: '', saveReady: '' });
      this.openSheet('actions', { kind: 'photo', id: post.id, i });
      // iPhone : la photo est préparée d'avance, pour que la feuille de partage s'ouvre du premier coup.
      const m = post.media[i];
      if (this.isIOS && m && m.type !== 'video') QM.fetchFile(this.saveItem(m, post.by, i)).catch(() => {});
    }
    saveItem(m, by, i) {
      const video = m.type === 'video', tag = String(m.path || m.src).split('/').pop().replace(/\.\w+$/, '').slice(-6);
      return { src: m.src, name: 'Le-QG_' + (by || 'photo') + '_' + (i + 1) + '-' + tag + (video ? (/\.(mov|webm)$/.exec(m.src) || ['.mp4'])[0] : '.jpg') };
    }
    // which : 'one' (la photo affichée) ou 'all' (tout le post).
    async savePost(post, i, which) {
      if (this.state.saving) return;
      const list = which === 'all' ? post.media.map((m, j) => this.saveItem(m, post.by, j)) : [this.saveItem(post.media[i], post.by, i)];
      this.setState({ saving: which, saveReady: '' });
      let r = '';
      try { r = await QM.save(list, this.isIOS); } catch (e) { this.flash('Téléchargement impossible. Vérifie ta connexion.'); }
      this.setState({ saving: '', saveReady: r === 'again' ? which : '' });
      if (r === 'ok') this.flash(list.length > 1 ? list.length + ' fichiers enregistrés dans tes téléchargements.' : 'C’est enregistré dans tes téléchargements.');
      if (r === 'ok' || r === 'shared') this.closeSheet();
    }

    // ---------- likes, votes, créneaux ----------
    toggleIn(kind, id, field) {
      const me = this.state.me; if (!me) return;
      this.commit(kind, this.state[kind].map((x) => x.id !== id ? x : Object.assign({}, x, { [field]: (x[field] || []).includes(me) ? (x[field] || []).filter((n) => n !== me) : (x[field] || []).concat(me) })));
    }
    // ---------- programme : créneaux calés et idées à voter (type « events ») ----------
    // Les créneaux (proposals) et idées (ideas) de la v1 deviennent des événements, une seule fois
    // (identifiants fixes legacy-…, marqueur info « migration-programme »). Les anciennes lignes
    // restent dans la base, en lecture seule : rien n'est perdu, et un téléphone resté sur
    // l'ancienne version peut encore en ajouter, elles sont reprises au chargement suivant.
    async migrateProgramme() {
      if (this.migrating) return;
      this.migrating = true;
      try {
        // On lit la base chargée (store), pas l'état de l'écran : juste après le chargement,
        // celui-ci contient encore les valeurs par défaut (idées sans votes).
        const S0 = (k) => this.store.snapshot(k), mark = S0('info').find((x) => x.id === 'migration-programme');
        const { puts, marks } = QL.migrateProgram({ proposals: S0('proposals'), ideas: S0('ideas'), events: S0('events'), done: (mark && mark.done) || [], days: this.dayList().map((d) => d.key) });
        if (!marks.length) return;
        if (puts.length) await this.store.addIfMissing('events', puts);
        if (!mark) await this.store.addIfMissing('info', [{ id: 'migration-programme', done: [] }]);
        await this.store.patch('info', 'migration-programme', (d) => Object.assign({}, d, { done: QL.uniq((d.done || []).concat(marks)) }));
        this.setState({ events: this.store.snapshot('events'), info: this.store.snapshot('info') });
      } catch (e) { /* on réessaiera au prochain chargement */ } finally { this.migrating = false; }
    }
    progDay() {
      const days = this.dayList(), today = this.dayKey(new Date(this.state.now)), d = this.state.day;
      return d && days.some((x) => x.key === d) ? d : days.some((x) => x.key === today) ? today : days[0].key;
    }
    // Heure de début d'un événement (décembre : heure de Paris = UTC+1).
    evTime(e) { const t = Date.parse(e.day + 'T' + (e.time || '00:00') + ':00+01:00'); return isFinite(t) ? t : 0; }
    evIcon(title) {
      const x = String(title || '').toLowerCase();
      if (/raclette|fondue|resto|déj|dîner|diner|manger|brunch|repas|tartiflette/.test(x)) return 'pot';
      if (/bar|vin|bière|biere|apéro|apero|soirée|soiree|verre/.test(x)) return 'cup';
      if (/ski|luge|semnoz|clusaz|neige|raquette|montagne/.test(x)) return 'mountain';
      if (/course|marché|marche|sac|valise/.test(x)) return 'bag';
      if (/balade|vieille ville|canal|pont|visite|château|chateau|lac/.test(x)) return 'walk';
      return 'clock';
    }
    listJoin(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1]; }
    de(n) { return /^[aeiouyéèêh]/i.test(n) ? 'd’' + n : 'de ' + n; }
    openEvent(e, kind) {
      const d = e ? { id: e.id, title: e.title, day: e.day, time: e.time, kind: e.kind } : { id: null, title: '', day: this.progDay(), time: '', kind: kind || 'plan' };
      this.setState({ evDraft: d, evError: '', evConfirm: false });
      this.openSheet('event', null);
    }
    setEv(patch) { this.setState((s) => ({ evDraft: Object.assign({}, s.evDraft, patch), evError: '', evConfirm: false })); }
    // Votes, « j'y vais » et « vu » : écriture locale immédiate, puis la base relit la ligne avant d'écrire.
    async patchEvent(id, fn) {
      try { const list = await this.store.patch('events', id, fn); if (list) this.setState({ events: list }); }
      catch (e) { this.flash('Pas réussi à enregistrer. Vérifie ta connexion et réessaie.'); this.setState({ events: this.store.snapshot('events') }); }
    }
    toggleEvent(e) {
      const me = this.state.me; if (!me) return;
      const plan = e.kind === 'plan', field = plan ? 'going' : 'votes', on = !(e[field] || []).includes(me);
      const fn = (x) => Object.assign({}, x, { [field]: QL.setMember(x[field], me, on) }, plan ? {} : { seen: QL.setMember(x.seen, me, true) });
      this.setState((s) => ({ events: s.events.map((x) => x.id === e.id ? fn(x) : x) }));
      this.patchEvent(e.id, fn);
    }
    saveEvent() {
      const st = this.state, d = st.evDraft, me = st.me; if (!d) return;
      const title = d.title.trim();
      if (!title) return this.setState({ evError: 'Il manque le quoi.' });
      if (!QL.timeOk(d.time)) return this.setState({ evError: 'Il manque l’heure.' });
      if (d.id) {
        const fn = (e) => {
          const was = e.kind === 'idea' ? (e.votes || []) : (e.going || []);
          return Object.assign({}, e, { title, day: d.day, time: d.time, kind: d.kind,
            going: d.kind === 'plan' && e.kind !== 'plan' ? was.slice() : (e.going || []),
            votes: d.kind === 'idea' && e.kind !== 'idea' ? was.slice() : (e.votes || []) });
        };
        this.setState((s) => ({ events: s.events.map((e) => e.id === d.id ? fn(e) : e), day: d.day }));
        this.patchEvent(d.id, fn);
        this.flash('Programme mis à jour.');
      } else {
        const idea = d.kind === 'idea';
        const ev = { id: this.uid('ev'), day: d.day, time: d.time, title, kind: d.kind, by: me, going: idea ? [] : [me], votes: idea ? [me] : [], seen: [], createdAt: Date.now() };
        this.commit('events', st.events.concat(ev), idea ? 'Idée ajoutée. Elle s’ouvrira chez les autres à leur prochaine visite.' : 'Ajouté au programme.');
        this.setState({ day: d.day });
      }
      this.closeSheet();
    }
    removeEvent() {
      const d = this.state.evDraft; if (!d || !d.id) return;
      if (!this.state.evConfirm) return this.setState({ evConfirm: true });
      this.commit('events', this.state.events.filter((e) => e.id !== d.id), 'Retiré du programme.');
      this.closeSheet();
    }

    // ---------- nouvelles idées : elles s'ouvrent chez les autres à leur prochaine visite ----------
    pendingIds() { return this.state.me ? QL.pendingIdeas(this.state.events, this.state.me) : []; }
    maybePop() {
      const st = this.state;
      if (this.popTried || !this.progReady || !st.me || st.tuto != null || st.anim || st.sheet || (st.pop && st.pop.open) || this.phase() === 'fini' || !['accueil', 'programme'].includes(st.screen)) return;
      this.popTried = true;
      this.openPop();
    }
    openPop() { const q = this.pendingIds(); if (q.length) this.setState({ pop: { open: true, queue: q, i: 0, hot: 0 } }); }
    answerPop(hot) {
      const pp = this.state.pop, me = this.state.me; if (!pp || !me) return;
      const id = pp.queue[pp.i]; if (!id) return;
      const fn = (d) => QL.answerIdea(d, me, hot);
      this.setState((s) => ({ events: s.events.map((e) => e.id === id ? fn(e) : e), pop: Object.assign({}, s.pop, { i: s.pop.i + 1, hot: s.pop.hot + (hot ? 1 : 0) }) }));
      this.patchEvent(id, fn);
    }
    closePop(toProg) {
      const pp = this.state.pop; if (!pp) return;
      const first = toProg ? this.state.events.find((e) => e.id === pp.queue[0]) : null;
      this.setState(Object.assign({ pop: Object.assign({}, pp, { open: false }) }, toProg ? { screen: 'programme', prev: this.state.screen, day: first ? first.day : this.state.day } : {}));
    }

    // ---------- carte (MapLibre + OpenFreeMap, sans clé) ----------
    // Spots : la liste choisie pour le week-end (QGLogic.spotSources) plus les adresses ajoutées
    // par la bande. Les catégories de la v1 sont ramenées aux nouvelles.
    spotCat(k) { return { balade: 'voir', vues: 'voir', restos: 'manger', bars: 'manger' }[k] || k; }
    allSpots() { return QL.spotSources.static().concat((this.state.spots || []).map((x) => Object.assign({}, x, { cat: this.spotCat(x.cat) }))); }
    catOf(k) { return QL.CATS.find((c) => c[0] === k) || null; }
    spotColor(x) { return x.id === 'home' ? '#151a3b' : x.by ? '#ff4f8b' : ((this.catOf(x.cat) || [0, 0, '#3f51e6'])[2]); }
    // Le QG : 12 rue des Jardins (coordonnées fixes). Toutes les distances partent d'ici.
    home() { const a = this.infoRow().address; return { id: 'home', cat: 'home', name: 'Le QG', lat: QL.QG.lat, lng: QL.QG.lng, addr: a, desc: a.split(',')[0] + '. Tous les temps de trajet partent d’ici.' }; }
    travel(x) { return x.id === 'home' ? 'Point zéro' : QL.spotTime(x).label; }
    // Zoom Quartier (le QG et ce qui est à pied) ou Région (tous les spots affichés).
    fitMap() {
      const ML = window.maplibregl; if (!this.map || !ML) return;
      try {
        const st = this.state, vis = this.allSpots().filter((x) => st.cat === 'all' || x.cat === st.cat);
        const near = vis.filter((x) => QL.distKm(x) <= QL.NEAR_KM);
        const pts = (st.mapZoom === 'near' && near.length ? near : vis).concat(this.home());
        const b = new ML.LngLatBounds(); pts.forEach((x) => b.extend([x.lng, x.lat]));
        this.map.fitBounds(b, { padding: { top: 60, bottom: 56, left: 36, right: 56 }, maxZoom: 15, duration: this.reduced ? 0 : 600 });
      } catch (e) { /* rien */ }
    }
    async geocode(q) {
      const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=fr&countrycodes=fr&viewbox=5.9,46.1,6.6,45.6&bounded=1&q=' + encodeURIComponent(q);
      const r = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json(); if (!j || !j.length) return null;
      const lat = +j[0].lat, lng = +j[0].lon;
      return isFinite(lat) && isFinite(lng) ? { lat, lng } : null;
    }
    waitMap(n) {
      clearTimeout(this.mapT);
      if (window.maplibregl && this.mapRef.current) return this.initMap();
      if (n < 80) this.mapT = setTimeout(() => this.waitMap(n + 1), 150);
    }
    initMap() {
      const ML = window.maplibregl; if (this.map) return;
      try {
        this.map = new ML.Map({ container: this.mapRef.current, style: this.styleUrl(), center: [QL.QG.lng, QL.QG.lat], zoom: 14, attributionControl: false, cooperativeGestures: true, dragRotate: false, pitchWithRotate: false, touchPitch: false, locale: { 'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts pour bouger la carte', 'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + molette pour zoomer', 'NavigationControl.ZoomIn': 'Zoomer', 'NavigationControl.ZoomOut': 'Dézoomer' } });
        this.curStyle = this.styleUrl();
        this.map.addControl(new ML.NavigationControl({ showCompass: false }), 'top-right');
        this.map.addControl(new ML.AttributionControl({ compact: true }), 'bottom-right');
        this.map.on('error', () => { if (this.styleFallback) return; this.styleFallback = true; try { this.map.setStyle(this.styleUrl()); } catch (x) { /* rien */ } });
        this.map.on('click', (e) => { if (this.state.placing && e && e.lngLat) this.addSpotAt({ lat: e.lngLat.lat, lng: e.lngLat.lng }); });
        this.marks = [];
        const reveal = () => { if (this.mapRef.current) this.mapRef.current.style.opacity = '1'; };
        // Crédits de la carte repliés (bouton « i ») pour ne pas cacher le QG.
        const fold = () => { try { const el = this.mapRef.current && this.mapRef.current.querySelector('.maplibregl-ctrl-attrib'); if (el) el.classList.remove('maplibregl-compact-show'); } catch (x) { /* rien */ } };
        this.map.on('load', () => { reveal(); this.fitMap(); setTimeout(fold, 50); }); setTimeout(reveal, 1500);
        this.drawMarkers();
        setTimeout(() => this.map && this.map.resize(), 300);
      } catch (e) { /* la carte ne doit jamais faire tomber l'appli */ }
    }
    styleUrl() { return this.styleFallback ? 'https://tiles.openfreemap.org/styles/liberty' : this.state.dark ? 'https://tiles.openfreemap.org/styles/fiord' : 'https://tiles.openfreemap.org/styles/positron'; }
    styleMap() { try { const u = this.styleUrl(); if (this.map && u !== this.curStyle) { this.curStyle = u; this.map.setStyle(u); } } catch (e) { /* rien */ } }
    drawMarkers() {
      const ML = window.maplibregl; if (!this.map || !ML) return;
      try {
        (this.marks || []).forEach((m) => m.remove()); this.marks = [];
        const list = [this.home()].concat(this.allSpots().filter((s) => this.state.cat === 'all' || s.cat === this.state.cat));
        list.forEach((s) => {
          if (!isFinite(s.lat) || !isFinite(s.lng)) return;
          const sel = s.id === this.state.selected, home = s.id === 'home', size = sel ? 28 : home ? 24 : 20;
          const color = this.spotColor(s);
          const el = document.createElement('div');
          el.style.cssText = 'width:' + size + 'px;height:' + size + 'px;border-radius:' + (home ? '8px' : '50% 50% 50% 4px') + ';transform:' + (home ? 'none' : 'rotate(-45deg)') + ';background:' + color + ';border:3px solid #ffffff;box-shadow:0 6px 14px rgba(21,26,59,.3)' + (sel ? ',0 0 0 6px rgba(63,81,230,.3)' : '') + ';cursor:pointer;z-index:' + (sel ? 3 : home ? 2 : 1);
          el.setAttribute('role', 'button'); el.setAttribute('aria-label', s.name); el.title = s.name;
          el.addEventListener('click', (ev) => { ev.stopPropagation(); this.setState({ selected: s.id }); });
          this.marks.push(new ML.Marker({ element: el, anchor: 'center' }).setLngLat([s.lng, s.lat]).addTo(this.map));
        });
      } catch (e) { /* rien */ }
    }
    panTo(s) { try { if (this.map && s) this.map.easeTo({ center: [s.lng, s.lat], duration: 500 }); } catch (e) { /* rien */ } }
    async submitSpot() {
      const d = this.state.sDraft, name = d.name.trim();
      if (!name) return this.flash('Il manque le nom du lieu.');
      this.setState({ sBusy: true });
      let pos = null;
      try { pos = await this.geocode(d.addr.trim() || name + ', Annecy'); } catch (e) { pos = null; }
      if (pos) this.addSpotAt(pos);
      else { this.setState({ placing: true, sBusy: false }); this.flash('Adresse introuvable. Touche la carte pour placer le point.'); }
    }
    addSpotAt(pos) {
      const d = this.state.sDraft;
      const s = { id: this.uid('u'), cat: d.cat, name: d.name.trim() || 'Spot mystère', desc: d.desc.trim() || 'Ajouté sans commentaire. C’est louche, donc sûrement bien.', lat: pos.lat, lng: pos.lng, by: this.state.me || 'Quelqu’un' };
      this.commit('spots', (this.state.spots || []).concat(s), s.name + ' ajouté à la carte.');
      this.setState({ sDraft: App.EMPTY_SPOT, sOpen: false, placing: false, sBusy: false, selected: s.id, cat: 'all' });
      setTimeout(() => this.panTo(s), 60);
    }

    // ---------- infos du QG (partagées, modifiables par l'orga) ----------
    infoRow() {
      const r = (this.state.info || []).find((x) => x.id === 'qg') || {};
      return { id: 'qg', address: r.address || App.ADDRESS.replace(', France', ''), wifiName: r.wifiName || '', wifiPass: r.wifiPass || '', waLink: r.waLink || '' };
    }
    saveInfos() {
      const d = this.state.infosDraft; if (!d) return;
      const wa = String(d.waLink || '').trim();
      if (wa && !QL.waLinkOk(wa)) return this.flash('Le lien doit commencer par https://chat.whatsapp.com/ ou https://wa.me/');
      const cur = (this.state.info || []).find((x) => x.id === 'qg') || {};
      const rest = (this.state.info || []).filter((x) => x.id !== 'qg');
      this.commit('info', rest.concat(Object.assign({}, cur, { id: 'qg', address: d.address.trim(), wifiName: d.wifiName.trim(), wifiPass: d.wifiPass.trim(), waLink: wa })), 'Infos du QG mises à jour pour toute la bande.');
      this.setState({ infosEdit: false, infosDraft: null });
    }

    // ---------- notification « propose tes idées » (orga) ----------
    // Une seule fois en tout. Envoi immédiat (fonction notify) ou planifié pendant le week-end
    // (fonction annonce-idees, qui passe tous les quarts d'heure du 11 au 14 décembre).
    annonceRow() { return (this.state.info || []).find((x) => x.id === 'annonce-idees') || { id: 'annonce-idees', status: 'none' }; }
    annWhenLabel(ms) { return this.fd(new Date(ms), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    saveAnnonce(patch) {
      const rest = (this.state.info || []).filter((x) => x.id !== 'annonce-idees');
      return this.commit('info', rest.concat(Object.assign({}, this.annonceRow(), patch, { id: 'annonce-idees', by: this.state.me || '' })));
    }
    planAnnonce() {
      const at = Date.parse(this.state.annWhen + ':00+01:00');
      if (!QL.annonceTimeOk(at)) return this.setState({ annError: 'Choisis un moment pendant le week-end : du vendredi 11 à 8 h au lundi 14 à 20 h.' });
      if (at < Date.now()) return this.setState({ annError: 'Ce moment est déjà passé.' });
      this.saveAnnonce({ status: 'planned', at });
      this.flash('Notification planifiée. Elle partira dans le quart d’heure qui suit.');
      this.closeSheet();
    }
    async sendAnnonce() {
      if (!this.state.annConfirm) return this.setState({ annConfirm: true });
      if (!this.store.remote) { this.setState({ annConfirm: false }); this.flash('Mode test : rien n’est envoyé.'); return this.closeSheet(); }
      this.setState({ busy: true });
      try {
        const r = await fetch('/.netlify/functions/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'annonce', id: 'idees', by: this.state.me }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || 'envoi');
        this.flash(j.skipped ? 'Déjà envoyée : elle ne part qu’une fois.' : 'Envoyée à ' + (j.sent || 0) + ' téléphone' + ((j.sent || 0) > 1 ? 's' : '') + '.');
        this.closeSheet();
      } catch (e) { this.flash('Envoi impossible pour l’instant. Réessaie dans un moment.'); }
      this.setState({ busy: false, annConfirm: false });
    }

    // ---------- notifications ----------
    pushSupported() { return !!(CFG.vapidPublicKey && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); }
    // Demande l'autorisation (doit partir directement du toucher), puis abonne ce téléphone dans la base.
    async enableNotifs(silent) {
      if (!this.pushSupported()) {
        this.save('notifOn', false); this.setState({ notifOn: false });
        this.flash(this.isIOS && !this.isStandalone() ? 'Sur iPhone, installe d’abord l’appli sur l’écran d’accueil, puis active les notifications depuis l’appli.' : 'Ce navigateur ne gère pas les notifications.');
        return false;
      }
      let ok = false;
      try { ok = (await Notification.requestPermission()) === 'granted'; } catch (e) { ok = false; }
      if (ok) ok = await this.syncPush();
      this.save('notifOn', ok); this.setState({ notifOn: ok });
      if (!silent || !ok) this.flash(ok ? 'Notifications activées sur ce téléphone. 5 max par jour.' : (typeof Notification !== 'undefined' && Notification.permission === 'denied' ? 'Notifications refusées. Tu peux les autoriser dans les réglages du téléphone.' : 'Activation impossible pour l’instant. Réessaie dans Moi.'));
      return ok;
    }
    // Abonne (ou réabonne) ce téléphone au nom de la personne connectée.
    async syncPush() {
      if (!this.pushSupported() || !this.store.remote || !this.state.me) return false;
      try {
        const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((res, rej) => setTimeout(() => rej(new Error('sw')), 8000))]);
        let sub = await reg.pushManager.getSubscription();
        if (!sub) {
          const raw = atob(CFG.vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - CFG.vapidPublicKey.length % 4) % 4));
          const key = Uint8Array.from(raw, (c) => c.charCodeAt(0));
          sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
        }
        const { error } = await this.store.sb.rpc('qg_push_register', { p_endpoint: sub.endpoint, p_person: this.state.me, p_sub: sub.toJSON() });
        return !error;
      } catch (e) { return false; }
    }
    async disableNotifs(silent) {
      this.save('notifOn', false); this.setState({ notifOn: false });
      if (!silent) this.flash('Notifications coupées.');
      try {
        if (!this.pushSupported()) return;
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg && await reg.pushManager.getSubscription();
        if (sub) { if (this.store.remote) await this.store.sb.rpc('qg_push_unregister', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); }
      } catch (e) { /* rien */ }
    }
    // Prévient la bande d'une nouvelle publication (la fonction Netlify relit tout dans la base).
    notify(kind, ids) {
      if (!this.store.remote || !ids || !ids.length) return;
      try { fetch('/.netlify/functions/notify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, ids }), keepalive: true }).catch(() => {}); } catch (e) { /* rien */ }
    }

    // ---------- thème ----------
    theme() {
      const dark = this.state.dark, live = this.phase() === 'live';
      const L = { bg: '#ffffff', bg2: '#eef3fd', card: '#ffffff', line: '#e3e9f7', ink: '#151a3b', ink2: '#5f6787', ink3: '#8b93b5', pri: '#3f51e6', pritext: '#3f51e6', prisoft: '#e7eefc', acc: '#ff4f8b', acctext: '#c81e5c', accsoft: '#ffe8f0', shadow: 'rgba(63,81,230,.10)' };
      const D = { bg: '#0f1330', bg2: '#1b2150', card: '#171c45', line: '#2a3166', ink: '#f1f3ff', ink2: '#aab1d8', ink3: '#7880ad', pri: '#5563f0', pritext: '#9aa5ff', prisoft: '#252d6e', acc: '#ff6b9e', acctext: '#ff9cc0', accsoft: '#3b2147', shadow: 'rgba(0,0,0,.35)' };
      const b = dark ? D : L;
      return Object.assign({}, b, {
        app: live ? (dark ? '#1a2690' : '#2f43d6') : b.bg,
        heroink: live ? '#ffffff' : b.ink, heroink2: live ? '#dfe3ff' : b.ink2, herosoft: live ? 'rgba(255,255,255,.16)' : b.bg2,
        sheetr: live ? '32px' : '0px', sheetpad: live ? '24px' : '0px',
        navbg: dark ? (live ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.10)') : live ? 'rgba(255,255,255,.90)' : 'rgba(255,255,255,.55)',
        navbd: dark ? (live ? 'rgba(255,255,255,.38)' : 'rgba(255,255,255,.22)') : live ? '#e3e9f7' : 'rgba(255,255,255,.85)',
        navink: dark ? (live ? '#d7dcff' : '#aab1d8') : '#5f6787', navon: dark ? '#ffffff' : '#3f51e6',
        tileBg: live ? '#ffffff' : '#3f51e6', tileFg: live ? '#2f43d6' : '#ffffff',
        tileSoftBg: live ? 'rgba(255,255,255,.18)' : b.accsoft, tileSoftFg: live ? '#ffffff' : b.acc
      });
    }

    // =========================================================================================
    // RENDU
    // =========================================================================================
    render() {
      const st = this.state, t = this.theme(), phase = this.phase();
      const vars = Object.entries({ app: t.app, bg: t.bg, bg2: t.bg2, card: t.card, line: t.line, ink: t.ink, ink2: t.ink2, ink3: t.ink3, pri: t.pri, pritext: t.pritext, prisoft: t.prisoft, acc: t.acc, acctext: t.acctext, accsoft: t.accsoft, heroink: t.heroink, heroink2: t.heroink2, herosoft: t.herosoft, sheetr: t.sheetr, sheetpad: t.sheetpad, navbg: t.navbg, navbd: t.navbd, navink: t.navink, navon: t.navon, shadow: t.shadow }).map(([k, v]) => '--' + k + ':' + v).join(';');
      const showNav = ['accueil', 'programme', 'tricount', 'moi', 'playlist', 'carte', 'roue'].concat(st.santa.step === 'recap' ? ['santa'] : []).includes(st.screen) && !st.anim;
      const screens = { onb: () => this.renderOnb(t), accueil: () => this.renderAccueil(t, phase), programme: () => this.renderProgramme(t), publier: () => this.renderPublier(t), tricount: () => this.renderTricount(t), moi: () => this.renderMoi(t, phase), profil: () => this.renderProfil(t), playlist: () => this.renderPlaylist(t), carte: () => this.renderCarte(t), roue: () => this.renderRoue(t), santa: () => this.renderSanta(t) };
      const push = st.screen === 'onb' || ['publier', 'profil', 'playlist', 'carte', 'roue', 'santa'].includes(st.screen);
      return html`<div ref=${this.rootRef} className="qg-app" style=${'position:relative;max-width:480px;margin:0 auto;min-height:100svh;background:var(--app);color:var(--ink);font-family:\'Plus Jakarta Sans\',system-ui,sans-serif;transition:background .6s ease;' + vars}>
        ${this.renderSyncBanner()}
        <div key=${st.screen === 'onb' ? 'onb' + st.onbStep : st.screen} className=${'qg-screen' + (push ? ' qg-screen--push' : '')} style=${'padding-bottom:' + (showNav ? 'calc(120px + env(safe-area-inset-bottom))' : '0px')}>${(screens[st.screen] || screens.accueil)()}</div>
        ${showNav && this.renderNav()}
        ${this.renderSheet(t)}
        ${this.renderTuto()}
        ${this.renderPop()}
        ${st.lightbox && html`<div role="dialog" aria-modal="true" aria-label="En grand" className=${st.lightboxOut ? 'qg-backdrop qg-backdrop--out' : 'qg-backdrop'} style="position:fixed;inset:0;z-index:1200;background:rgba(10,12,30,.96)">
          <${Media} full=${true} media=${st.lightbox.media} by=${st.lightbox.by} start=${st.lightbox.start} reduced=${this.reduced} onClose=${() => this.closeLightbox()} />
        </div>`}
        ${this.renderAnim()}
        ${st.toast && html`<div role="status" style="position:fixed;left:20px;right:20px;bottom:calc(112px + env(safe-area-inset-bottom));z-index:1300;display:flex;justify-content:center;pointer-events:none"><span key=${st.toast} className=${st.toastOut ? 'qg-toast qg-toast--out' : 'qg-toast'} style="max-width:440px;padding:12px 18px;border-radius:999px;background:#151a3b;color:#ffffff;font-size:14px;font-weight:700;text-align:center;box-shadow:0 12px 30px rgba(21,26,59,.3)">${st.toast}</span></div>`}
      </div>`;
    }

    renderSyncBanner() {
      const remote = this.store.remote;
      if (remote && !this.state.syncFailed) return null;
      const text = remote ? 'Connexion à la base impossible : ce que tu modifies n’est pas partagé.' : 'Mode test : ce que tu remplis reste sur ce téléphone.';
      return html`<div role="status" style="position:sticky;top:0;z-index:1001;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;background:#ff4f8b;color:#1b0d04;font-weight:700;font-size:13px;line-height:1.35;text-align:center">
        <span>${text}</span>
        ${remote && html`<button onClick=${() => this.syncStore()} style="min-height:34px;padding:0 12px;border-radius:999px;border:1.5px solid #1b0d04;background:transparent;color:#1b0d04;font-weight:700;font-size:13px;cursor:pointer">Réessayer</button>`}
      </div>`;
    }

    renderNav() {
      const cur = this.state.screen;
      const item = (key, label, icon) => {
        const on = cur === key || (key === 'moi' && ['playlist', 'carte', 'roue'].includes(cur)) || (key === 'accueil' && cur === 'santa');
        return html`<button data-tuto=${key} onClick=${() => this.go(key)} aria-current=${on ? 'page' : undefined} style=${'min-height:52px;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:inherit;font-size:11px;cursor:pointer;color:' + (on ? 'var(--navon)' : 'var(--navink)') + ';font-weight:' + (on ? 800 : 600)}>${Ico(icon, 24)}${label}</button>`;
      };
      return html`<nav aria-label="Navigation principale" style="position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);width:min(452px,calc(100% - 28px));z-index:1000">
        <div style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:end;padding:9px 6px 7px;border-radius:30px;background:var(--navbg);border:1px solid var(--navbd);backdrop-filter:blur(22px) saturate(1.8);-webkit-backdrop-filter:blur(22px) saturate(1.8);box-shadow:0 14px 36px rgba(21,26,59,.18),inset 0 1px 0 rgba(255,255,255,.55);transition:background .6s">
          ${item('accueil', 'Accueil', I.home)}
          ${item('programme', 'Programme', I.cal)}
          <button data-tuto="publier" onClick=${() => this.go('publier', { pub: Object.assign({}, App.EMPTY_PUB) })} aria-label="Publier" style="justify-self:center;width:58px;height:58px;margin-top:-30px;border-radius:50%;border:0;background:#3f51e6;color:#ffffff;display:grid;place-items:center;box-shadow:0 0 0 5px rgba(255,255,255,.35),0 12px 24px rgba(63,81,230,.45);cursor:pointer">${Ico(I.plus, 26, 2.6)}</button>
          ${item('tricount', 'Tricount', I.wallet)}
          ${item('moi', 'Moi', I.user)}
        </div>
      </nav>`;
    }

    // ---------------------------------------------------------------- page d'entrée
    renderOnb(t) {
      const st = this.state, step = st.onbStep, ios = st.platform === 'ios', ds = st.demoStep;
      const people = st.people;
      const next = () => { if (st.onbReturn && step === 1) return this.go(st.onbReturn, { onbReturn: null }); this.setState({ onbStep: Math.min(4, step + 1) }); };
      const back = () => { if (st.onbReturn && step <= 1) return this.go(st.onbReturn, { onbReturn: null }); this.setState({ onbStep: Math.max(0, step - 1) }); };
      const skip = () => { if (step === 0) this.setState({ onbStep: 2 }); else if (st.onbReturn) this.go(st.onbReturn, { onbReturn: null }); else this.setState({ onbStep: step === 1 ? 2 : step + 1 }); };
      const finish = async (notif) => {
        if (notif) await this.enableNotifs(true);
        this.save('onboarded', true);
        this.setState({ screen: 'accueil', onbStep: 0, onbReturn: null });
        this.flash('Bienvenue au QG, ' + st.me + NB + '!');
      };
      const flakes = Array.from({ length: 22 }, (_, i) => ({ x: (i * 67 + 13) % 380, s: 3 + (i % 4), o: 0.45 + ((i * 7) % 5) / 10, dur: 5200 + ((i * 937) % 4000), dx: ((i * 29) % 41) - 20 }));
      const head = html`<div style="display:flex;align-items:center;gap:12px;min-height:64px;padding:calc(10px + env(safe-area-inset-top)) 20px 0;box-sizing:border-box">
        ${(step > 0 || st.onbReturn) && html`<button onClick=${back} aria-label="Étape précédente" style=${S.icoBtn + ';margin-left:-10px;color:var(--ink)'}>${Ico(I.back, 24)}</button>`}
        <div aria-hidden="true" style="flex:1;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px">${[0, 1, 2, 3, 4].map((i) => html`<span key=${i} style=${'height:5px;border-radius:999px;transition:background .3s;background:' + (i <= step ? 'var(--pri)' : 'var(--line)')}></span>`)}</div>
        ${(step === 0 || step === 1 || step === 3) && html`<button onClick=${skip} style="min-height:44px;padding:0 4px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:14px;cursor:pointer">${step === 0 ? 'J’ai déjà l’appli' : 'Plus tard'}</button>`}
      </div>`;
      let body = null;
      if (step === 0) {
        body = html`<div style="flex:1;display:flex;flex-direction:column;gap:20px;padding:16px 20px 28px">
          <div style="position:relative;overflow:hidden;height:440px;border-radius:32px;background:linear-gradient(160deg,#3f51e6 0%,#2563eb 55%,#5a48d6 100%);color:#ffffff;display:flex;flex-direction:column;justify-content:flex-end;gap:12px;padding:24px;box-sizing:border-box">
            ${flakes.map((f, i) => html`<span key=${i} aria-hidden="true" data-flake="1" data-fall="470" data-dur=${f.dur} data-dx=${f.dx} style=${`position:absolute;left:${f.x}px;top:-10px;width:${f.s}px;height:${f.s}px;border-radius:50%;background:#ffffff;opacity:${f.o}`}></span>`)}
            <span aria-hidden="true" style="position:absolute;right:-60px;top:-60px;width:220px;height:220px;border-radius:50%;background:rgba(255,255,255,.10)"></span>
            <svg aria-hidden="true" data-rise="0" width="390" height="190" viewBox="0 0 390 190" style="position:absolute;left:-20px;bottom:270px;opacity:.35"><path d="M0 190 70 70l40 50 60-100 70 90 50-60 100 140z" fill="#ffffff" /></svg>
            <svg aria-hidden="true" data-rise="1" width="390" height="150" viewBox="0 0 390 150" style="position:absolute;left:-10px;bottom:250px"><path d="M0 150 90 40l35 40 55-70 80 110 45-45 85 115z" fill="#ffffff" opacity=".9" /><path d="m180 10 18 24-12-4-10 12-8-10-12 6z" fill="#e7eefc" /></svg>
            <span aria-hidden="true" style="position:absolute;left:0;right:0;bottom:0;height:360px;background:linear-gradient(180deg,rgba(42,60,201,0) 0%,rgba(42,60,201,.96) 22%,#2a3cc9 40%,#1f2fb8 100%)"></span>
            <span style="position:relative;display:inline-flex;align-items:center;gap:12px"><span aria-hidden="true" style="width:52px;height:52px;border-radius:18px;background:rgba(255,255,255,.2);display:grid;place-items:center">${Ico(I.snow, 28)}</span><span style="font-size:20px;font-weight:800;letter-spacing:-0.01em">Le QG</span></span>
            <h1 style="position:relative;margin:0;font-size:38px;font-weight:800;line-height:1.02;letter-spacing:-0.03em">Opération Reblochon</h1>
            <p style="position:relative;margin:0;font-size:16px;line-height:1.45;color:#eef0ff">Le QG de la bande pour le week-end au ski à Annecy.</p>
            <span style="position:relative;align-self:flex-start;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.2);font-size:13px;font-weight:700">11 → 14 déc. · Annecy</span>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <span aria-hidden="true" style="display:flex;padding-left:8px">${people.slice(0, 5).map((p) => html`<span key=${p.id} style="margin-left:-8px;border-radius:50%;border:2px solid var(--bg)">${Av(this.av(p), 34, 13)}</span>`)}</span>
            <span style="font-size:14px;line-height:1.35;color:var(--ink2)"><strong style="color:var(--ink)">${people.filter((p) => p.status === 'confirmé').length} potes</strong> ont déjà dit oui.</span>
          </div>
          <button onClick=${next} style=${S.cta + ';margin-top:auto;min-height:58px;box-shadow:0 14px 28px rgba(63,81,230,.32)'}>C’est parti</button>
        </div>`;
      }
      if (step === 1) {
        const fPos = ios ? [['74px', '288px'], ['74px', '288px'], ['74px', '262px'], ['50%', '110px']] : [['136px', '19px'], ['136px', '19px'], ['94px', '100px'], ['50%', '110px']];
        const steps = ios ? ['Touche Partager en bas de Safari', 'Choisis « Sur l’écran d’accueil »', 'Ouvre le QG depuis ton écran'] : ['Touche ⋮ en haut de Chrome', 'Choisis « Installer l’application »', 'Ouvre le QG depuis ton écran'];
        const curStep = ds <= 1 ? 0 : ds === 2 ? 1 : 2;
        const rowBg = ds === 2 ? '#3f51e6' : '#ffffff', rowFg = ds === 2 ? '#ffffff' : '#151a3b';
        const ring = ds === 1 ? '0 0 0 4px rgba(63,81,230,.35)' : 'none';
        const installed = this.isStandalone();
        body = html`<div style="flex:1;display:flex;flex-direction:column;gap:18px;padding:16px 20px 28px">
          <div style="display:flex;flex-direction:column;gap:6px"><h1 style=${S.h1}>Installe l’appli</h1><p style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">${installed ? 'C’est déjà fait : tu es dans l’appli. Bien joué.' : 'Une icône sur ton écran d’accueil, et le QG s’ouvre en plein écran.'}</p></div>
          <div role="radiogroup" aria-label="Ton téléphone" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:5px;border-radius:16px;background:var(--bg2)">
            ${[['ios', 'iPhone'], ['android', 'Android']].map(([k, label]) => { const on = st.platform === k; return html`<button key=${k} role="radio" aria-checked=${on} onClick=${() => this.setState({ platform: k, demoStep: 0 })} style=${'min-height:42px;border-radius:12px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;background:' + (on ? 'var(--card)' : 'transparent') + ';color:' + (on ? 'var(--ink)' : 'var(--ink2)') + ';box-shadow:' + (on ? '0 4px 12px var(--shadow)' : 'none')}>${label}</button>`; })}
          </div>
          <div style="display:flex;align-items:center;gap:16px">
            <div aria-hidden="true" style="position:relative;flex:none;width:164px;height:320px;border-radius:32px;background:#151a3b;padding:8px;box-sizing:border-box;box-shadow:0 20px 40px rgba(21,26,59,.25)">
              <div style="position:relative;width:100%;height:100%;border-radius:25px;overflow:hidden;background:#ffffff">
                <div style=${'position:absolute;inset:0;transition:opacity .4s;opacity:' + (ds === 3 ? 0 : 1)}>
                  <div style="margin:10px 8px 0;height:18px;border-radius:9px;background:#eef3fd;font-size:8px;line-height:18px;text-align:center;color:#5f6787">operation-reblochon…</div>
                  <div style="margin:8px;height:92px;border-radius:14px;background:#3f51e6;display:flex;align-items:flex-end;padding:8px;box-sizing:border-box;color:#ffffff;font-size:11px;font-weight:800">Opération Reblochon</div>
                  <div style="margin:0 8px;display:flex;flex-direction:column;gap:6px"><span style="height:8px;border-radius:4px;background:#e3e9f7;width:80%"></span><span style="height:8px;border-radius:4px;background:#e3e9f7;width:60%"></span><span style="height:40px;border-radius:10px;background:#eef3fd"></span><span style="height:40px;border-radius:10px;background:#ffe8f0"></span></div>
                  ${ios ? html`<div style="position:absolute;left:0;right:0;bottom:0;height:34px;background:#f2f4fb;border-top:1px solid #e3e9f7;display:flex;align-items:center;justify-content:center"><span style=${'width:22px;height:22px;border-radius:7px;display:grid;place-items:center;color:#3f51e6;box-shadow:' + ring}>${Ico(I.share, 14, 2.4)}</span></div>`
                    : html`<span style=${'position:absolute;right:6px;top:8px;width:22px;height:22px;border-radius:7px;display:grid;place-items:center;color:#151a3b;box-shadow:' + ring}>${Dots()}</span>`}
                </div>
                ${ios ? html`<div style=${'position:absolute;left:0;right:0;bottom:0;padding:10px 8px 12px;border-radius:16px 16px 0 0;background:#f2f4fb;box-shadow:0 -8px 20px rgba(21,26,59,.15);transition:transform .45s cubic-bezier(.2,.8,.2,1);display:flex;flex-direction:column;gap:5px;font-size:9px;font-weight:700;color:#151a3b;transform:translateY(' + (ds === 2 ? '0%' : '110%') + ')'}><span style="padding:8px;border-radius:8px;background:#ffffff">Copier</span><span style="padding:8px;border-radius:8px;background:#ffffff">Ajouter aux favoris</span><span style=${'padding:8px;border-radius:8px;transition:background .3s;background:' + rowBg + ';color:' + rowFg}>Sur l’écran d’accueil</span></div>`
                  : html`<div style=${'position:absolute;right:6px;top:34px;width:120px;padding:6px;border-radius:12px;background:#ffffff;box-shadow:0 8px 24px rgba(21,26,59,.2);transform-origin:top right;transition:opacity .3s,transform .3s;display:flex;flex-direction:column;gap:4px;font-size:9px;font-weight:700;color:#151a3b;opacity:' + (ds === 2 ? 1 : 0) + ';transform:scale(' + (ds === 2 ? 1 : 0.85) + ')'}><span style="padding:7px">Nouvel onglet</span><span style="padding:7px">Partager</span><span style=${'padding:7px;border-radius:8px;transition:background .3s;background:' + rowBg + ';color:' + rowFg}>Installer l’application</span></div>`}
                <div style=${'position:absolute;inset:0;background:linear-gradient(170deg,#7c8cff,#ff9bbd);transition:opacity .4s;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:28px 12px;align-content:start;opacity:' + (ds === 3 ? 1 : 0)}>
                  ${[0, 1, 2, 3, 4, 5].map((i) => html`<span key=${i} style="aspect-ratio:1;border-radius:9px;background:rgba(255,255,255,.45)"></span>`)}
                  <span style="display:flex;flex-direction:column;align-items:center;gap:3px"><span style=${'width:100%;aspect-ratio:1;border-radius:9px;background:#3f51e6;color:#ffffff;display:grid;place-items:center;transition:transform .45s cubic-bezier(.3,1.6,.5,1);transform:scale(' + (ds === 3 ? 1 : 0.2) + ')'}>${Ico(I.snow, 16)}</span><span style="font-size:6px;font-weight:700;color:#ffffff;white-space:nowrap">Le QG</span></span>
                </div>
                <span style=${'position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(63,81,230,.28);border:2px solid #3f51e6;transition:left .55s cubic-bezier(.3,.8,.3,1),top .55s cubic-bezier(.3,.8,.3,1),transform .2s,opacity .3s;left:' + fPos[ds][0] + ';top:' + fPos[ds][1] + ';transform:scale(' + (ds === 1 ? 0.7 : 1) + ');opacity:' + (ds === 3 ? 0 : 1)}></span>
              </div>
            </div>
            <ol style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px;min-width:0">
              ${steps.map((text, i) => { const on = curStep === i; return html`<li key=${i} style=${'display:flex;gap:10px;align-items:flex-start;padding:10px;border-radius:16px;transition:background .3s;background:' + (on ? 'var(--prisoft)' : 'transparent')}><span style=${'width:24px;height:24px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;background:' + (on ? 'var(--pri)' : 'var(--bg2)') + ';color:' + (on ? '#ffffff' : 'var(--ink2)')}>${i + 1}</span><span style="font-size:13px;font-weight:600;line-height:1.35">${text}</span></li>`; })}
            </ol>
          </div>
          <p style="margin:0;padding:12px 14px;border-radius:16px;background:var(--accsoft);color:var(--acctext);font-size:13px;font-weight:600;line-height:1.4">${ios ? 'Lien ouvert depuis WhatsApp ou Messenger ? Choisis d’abord « Ouvrir dans Safari ».' : 'Lien ouvert depuis WhatsApp ou Messenger ? Choisis d’abord « Ouvrir dans Chrome ».'}</p>
          <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
            ${this.installEvt && !installed && html`<button onClick=${async () => { await this.install(); }} style=${S.cta + ';min-height:58px'}>Installer maintenant</button>`}
            <button onClick=${next} style=${(this.installEvt && !installed ? S.ghost : S.cta) + ';min-height:56px'}>${st.onbReturn ? 'C’est fait, retour au profil' : 'C’est fait'}</button>
          </div>
        </div>`;
      }
      if (step === 2) {
        body = html`<div style="flex:1;display:flex;flex-direction:column;gap:20px;padding:16px 20px 28px">
          <div style="display:flex;flex-direction:column;gap:6px"><h1 style=${S.h1}>Qui es-tu${NB}?</h1><p style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">Touche ton prénom. Pas de mot de passe, on se fait confiance.</p></div>
          <div role="radiogroup" aria-label="Ton prénom" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">
            ${people.map((p) => { const on = st.pick === p.name; return html`<button key=${p.id} role="radio" aria-checked=${on} onClick=${() => this.setState({ pick: p.name })} style=${'position:relative;min-height:104px;border-radius:22px;border:2px solid ' + (on ? 'var(--pri)' : 'transparent') + ';background:' + (on ? 'var(--prisoft)' : 'var(--bg2)') + ';color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font:inherit;cursor:pointer'}>
              ${Av(this.av(p), 52, 19)}<span style="font-size:14px;font-weight:700">${p.name}</span>
              ${on && html`<span aria-hidden="true" style="position:absolute;top:8px;right:8px;width:22px;height:22px;border-radius:50%;background:var(--pri);color:#ffffff;display:grid;place-items:center">${Ico(I.check, 12, 3.4)}</span>`}
            </button>`; })}
          </div>
          <button disabled=${!st.pick} onClick=${() => { if (!st.pick) return; this.save('me', st.pick); this.setState({ me: st.pick, onbStep: 3 }, () => this.loadFiche()); }} style=${S.cta + ';margin-top:auto;min-height:58px;background:' + (st.pick ? 'var(--pri)' : 'var(--bg2)') + ';color:' + (st.pick ? '#ffffff' : 'var(--ink2)') + ';cursor:' + (st.pick ? 'pointer' : 'default')}>${st.pick ? 'C’est moi, ' + st.pick : 'Choisis ton prénom'}</button>
        </div>`;
      }
      if (step === 3) {
        if (!st.fiche) setTimeout(() => this.loadFiche(), 0);
        body = html`<div style="flex:1;display:flex;flex-direction:column;gap:20px;padding:16px 20px 28px">
          <div style="display:flex;flex-direction:column;gap:6px"><h1 style=${S.h1}>Ta fiche, ${st.me}</h1><p style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">Trente secondes. Toute la bande la verra, et tu pourras la changer plus tard.</p></div>
          <input ref=${this.avatarRef} type="file" accept="image/*" onChange=${(e) => { const fl = e.target.files && e.target.files[0]; e.target.value = ''; this.onAvatar(fl); }} style="display:none" />
          <div style="display:flex;align-items:center;gap:16px">
            <button onClick=${() => this.avatarRef.current && this.avatarRef.current.click()} aria-label=${st.prof && st.prof.photo ? 'Changer la photo' : 'Ajouter une photo'} style="position:relative;width:76px;height:76px;flex:none;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;box-shadow:0 0 0 4px var(--prisoft)">${Av(Object.assign(this.av(this.meP(), st.me), { photo: (st.prof && st.prof.photo) || '' }), 76, 28)}<span aria-hidden="true" style="position:absolute;right:-4px;bottom:-4px;width:30px;height:30px;box-sizing:border-box;border-radius:50%;background:var(--pri);color:#ffffff;border:3px solid var(--bg);display:grid;place-items:center">${Ico(I.plus, 14, 3)}</span></button>
            <span style="display:flex;flex-direction:column;align-items:flex-start;gap:6px"><span style="font-size:15px;font-weight:700">Ta photo de profil</span><button onClick=${() => this.avatarRef.current && this.avatarRef.current.click()} disabled=${st.busy} style="min-height:44px;padding:0 14px;border-radius:12px;border:0;background:var(--bg2);color:var(--pritext);font:inherit;font-weight:700;font-size:14px;cursor:pointer">${st.busy ? 'Envoi…' : st.prof && st.prof.photo ? 'Changer la photo' : 'Ajouter une photo'}</button></span>
          </div>
          ${st.fiche && this.renderFicheForm()}
          <button onClick=${() => { if (st.busy) return; this.saveFiche(undefined, this.photoPatch()); this.setState({ onbStep: 4 }); }} style=${S.cta + ';margin-top:auto;min-height:58px'}>Enregistrer ma fiche</button>
        </div>`;
      }
      if (step === 4) {
        body = html`<div style="flex:1;display:flex;flex-direction:column;gap:20px;padding:16px 20px 28px">
          <div style="display:flex;justify-content:center;padding-top:8px"><span aria-hidden="true" data-swing="1" style="width:88px;height:88px;border-radius:30px;background:var(--prisoft);color:var(--pritext);display:grid;place-items:center;transform-origin:50% 10%">${Ico(I.bell, 44)}</span></div>
          <div style="display:flex;flex-direction:column;gap:6px;text-align:center"><h1 style=${S.h1}>Reste dans la boucle</h1><p style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">Une photo, une dépense, l’ouverture du QG${NB}: on te prévient. <strong style="color:var(--ink)">5 notifications max par jour</strong>, promis.</p></div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${[['Margaud a posté une photo au Pont des Amours', '14:02'], ['Karla a ajouté une dépense · ta part 9,60 €', '17:45'], ['Le QG ouvre dans 1 h. Les clés sont prêtes.', '15:00']].map(([text, time], i) => html`<div key=${i} data-slide=${i} style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:var(--card);border:1px solid var(--line);box-shadow:0 8px 20px var(--shadow)">
              <span aria-hidden="true" style="width:38px;height:38px;flex:none;border-radius:11px;background:#3f51e6;color:#ffffff;display:grid;place-items:center">${Ico(I.snow, 20)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="display:flex;justify-content:space-between;font-size:12px;font-weight:700"><span>Le QG</span><span style="font-weight:500;color:var(--ink2)">${time}</span></span><span style="font-size:13px;color:var(--ink2)">${text}</span></span>
            </div>`)}
          </div>
          <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px">
            <button onClick=${() => finish(true)} style=${S.cta + ';min-height:58px'}>Activer les notifications</button>
            <button onClick=${() => finish(false)} style="min-height:50px;border-radius:18px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:15px;cursor:pointer">Pas maintenant</button>
          </div>
        </div>`;
      }
      return html`<div style="min-height:100svh;box-sizing:border-box;display:flex;flex-direction:column;background:var(--bg);color:var(--ink)">${head}${body}</div>`;
    }

    renderFicheForm() {
      const st = this.state, f = st.fiche, days = this.dayList();
      const move = (dayKey, timeKey, label, aria, editKey) => {
        const v = f[timeKey] || '', editing = st.timeEdit === editKey;
        const open = (e) => { const el = e.currentTarget; try { if (el.showPicker) el.showPicker(); } catch (x) { this.setState({ timeEdit: editKey }); } };
        return html`<div style="display:flex;flex-direction:column;gap:10px">
          <span style=${S.label}>${label}</span>
          <div role="radiogroup" aria-label=${label} style=${'display:grid;grid-template-columns:repeat(' + days.length + ',minmax(0,1fr));gap:6px'}>
            ${days.map((d) => { const on = f[dayKey] === d.key; return html`<button key=${d.key} role="radio" aria-checked=${on} onClick=${() => this.setFiche({ [dayKey]: on ? '' : d.key })} style=${'min-height:56px;border-radius:14px;border:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:inherit;cursor:pointer;background:' + (on ? 'var(--pri)' : 'var(--bg2)') + ';color:' + (on ? '#ffffff' : 'var(--ink)')}><span style="font-size:11px;font-weight:600;opacity:.8">${this.dayShort(d.date)}</span><span style="font-size:17px;font-weight:800">${this.fd(d.date, { day: 'numeric' })}</span></button>`; })}
          </div>
          <span style="display:flex;align-items:center;gap:4px">
            <label style=${'position:relative;flex:1;display:flex;align-items:center;gap:12px;min-height:56px;padding:0 16px;border-radius:16px;background:var(--card);cursor:pointer;border:1.5px solid ' + (v ? 'var(--pri)' : 'var(--line)')}>
              <span aria-hidden="true" style=${S.tile('var(--accsoft)', 'var(--acc)', 34) + ';border-radius:11px'}>${Ico(I.clock, 18, 2.2)}</span>
              <span style="flex:1;display:flex;flex-direction:column;gap:1px;line-height:1.2"><span style="font-size:11px;font-weight:600;color:var(--ink2)">Heure</span><span style=${'font-size:15px;font-weight:700;color:' + (v ? 'var(--ink)' : 'var(--ink2)')}>${v ? this.fmtTime(v) : 'Choisir l’heure'}</span></span>
              <input type="time" value=${v} onChange=${(e) => this.setFiche({ [timeKey]: e.target.value })} onClick=${open} onBlur=${() => { if (this.state.timeEdit === editKey) this.setState({ timeEdit: '' }); }} aria-label=${aria} style=${'position:absolute;inset:0;width:100%;height:100%;box-sizing:border-box;margin:0;padding:0 16px;border:0;border-radius:16px;background:var(--card);color:var(--ink);font:inherit;font-size:16px;cursor:pointer;opacity:' + (editing ? 1 : 0)} />
            </label>
            ${v && html`<button onClick=${() => this.setFiche({ [timeKey]: '' })} aria-label=${'Effacer l’' + aria.charAt(0).toLowerCase() + aria.slice(1)} style=${S.icoBtn}>×</button>`}
          </span>
        </div>`;
      };
      return html`<${React.Fragment}>
        <div style="display:flex;flex-direction:column;gap:10px">
          <span style=${S.label}>Tu viens${NB}?</span>
          <div role="radiogroup" aria-label="Tu viens" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
            ${App.STATUS.map(([val, label]) => { const on = f.status === val; return html`<button key=${val} role="radio" aria-checked=${on} onClick=${() => this.setFiche({ status: val })} style=${'min-height:46px;border-radius:14px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;background:' + (on ? 'var(--pri)' : 'var(--bg2)') + ';color:' + (on ? '#ffffff' : 'var(--ink2)')}>${label}</button>`; })}
          </div>
        </div>
        ${f.status !== 'absent' && html`<${React.Fragment}>
          ${move('arriveDay', 'arriveTime', 'J’arrive', 'Heure d’arrivée', 'a')}
          ${move('leaveDay', 'leaveTime', 'Je repars', 'Heure de départ', 'l')}
          <div style="display:flex;flex-direction:column;gap:10px">
            <span style=${S.label}>Je ramène</span>
            <div role="group" aria-label="Je ramène" style="display:flex;flex-wrap:wrap;gap:8px">
              ${App.TAGS.map((tag) => { const on = f.tags.includes(tag); return html`<button key=${tag} aria-pressed=${on} onClick=${() => this.setFiche({ tags: on ? f.tags.filter((x) => x !== tag) : f.tags.concat(tag) })} style=${S.chip(on)}>${tag}</button>`; })}
            </div>
          </div>
        <//>`}
      <//>`;
    }

    // ---------------------------------------------------------------- données du fil
    feedItems() {
      const st = this.state, me = st.me;
      const items = [];
      this.posts().forEach((p) => items.push({ kind: 'photo', item: p, at: p.at || 0, by: p.by }));
      st.quotes.forEach((q) => items.push({ kind: 'quote', item: q, at: q.at || 0, by: q.by || q.author }));
      st.events.filter((e) => e.kind === 'idea' && e.by).forEach((e) => items.push({ kind: 'idea', item: e, at: e.createdAt || 0, by: e.by }));
      const lastExp = st.expenses.slice().sort((a, b) => (b.at || 0) - (a.at || 0))[0];
      if (lastExp) items.push({ kind: 'expense', item: lastExp, at: lastExp.at || 0, by: lastExp.payer });
      const q = st.search.trim().toLowerCase();
      const filtered = items.filter((it) => {
        if (st.tab === 'photos' && it.kind !== 'photo') return false;
        if (st.tab === 'punchlines' && it.kind !== 'quote') return false;
        if (st.tab === 'programme' && it.kind !== 'idea' && it.kind !== 'expense') return false;
        if (!q) return true;
        const x = it.item;
        return [x.caption, x.text, x.title, x.label, x.by, x.author, x.place, x.moment, x.payer].filter(Boolean).join(' ').toLowerCase().includes(q);
      });
      const score = (it) => (it.item.likes || it.item.votes || []).length;
      filtered.sort((a, b) => st.sort === 'cultes' ? (score(b) - score(a)) || (b.at - a.at) : (b.at - a.at));
      return { items: filtered, all: items, me };
    }

    // ---------------------------------------------------------------- accueil
    renderAccueil(t, phase) {
      const st = this.state, me = st.me, meP = this.meP(), meAv = this.av(meP, me);
      const { start } = this.dates();
      const left = Math.max(0, start - st.now);
      const cd = { d: Math.floor(left / 864e5), h: String(Math.floor(left / 36e5) % 24).padStart(2, '0'), m: String(Math.floor(left / 6e4) % 60).padStart(2, '0') };
      const live = phase === 'live';
      const people = st.people, coming = people.filter((p) => p.status === 'confirmé');
      const { items, all } = this.feedItems();
      const day24 = st.now - 864e5;
      const fresh = new Set(all.filter((x) => x.at > day24).map((x) => x.by));
      const activity = all.filter((x) => x.at > 1e12 && x.by !== me);
      const annSent = this.annonceRow();
      const unread = activity.some((x) => x.at > st.lastSeen) || (annSent.status === 'sent' && annSent.sentAt > st.lastSeen);
      const quotesByLikes = st.quotes.slice().sort((a, b) => (b.likes || []).length - (a.likes || []).length);
      const topQuote = quotesByLikes.length && (quotesByLikes[0].likes || []).length ? quotesByLikes[0].id : null;
      const days = this.dayList();
      const plans = QL.sortEvents(st.events.filter((e) => e.kind === 'plan'));
      const upcoming = plans.filter((e) => this.evTime(e) >= st.now - 2 * 36e5);
      const highlightBg = ['#3f51e6', '#2563eb', '#d42a6a'];
      const highlights = (phase === 'fini' || !upcoming.length ? plans : upcoming).slice(0, 6);
      const flakes = Array.from({ length: 12 }, (_, i) => ({ x: (i * 67 + 13) % 380, s: 3 + (i % 4), o: 0.45 + ((i * 7) % 5) / 10, dur: 5200 + ((i * 937) % 4000), dx: ((i * 29) % 41) - 20 }));
      const greet = phase === 'live' ? 'C’est le week-end, ' + (me || 'la bande') + NB + '!' : phase === 'fini' ? 'Ça y est, ' + (me || 'la bande') + '.' : 'Salut ' + (me || 'toi') + NB + '!';
      const greetSub = phase === 'live' ? 'Le QG est ouvert. Poste tout, on trie après.' : phase === 'fini' ? 'Le week-end est fini. Les souvenirs restent ici.' : 'Plus que ' + (cd.d + 1) + ' jours avant la première raclette.';
      const nowKey = this.dayKey(new Date(st.now));
      const liveIdx = Math.max(0, days.findIndex((d) => d.key === nowKey));
      const nextLive = plans.find((e) => this.evTime(e) >= st.now) || null;
      const shots = this.posts().reduce((a, p) => a.concat(p.media), []), clips = shots.filter((m) => m.type === 'video').length;
      const totalLikes = this.posts().concat(st.quotes).reduce((a, x) => a + (x.likes || []).length, 0);
      const totalSpent = st.expenses.reduce((a, e) => a + (e.amount || 0), 0);
      const like = (kind, x) => {
        const liked = (x.likes || []).includes(me), n = (x.likes || []).length;
        return html`<button onClick=${() => kind === 'photos' ? this.likePost(x) : this.toggleIn(kind, x.id, 'likes')} aria-pressed=${liked} style=${'display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:999px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;flex:none;background:' + (liked ? '#d42a6a' : 'var(--card)') + ';color:' + (liked ? '#ffffff' : 'var(--acctext)')}>${Flame(liked)}Culte · ${n}</button>`;
      };
      const likers = (x) => { const l = (x.likes || []), others = l.filter((n) => n !== me); if (l.includes(me)) return others.length ? 'Toi et ' + others.length + ' autre' + (others.length > 1 ? 's' : '') : 'Toi'; if (!others.length) return 'Sois le premier'; return others.slice(0, 2).join(', ') + (others.length > 2 ? ' et ' + (others.length - 2) + ' autres' : ''); };
      const names = people.filter((p) => p.status !== 'absent').map((p) => p.name);
      const loading = this.store.remote && !st.synced && !st.syncFailed;

      const feed = items.map((it) => {
        const x = it.item;
        if (it.kind === 'photo') return html`<article key=${x.id} className="qg-item" style=${S.card + ';padding:14px;display:flex;flex-direction:column;gap:12px'}>
          <div style="display:flex;align-items:center;gap:10px">${Av(this.av(this.pName(x.by), x.by), 40, 16)}<span style="flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.3"><span style="font-weight:700;font-size:15px">${x.by || 'Quelqu’un'}</span><span style="font-size:12px;color:var(--ink2)">${this.ago(x.at)}${x.place ? ' · ' + x.place : ''}</span></span>
            <button onClick=${() => this.openPostMenu(x)} aria-label=${'Options du post de ' + (x.by || 'quelqu’un')} style=${S.icoBtn}>${Dots()}</button></div>
          <${Media} media=${x.media} by=${x.by} place=${x.place} reduced=${this.reduced} onIndex=${(i) => { this.shown = Object.assign({}, this.shown, { [x.id]: i }); }} onOpen=${(i) => this.openMedia(x, i)} />
          ${x.caption && html`<p style="margin:0;font-size:15px;line-height:1.45">${x.caption}</p>`}
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">${like('photos', x)}<span style="font-size:13px;color:var(--ink2);text-align:right">${likers(x)}</span></div>
        </article>`;
        if (it.kind === 'quote') return html`<article key=${x.id} className="qg-item" style="padding:20px;border-radius:26px;background:var(--accsoft);display:flex;flex-direction:column;gap:14px">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px">
            ${x.id === topQuote ? html`<span style="padding:6px 12px;border-radius:999px;background:var(--pri);color:#ffffff;font-size:12px;font-weight:700">N°1 du mur</span>` : html`<span style="font-size:12px;font-weight:700;color:var(--acctext)">Dinguerie</span>`}
            <button onClick=${() => this.openSheet('actions', { kind: 'quote', id: x.id })} aria-label=${'Options de la dinguerie de ' + x.author} style=${S.icoBtn + ';margin:-10px -10px -10px 0;color:var(--acctext)'}>${Dots()}</button>
          </div>
          <blockquote style="margin:0;font-size:23px;font-weight:800;line-height:1.25;letter-spacing:-0.01em;color:var(--ink);overflow-wrap:anywhere">«${NB}${x.text}${NB}»</blockquote>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><span style="display:flex;flex-direction:column;line-height:1.3;min-width:0"><span style="font-weight:700;font-size:15px">${x.author}</span><span style="font-size:12px;color:var(--acctext)">${x.moment}</span></span>${like('quotes', x)}</div>
        </article>`;
        if (it.kind === 'idea') {
          const voted = (x.votes || []).includes(me);
          return html`<article key=${x.id} className="qg-item" style=${S.card + ';padding:18px;display:flex;flex-direction:column;gap:14px'}>
            <div style="display:flex;align-items:flex-start;gap:12px"><span aria-hidden="true" style=${S.tile('var(--prisoft)', 'var(--pritext)')}>${Ico(I.bulb, 24)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px"><span style="font-size:13px;color:var(--ink2)"><strong style="color:var(--ink)">${x.by}</strong> propose un créneau</span><span style="font-size:17px;font-weight:700;line-height:1.25">${x.title}</span><span style="font-size:13px;font-weight:500;color:var(--ink2)">${this.dayLabel(x.day) + ' · ' + this.fmtTime(x.time)}</span></span></div>
            <button onClick=${() => this.toggleEvent(x)} aria-pressed=${voted} style=${'display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;border-radius:16px;border:0;font:inherit;font-weight:700;font-size:15px;cursor:pointer;background:' + (voted ? 'var(--pri)' : 'var(--prisoft)') + ';color:' + (voted ? '#ffffff' : 'var(--pritext)')}>${Ico(I.up, 18, 2.4)}${voted ? 'Tu es chaud' : 'Je suis chaud'} · ${(x.votes || []).length}</button>
          </article>`;
        }
        const forList = x.shares && Object.keys(x.shares).length ? Object.keys(x.shares) : (x.for || names);
        const myPart = x.shares && x.shares[me] != null ? Number(x.shares[me]) || 0 : forList.includes(me) ? x.amount / (forList.length || 1) : 0;
        return html`<button key=${x.id} className="qg-item" onClick=${() => this.go('tricount')} style="display:flex;align-items:center;gap:12px;padding:14px;border-radius:22px;border:0;background:var(--bg2);color:var(--ink);font:inherit;text-align:left;cursor:pointer">
          <span aria-hidden="true" style=${S.tile('var(--card)', 'var(--acc)')}>${Ico(I.euro, 24)}</span>
          <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.3"><span style="font-size:14px;font-weight:700">${(x.payer === me ? 'Tu as ajouté' : x.payer + ' a ajouté') + ' « ' + x.label + ' »'}</span><span style="font-size:13px;color:var(--ink2)">${this.eur(x.amount)} pour ${forList.length === names.length ? 'toute la bande' : forList.length + ' personnes'}</span></span>
          <span style="flex:none;text-align:right;font-size:13px;font-weight:700;line-height:1.3;color:var(--pritext)">Ta part<br />${this.eur(myPart)}</span>
        </button>`;
      });

      return html`<${React.Fragment}>
        <div style="position:relative;overflow:hidden;padding:calc(20px + env(safe-area-inset-top)) 20px 24px;color:var(--heroink)">
          ${live && flakes.map((f, i) => html`<span key=${i} aria-hidden="true" data-flake="1" data-fall="300" data-dur=${f.dur} data-dx=${f.dx} style=${`position:absolute;left:${f.x}px;top:-10px;width:${f.s}px;height:${f.s}px;border-radius:50%;background:#ffffff;opacity:${f.o}`}></span>`)}
          <div style="position:relative;display:flex;flex-direction:column;gap:22px">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <div style="display:flex;align-items:center;gap:10px"><span aria-hidden="true" style=${S.tile(t.tileBg, t.tileFg, 40) + ';border-radius:14px'}>${Ico(I.snow, 22)}</span><span style="display:flex;flex-direction:column;line-height:1.2"><span style="font-weight:800;font-size:15px">Le QG</span><span style="font-size:12px;font-weight:600;color:var(--heroink2)">${phase === 'live' ? 'En direct' : phase === 'fini' ? 'Terminé' : '11 → 14 déc.'}</span></span></div>
              <div style="display:flex;align-items:center;gap:8px">
                <button onClick=${() => { const n = Date.now(); this.save('lastSeen', n); this.setState({ lastSeen: n }); this.openSheet('notifs', null); }} aria-label=${unread ? 'Activité, nouveautés' : 'Activité'} style="position:relative;width:44px;height:44px;border-radius:50%;border:0;background:var(--herosoft);color:var(--heroink);display:grid;place-items:center;cursor:pointer">${Ico(I.bell, 22)}${unread && html`<span style="position:absolute;top:10px;right:11px;width:9px;height:9px;border-radius:50%;background:#ff4f8b;border:2px solid #ffffff"></span>`}</button>
                <button onClick=${() => this.go('moi')} aria-label="Mon profil" style="width:44px;height:44px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer">${Av(meAv, 44, 17)}</button>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px"><h1 style=${S.h1}>${greet}</h1><p style=${S.sub}>${greetSub}</p></div>
            <div style="display:flex;gap:10px">
              <label style="flex:1;display:flex;align-items:center;gap:10px;min-height:50px;padding:0 16px;border-radius:16px;background:var(--herosoft);color:var(--heroink2);cursor:text">${Ico(I.search, 20)}<input type="search" value=${st.search} onInput=${(e) => this.setState({ search: e.target.value })} placeholder="Une photo, une phrase culte…" aria-label="Chercher dans le fil" style="flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:15px;color:var(--heroink);outline:none" /></label>
              <button onClick=${() => { const n = st.sort === 'recent' ? 'cultes' : 'recent'; this.setState({ sort: n }); this.flash(n === 'cultes' ? 'Fil trié par cultes.' : 'Fil trié du plus récent au plus ancien.'); }} aria-label=${st.sort === 'recent' ? 'Trier par cultes' : 'Trier par date'} style=${'width:50px;height:50px;flex:none;border-radius:16px;border:0;display:grid;place-items:center;cursor:pointer;background:' + (st.sort === 'cultes' ? 'var(--pri)' : 'var(--herosoft)') + ';color:' + (st.sort === 'cultes' ? '#ffffff' : 'var(--heroink)')}>${Ico(I.sliders, 22)}</button>
            </div>
          </div>
        </div>
        <div style="min-height:70vh;padding:var(--sheetpad) 0 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0;transition:border-radius .6s">
          ${this.renderSantaCard(phase)}
          <div data-tuto="bande" style="display:flex;flex-direction:column;gap:12px;padding-bottom:4px">
            <div style="display:flex;align-items:baseline;justify-content:space-between;padding:0 20px"><h2 style=${S.h2}>La bande</h2><span style="font-size:13px;font-weight:600;color:var(--ink2)">${coming.length} confirmés sur ${people.length}</span></div>
            <div role="list" style="display:flex;gap:14px;overflow-x:auto;padding:4px 20px;scrollbar-width:none">
              <div role="listitem" style="flex:none;width:64px;display:flex;flex-direction:column;align-items:center;gap:8px">
                <button onClick=${() => this.go('publier', { pub: Object.assign({}, App.EMPTY_PUB) })} aria-label="Publier quelque chose" style="position:relative;width:64px;height:64px;padding:0;border-radius:50%;border:2px dashed var(--ink3);background:transparent;display:grid;place-items:center;cursor:pointer;box-sizing:border-box">${Av(meAv, 52, 20)}<span aria-hidden="true" style="position:absolute;right:-2px;bottom:-2px;width:22px;height:22px;border-radius:50%;background:var(--pri);color:#ffffff;border:2px solid var(--bg);display:grid;place-items:center">${Ico(I.plus, 12, 3)}</span></button>
                <span style="font-size:12px;font-weight:600">Toi</span>
              </div>
              ${people.filter((p) => p.name !== me).map((p) => html`<div key=${p.id} role="listitem" style="flex:none;width:64px;display:flex;flex-direction:column;align-items:center;gap:8px">
                <button onClick=${() => this.openSheet('person', { kind: 'person', id: p.id })} aria-label=${'Voir la fiche de ' + p.name} style=${'position:relative;width:64px;height:64px;border-radius:50%;padding:3px;border:0;box-sizing:border-box;cursor:pointer;background:' + (fresh.has(p.name) ? 'linear-gradient(135deg,#3f51e6,#ff4f8b)' : 'var(--line)')}>
                  ${Av(this.av(p), 58, 20, 'width:100%;height:100%;border:3px solid var(--bg);box-sizing:border-box')}
                  <span style=${'position:absolute;right:0;bottom:2px;width:14px;height:14px;border-radius:50%;border:2.5px solid var(--bg);background:' + (p.status === 'confirmé' ? '#3f51e6' : p.status === 'à confirmer' ? '#ff4f8b' : '#c3c9dd')}></span>
                </button>
                <span style="font-size:12px;font-weight:600;max-width:64px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.name}</span>
              </div>`)}
            </div>
          </div>
          ${this.renderVotesBanner('20px 20px 0')}
          <div style="padding:24px 20px 0">
            ${phase === 'avant' && html`<div style="position:relative;overflow:hidden;padding:22px;border-radius:28px;background:#3f51e6;color:#ffffff;display:flex;flex-direction:column;gap:14px;box-shadow:0 16px 32px rgba(63,81,230,.28)">
              <span aria-hidden="true" style="position:absolute;right:-40px;top:-50px;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.10)"></span>
              <svg aria-hidden="true" width="150" height="70" viewBox="0 0 150 70" style="position:absolute;right:0;bottom:0;opacity:.22"><path d="M0 70 42 18l22 26 26-38 60 64z" fill="#ffffff" /></svg>
              <span style="position:relative;font-size:14px;font-weight:600">Le QG ouvre dans</span>
              <div style="position:relative;display:flex;align-items:baseline;gap:14px;font-variant-numeric:tabular-nums">
                <span><span style="font-size:40px;font-weight:800;letter-spacing:-0.03em">${cd.d}</span><span style="font-size:15px;font-weight:600"> j</span></span>
                <span><span style="font-size:40px;font-weight:800;letter-spacing:-0.03em">${cd.h}</span><span style="font-size:15px;font-weight:600"> h</span></span>
                <span><span style="font-size:40px;font-weight:800;letter-spacing:-0.03em">${cd.m}</span><span style="font-size:15px;font-weight:600"> min</span></span>
              </div>
              <p style="position:relative;margin:0;font-size:13px;font-weight:500;color:#eef0ff">Ven. 11 déc. · 16 h · ${this.infoRow().address.split(',')[0]}</p>
            </div>`}
            ${phase === 'live' && html`<div style="position:relative;overflow:hidden;padding:22px;border-radius:28px;background:linear-gradient(135deg,#d42a6a,#9c1b50);color:#ffffff;display:flex;flex-direction:column;gap:12px;box-shadow:0 16px 32px rgba(212,42,106,.3)">
              <span aria-hidden="true" style="position:absolute;right:-40px;top:-50px;width:170px;height:170px;border-radius:50%;background:rgba(255,255,255,.10)"></span>
              <span style="position:relative;display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase"><span style="position:relative;width:10px;height:10px"><span data-pulse="1" style="position:absolute;inset:0;border-radius:50%;background:#ffffff"></span><span style="position:absolute;inset:0;border-radius:50%;background:#ffffff"></span></span>En direct · Jour ${liveIdx + 1}</span>
              <span style="position:relative;font-size:24px;font-weight:800;line-height:1.2;letter-spacing:-0.02em">${nextLive ? 'Prochain' + NB + ': ' + nextLive.title + ' · ' + (nextLive.day === nowKey ? '' : this.dayLabel(nextLive.day) + ' ') + this.fmtTime(nextLive.time) : 'Rien de calé. Proposez un truc' + NB + '!'}</span>
              <span style="position:relative;font-size:13px;font-weight:600;color:#ffe3ee">${coming.length} potes au QG · ${this.infoRow().address.split(',')[0]}</span>
            </div>`}
            ${phase === 'fini' && html`<div style="position:relative;overflow:hidden;padding:22px;border-radius:28px;background:#151a3b;color:#ffffff;display:flex;flex-direction:column;gap:14px">
              <span style="font-size:14px;font-weight:600;color:#c9cff2">Le week-end en chiffres</span>
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
                ${[[shots.length, clips ? 'photos et vidéos' : shots.length > 1 ? 'photos' : 'photo'], [st.quotes.length, st.quotes.length > 1 ? 'dingueries' : 'dinguerie'], [totalLikes, totalLikes > 1 ? 'cultes' : 'culte'], [this.eur(totalSpent), 'dépensés']].map(([v, l]) => html`<span key=${l} style="padding:12px;border-radius:16px;background:rgba(255,255,255,.08);display:flex;flex-direction:column;gap:2px"><span style="font-size:24px;font-weight:800">${v}</span><span style="font-size:12px;font-weight:600;color:#c9cff2">${l}</span></span>`)}
              </div>
            </div>`}
          </div>
          <div role="tablist" aria-label="Filtrer le fil" style="display:flex;gap:8px;overflow-x:auto;padding:20px 20px 0;scrollbar-width:none">
            ${[['tout', 'Tout'], ['photos', 'Photos et vidéos'], ['punchlines', 'Dingueries'], ['programme', 'Idées et dépenses']].map(([key, label]) => { const on = st.tab === key; return html`<button key=${key} role="tab" aria-selected=${on} onClick=${() => this.setState({ tab: key })} style=${'flex:none;display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border-radius:12px;border:0;font:inherit;font-weight:600;font-size:14px;cursor:pointer;background:' + (on ? 'var(--card)' : 'var(--bg2)') + ';color:' + (on ? 'var(--ink)' : 'var(--ink2)') + ';box-shadow:' + (on ? '0 6px 18px var(--shadow)' : 'none')}><span aria-hidden="true" style=${'width:6px;height:6px;border-radius:50%;background:' + (on ? 'var(--acc)' : 'transparent')}></span>${label}</button>`; })}
          </div>
          ${phase !== 'avant' && html`<${React.Fragment}>
          <div style="display:flex;flex-direction:column;gap:12px;padding-top:24px">
            <div style="display:flex;align-items:baseline;justify-content:space-between;padding:0 20px"><h2 style=${S.h2}>Temps forts</h2><button onClick=${() => this.go('programme')} style="min-height:36px;padding:0;border:0;background:transparent;color:var(--pritext);font:inherit;font-size:14px;font-weight:600;cursor:pointer">Tout le programme</button></div>
            <div style="display:flex;gap:12px;overflow-x:auto;padding:0 20px 12px;scrollbar-width:none">
              ${loading ? [0, 1, 2].map((i) => html`<span key=${'hk' + i} aria-hidden="true" className="qg-skeleton" style="flex:none;width:156px;height:176px;border-radius:24px"></span>`) : highlights.length ? highlights.map((h, i) => html`<button key=${h.id} onClick=${() => this.go('programme', { day: h.day })} style=${'position:relative;overflow:hidden;flex:none;width:156px;height:176px;box-sizing:border-box;padding:16px;border-radius:24px;border:0;color:#ffffff;font:inherit;text-align:left;display:flex;flex-direction:column;justify-content:space-between;cursor:pointer;background:' + highlightBg[i % 3]}>
                <span aria-hidden="true" style="position:absolute;right:-30px;top:-30px;width:100px;height:100px;border-radius:50%;background:rgba(255,255,255,.12)"></span>
                <span aria-hidden="true" style="position:relative;width:40px;height:40px;border-radius:14px;background:rgba(255,255,255,.2);display:grid;place-items:center">${Ico(I[this.evIcon(h.title)], 22)}</span>
                <span style="position:relative;display:flex;flex-direction:column;gap:4px"><span style="font-size:16px;font-weight:700;line-height:1.2;overflow-wrap:anywhere">${h.title}</span><span style="font-size:13px;font-weight:500;color:#f2f3ff">${this.dayLabel(h.day) + ' · ' + this.fmtTime(h.time)}</span></span>
              </button>`) : html`<button onClick=${() => this.go('programme')} style="flex:1;min-height:120px;border-radius:24px;border:1.5px dashed var(--ink3);background:transparent;color:var(--pritext);font:inherit;font-weight:700;font-size:15px;cursor:pointer">Rien de calé pour l’instant. Ajoute le premier créneau${NB}!</button>`}
            </div>
          </div>
          <div style="padding:8px 20px 0">
            <button onClick=${() => this.go('roue')} style="width:100%;display:flex;align-items:center;gap:14px;min-height:72px;padding:12px 16px 12px 12px;box-sizing:border-box;border-radius:22px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;text-align:left;cursor:pointer;box-shadow:0 8px 20px var(--shadow)">
              <span aria-hidden="true" style="width:48px;height:48px;flex:none;box-sizing:border-box;border-radius:50%;border:3px solid var(--card);box-shadow:0 0 0 1px var(--line);background:conic-gradient(#3f51e6 0deg 90deg,#e7eefc 90deg 180deg,#d42a6a 180deg 270deg,#5a48d6 270deg 360deg)"></span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px"><span style="font-size:16px;font-weight:800">Tirage au sort</span><span style="font-size:13px;line-height:1.35;color:var(--ink2)">Un clic, la roue désigne qui s’y colle.</span></span>
              ${Ico(I.chevron, 20, 2, 'color:var(--ink3)')}
            </button>
          </div>
          <//>`}
          <div style="display:flex;flex-direction:column;gap:12px;padding:12px 20px 0">
            <div style="display:flex;align-items:center;justify-content:space-between"><h2 style=${S.h2}>Le fil</h2><span style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:var(--accsoft);color:var(--acctext);font-size:12px;font-weight:700"><span aria-hidden="true" style="width:7px;height:7px;border-radius:50%;background:var(--acc)"></span>${phase === 'live' ? 'En direct' : phase === 'fini' ? 'Souvenirs' : 'Partagé avec la bande'}</span></div>
            ${loading ? [0, 1].map((i) => html`<div key=${'sk' + i} aria-hidden="true" style=${S.card + ';padding:14px;display:flex;flex-direction:column;gap:12px'}><div style="display:flex;align-items:center;gap:10px"><span className="qg-skeleton" style="width:40px;height:40px;border-radius:50%"></span><span style="flex:1;display:flex;flex-direction:column;gap:6px"><span className="qg-skeleton" style="width:40%;height:12px;border-radius:6px"></span><span className="qg-skeleton" style="width:60%;height:10px;border-radius:5px"></span></span></div><span className="qg-skeleton" style="height:240px;border-radius:20px"></span></div>`) : feed}
            ${!loading && !feed.length && html`<p style="margin:0;padding:28px 20px;border-radius:22px;border:1.5px dashed var(--ink3);text-align:center;font-size:15px;line-height:1.45;color:var(--ink2)">${st.search.trim() ? 'Rien ne correspond à « ' + st.search.trim() + ' ».' : 'Rien ici pour l’instant. C’est que personne n’a encore fait de bêtise.'}</p>`}
          </div>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- programme
    renderProgramme(t) {
      const st = this.state, me = st.me, days = this.dayList();
      const dayKey = this.progDay(), day = days.find((d) => d.key === dayKey) || days[0];
      const dayName = this.fd(day.date, { weekday: 'long', day: 'numeric' });
      const active = st.people.filter((p) => p.status !== 'absent');
      const moves = (dk, tk) => {
        const g = {};
        active.filter((p) => p[dk] === dayKey).forEach((p) => { const k = p[tk] || ''; (g[k] = g[k] || []).push(p.name); });
        return Object.keys(g).sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a < b ? -1 : 1)).map((k) => this.listJoin(g[k]) + (k ? ' ' + this.fmtTime(k) : ', heure à préciser')).join(' · ');
      };
      const arrivals = moves('arriveDay', 'arriveTime'), leaves = moves('leaveDay', 'leaveTime');
      const rows = QL.sortEvents(st.events.filter((e) => e.day === dayKey));
      const loading = this.store.remote && !st.synced && !st.syncFailed;
      return html`<${React.Fragment}>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:calc(20px + env(safe-area-inset-top)) 20px 24px;color:var(--heroink)">
          <div style="display:flex;flex-direction:column;gap:4px"><h1 style=${S.h1}>Programme</h1><span style="font-size:14px;font-weight:600;color:var(--heroink2)">11 → 14 déc. · Annecy</span></div>
          <button onClick=${() => this.openEvent(null)} aria-label="Ajouter au programme" style="width:48px;height:48px;flex:none;border-radius:16px;border:0;background:var(--pri);color:#ffffff;display:grid;place-items:center;cursor:pointer">${Ico(I.plus, 22, 2.6)}</button>
        </div>
        <div style="min-height:70vh;display:flex;flex-direction:column;gap:20px;padding:var(--sheetpad) 20px 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          ${this.renderVotesBanner('0px')}
          <div role="tablist" aria-label="Jour" style=${'display:grid;grid-template-columns:repeat(' + days.length + ',minmax(0,1fr));gap:6px;padding:8px;border-radius:26px;background:#3f51e6;box-shadow:0 16px 32px rgba(63,81,230,.25)'}>
            ${days.map((d) => { const on = d.key === dayKey; return html`<button key=${d.key} role="tab" aria-selected=${on} onClick=${() => this.setState({ day: d.key })} style=${'min-height:84px;border-radius:20px;border:0;font:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;cursor:pointer;background:' + (on ? '#ffffff' : 'transparent') + ';color:' + (on ? '#3f51e6' : '#ffffff') + ';box-shadow:' + (on ? '0 8px 20px rgba(21,26,59,.18)' : 'none')}><span style="font-size:13px;font-weight:600;opacity:.85">${this.dayShort(d.date)}</span><span style="font-size:22px;font-weight:800">${this.fd(d.date, { day: 'numeric' })}</span></button>`; })}
          </div>
          <div key=${dayKey} className="qg-fade" style="display:flex;flex-direction:column;gap:20px">
            <h2 style="margin:4px 0 0;font-size:26px;font-weight:800;line-height:1.1;letter-spacing:-0.02em">${dayName.charAt(0).toUpperCase() + dayName.slice(1)}</h2>
            ${(arrivals || leaves) && html`<div style="padding:14px 16px;border-radius:18px;background:var(--bg2);display:flex;flex-direction:column;gap:6px;font-size:14px;line-height:1.45">
              ${arrivals && html`<span><strong style="font-weight:700;color:var(--pritext)">Arrivées</strong> · ${arrivals}</span>`}
              ${leaves && html`<span><strong style="font-weight:700;color:var(--acctext)">Départs</strong> · ${leaves}</span>`}
            </div>`}
            ${loading ? [0, 1, 2].map((i) => html`<span key=${'pk' + i} aria-hidden="true" className="qg-skeleton" style="height:110px;border-radius:20px"></span>`) : html`<ol aria-label=${'Programme du ' + dayName} style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:12px">
              ${rows.map((e) => {
                const plan = e.kind === 'plan', list = (plan ? e.going : e.votes) || [], on = list.includes(me);
                const by = e.by ? (plan ? (e.by === me ? 'par toi' : 'par ' + e.by) : 'idée ' + (e.by === me ? 'à toi' : this.de(e.by))) : (plan ? '' : 'idée de la bande');
                const meta = plan ? (list.length ? list.length + (list.length > 1 ? ' y vont' : ' y va') : 'Personne pour l’instant') : (list.length ? list.length + (list.length > 1 ? ' sont chauds' : ' est chaud') : 'Pas encore de vote');
                return html`<li key=${e.id} style="display:grid;grid-template-columns:48px minmax(0,1fr);gap:10px;align-items:start">
                  <span style="padding-top:16px;font-size:16px;font-weight:800;line-height:1.2;font-variant-numeric:tabular-nums">${(e.time || '').replace(/^0(\d)/, '$1')}</span>
                  <div style=${'padding:12px 12px 12px 16px;border-radius:20px;display:flex;flex-direction:column;gap:4px;min-width:0;background:' + (plan ? 'var(--card)' : 'transparent') + ';border:1.5px ' + (plan ? 'solid var(--line)' : 'dashed var(--ink3)') + ';box-shadow:' + (plan ? '0 6px 18px var(--shadow)' : 'none')}>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span style=${'font-size:12px;font-weight:700;color:' + (plan ? 'var(--pritext)' : 'var(--acctext)')}>${plan ? 'C’est calé' : 'Idée à voter'}</span><span style="font-size:12px;color:var(--ink2)">${by}</span></div>
                    <button onClick=${() => this.openEvent(e)} aria-label=${'Modifier : ' + e.title} style="min-height:44px;padding:0;border:0;background:transparent;color:var(--ink);font:inherit;text-align:left;display:flex;align-items:center;font-weight:700;font-size:16px;line-height:1.3;cursor:pointer;overflow-wrap:anywhere">${e.title}</button>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px">
                      <span style="font-size:13px;color:var(--ink2)">${meta}</span>
                      <button onClick=${() => this.toggleEvent(e)} aria-pressed=${on} aria-label=${plan ? (on ? 'Je ne viens plus : ' : 'J’y vais : ') + e.title : (on ? 'Retirer mon vote : ' : 'Je suis chaud pour : ') + e.title} style=${'flex:none;min-height:44px;padding:0 14px;border-radius:12px;border:0;display:inline-flex;align-items:center;gap:6px;font:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;background:' + (on ? (plan ? 'var(--pri)' : '#d42a6a') : (plan ? 'var(--bg2)' : 'var(--accsoft)')) + ';color:' + (on ? '#ffffff' : (plan ? 'var(--pritext)' : 'var(--acctext)'))}>${!plan && Flame(on)}${plan ? (on ? 'J’y suis' : 'J’y vais') : 'Chaud · ' + list.length}</button>
                    </div>
                  </div>
                </li>`;
              })}
            </ol>`}
            ${!loading && !rows.length && html`<p style="margin:0;padding:24px 16px;border-radius:18px;background:var(--bg2);text-align:center;font-size:15px;color:var(--ink2)">Rien de prévu ce jour-là.</p>`}
            <button onClick=${() => this.openEvent(null)} style="min-height:52px;border-radius:16px;border:1.5px dashed var(--ink3);background:transparent;color:var(--pritext);display:flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-weight:700;font-size:15px;cursor:pointer">${Ico(I.plus, 20, 2.4)}Ajouter au ${dayName}</button>
          </div>
        </div>
      <//>`;
    }
    // Rappel « N nouvelles idées attendent ton vote » (accueil et programme).
    renderVotesBanner(pad) {
      const st = this.state, n = this.pendingIds().length;
      if (!n || (st.pop && st.pop.open) || this.phase() === 'fini' || !this.progReady) return null;
      return html`<div style=${'padding:' + pad}><button onClick=${() => this.openPop()} style="width:100%;display:flex;align-items:center;gap:12px;min-height:64px;padding:10px 10px 10px 12px;box-sizing:border-box;border-radius:20px;border:0;background:var(--accsoft);color:var(--ink);font:inherit;text-align:left;cursor:pointer">
        <span aria-hidden="true" style="width:40px;height:40px;flex:none;border-radius:13px;background:#d42a6a;color:#ffffff;display:grid;place-items:center">${Flame(true)}</span>
        <span style="flex:1;min-width:0;font-size:15px;line-height:1.35"><strong style="font-weight:700">${n + (n > 1 ? ' nouvelles idées' : ' nouvelle idée')}</strong> <span style="color:var(--ink2)">${n > 1 ? 'attendent' : 'attend'} ton vote</span></span>
        <span style="flex:none;min-height:40px;padding:0 14px;border-radius:12px;background:var(--pri);color:#ffffff;display:inline-flex;align-items:center;font-weight:700;font-size:14px">Voter</span>
      </button></div>`;
    }
    // Champ heure (sélecteur natif du téléphone).
    timeRow(v, onChange, aria) {
      return html`<label style="display:flex;align-items:center;gap:12px;min-height:56px;padding:0 16px;border-radius:16px;background:var(--bg2);font-size:15px;font-weight:600;color:var(--ink2)">Heure
        <input type="time" value=${v} onChange=${(e) => onChange(e.target.value)} aria-label=${aria} style="margin-left:auto;min-height:44px;border:0;background:transparent;color:var(--ink);font-family:inherit;font-size:18px;font-weight:800;text-align:right;outline:none" />
      </label>`;
    }

    // ---------------------------------------------------------------- publier
    renderPublier(t) {
      const st = this.state, p = st.pub, me = st.me, meAv = this.av(this.meP(), me);
      const names = st.people.filter((x) => x.status !== 'absent').map((x) => x.name);
      const forWho = p.forWho || names, author = p.author || me, payer = p.payer || me;
      const days = this.dayList();
      const xnames = this.expenseNames(p), sp = QL.split(p.amount, forWho, p.custom, xnames);
      const setCustom = (n, v) => { const c = Object.assign({}, p.custom); if (v == null) delete c[n]; else c[n] = v; return c; };
      let splitText = '', splitColor = 'var(--ink2)';
      const shareVals = sp.inc.map((n) => sp.shareC[n]), lo = Math.min.apply(null, shareVals.concat([Infinity])), hi = Math.max.apply(null, shareVals.concat([0]));
      if (!sp.A) splitText = 'Tape le montant, il se partage tout seul.';
      else if (!sp.inc.length) { splitText = 'Coche au moins une personne.'; splitColor = 'var(--acctext)'; }
      else if (sp.diff > 0) { splitText = 'Il manque ' + this.eur(sp.diff / 100) + ' dans la répartition.'; splitColor = 'var(--acctext)'; }
      else if (sp.diff < 0) { splitText = 'Il y a ' + this.eur(-sp.diff / 100) + ' de trop dans la répartition.'; splitColor = 'var(--acctext)'; }
      else if (sp.lockedN.length) splitText = 'Ajusté pour ' + this.listJoin(sp.lockedN) + ', le reste est réparti entre les autres.';
      else splitText = 'Parts égales' + NB + ': ' + this.eur(lo / 100) + ' chacun' + (hi !== lo ? ', à un centime près.' : '.');
      const chipRow = (list, cur, onPick, label) => html`<div role="radiogroup" aria-label=${label} style="display:flex;flex-wrap:wrap;gap:8px">${list.map(([val, lab]) => html`<button key=${val} role="radio" aria-checked=${cur === val} onClick=${() => onPick(val)} style=${S.chip(cur === val)}>${lab}</button>`)}</div>`;
      const field = (label, value, onInput, placeholder, extra) => html`<label style=${S.field}>${label}<input value=${value} onInput=${onInput} placeholder=${placeholder} style=${S.line + (extra || '')} /></label>`;
      return html`<${React.Fragment}>
        <div style="padding:calc(14px + env(safe-area-inset-top)) 20px 20px;color:var(--heroink)">
          <button onClick=${() => this.setState({ screen: st.prev && st.prev !== 'publier' ? st.prev : 'accueil' })} aria-label="Retour" style=${S.icoBtn + ';margin-left:-10px;color:var(--heroink)'}>${Ico(I.back, 24)}</button>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px"><h1 style=${S.h1}>${p.editId ? 'Modifier la dépense' : 'Nouvelle publication'}</h1><span aria-hidden="true" style=${S.tile(t.tileSoftBg, t.tileSoftFg)}>${Ico(I.pen, 24)}</span></div>
        </div>
        <div style="min-height:calc(100svh - 140px);box-sizing:border-box;display:flex;flex-direction:column;gap:22px;padding:var(--sheetpad) 20px calc(32px + env(safe-area-inset-bottom));background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          ${!p.editId && html`<div style="display:flex;flex-direction:column;gap:10px"><span style=${S.label}>Tu publies quoi${NB}?</span>
            <div role="radiogroup" aria-label="Type de publication" style="display:flex;flex-wrap:wrap;gap:8px">${[['photo', 'Photo ou vidéo'], ['quote', 'Dinguerie'], ['expense', 'Dépense'], ['idea', 'Idée']].map(([k, l]) => html`<button key=${k} role="radio" aria-checked=${p.type === k} onClick=${() => this.setPub({ type: k })} style=${S.chip(p.type === k, true) + ';min-height:44px;padding:0 16px'}>${l}</button>`)}</div>
          </div>`}
          ${p.type === 'photo' && html`<${React.Fragment}>
            <input ref=${this.fileRef} type="file" accept="image/*,video/*" multiple onChange=${(e) => { const files = Array.from(e.target.files || []).filter((f) => QM.kindOf(f)).map((f) => ({ file: f, video: QM.kindOf(f) === 'video', url: URL.createObjectURL(f) })); e.target.value = ''; this.setPub({ files: p.files.concat(files) }); }} style="display:none" />
            ${p.files.length ? html`<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
              ${p.files.map((f, i) => html`<span key=${f.url} style="position:relative;aspect-ratio:1;border-radius:16px;overflow:hidden;background:var(--bg2)">${f.video ? html`<${React.Fragment}><video src=${f.url + '#t=0.1'} muted=${true} playsInline=${true} preload="metadata" aria-label="Vidéo choisie" style="width:100%;height:100%;object-fit:cover"></video><span aria-hidden="true" style="position:absolute;left:6px;bottom:6px;width:26px;height:26px;border-radius:50%;background:rgba(21,26,59,.7);color:#ffffff;display:grid;place-items:center"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d=${I.play} /></svg></span><//>` : html`<img src=${f.url} alt="Photo choisie" style="width:100%;height:100%;object-fit:cover" />`}<button disabled=${st.busy} onClick=${() => { try { URL.revokeObjectURL(f.url); } catch (e) { /* rien */ } this.setPub({ files: p.files.filter((_, j) => j !== i) }); }} aria-label=${f.video ? 'Retirer cette vidéo' : 'Retirer cette photo'} style="position:absolute;top:4px;right:4px;width:32px;height:32px;border-radius:50%;border:0;background:rgba(21,26,59,.7);color:#ffffff;font-size:16px;line-height:1;cursor:pointer">×</button></span>`)}
              <button onClick=${() => this.fileRef.current && this.fileRef.current.click()} disabled=${st.busy} aria-label="Ajouter d’autres photos ou vidéos" style="aspect-ratio:1;border-radius:16px;border:1.5px dashed var(--ink3);background:transparent;color:var(--pritext);display:grid;place-items:center;cursor:pointer">${Ico(I.plus, 24, 2.4)}</button>
            </div>` : html`<div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:28px 20px;border-radius:24px;border:1.5px dashed var(--ink3);background:var(--bg2);text-align:center">
              <span aria-hidden="true" style=${S.tile('var(--card)', 'var(--pritext)', 56) + ';border-radius:18px'}>${Ico(I.image, 26)}</span>
              <span style="font-size:16px;font-weight:700">Balance tes photos et vidéos</span>
              <span style="font-size:13px;line-height:1.4;color:var(--ink2)">Plusieurs d’un coup${NB}: elles font un seul post, à faire glisser. Vidéos${NB}: 3 minutes max.</span>
              <button onClick=${() => this.fileRef.current && this.fileRef.current.click()} style="min-height:44px;padding:0 20px;border-radius:14px;border:0;background:var(--pri);color:#ffffff;font:inherit;font-weight:700;font-size:14px;cursor:pointer">Choisir dans ma galerie</button>
            </div>`}
            ${field('Légende', p.caption, (e) => this.setPub({ caption: e.target.value }), 'Raconte, sans balancer personne')}
            ${field('Où', p.place, (e) => this.setPub({ place: e.target.value }), 'Pont des Amours, le QG, le télésiège…')}
          <//>`}
          ${p.type === 'quote' && html`<${React.Fragment}>
            <label style=${S.field}>La phrase<textarea value=${p.text} onInput=${(e) => this.setPub({ text: e.target.value })} rows="3" placeholder="« On rentre à minuit, max. »" style=${S.line + ';font-size:20px;font-weight:700;line-height:1.35;padding:6px 0;resize:none'}></textarea></label>
            <div style="display:flex;flex-direction:column;gap:10px"><span style=${S.label}>Qui l’a dit</span>${chipRow(names.map((n) => [n, n]), author, (v) => this.setPub({ author: v }), 'Auteur')}</div>
            ${field('Quand', p.moment, (e) => this.setPub({ moment: e.target.value }), 'Samedi, 2 h du mat’')}
          <//>`}
          ${p.type === 'expense' && html`<${React.Fragment}>
            <div style="display:grid;grid-template-columns:minmax(0,1fr) 120px;gap:20px">
              ${field('Pour quoi', p.label, (e) => this.setPub({ label: e.target.value }), 'Courses raclette', ';min-width:0')}
              <label style=${S.field}>Montant<span style="display:flex;align-items:center;border-bottom:1.5px solid var(--line)"><input value=${p.amount} onInput=${(e) => this.setPub({ amount: e.target.value })} inputMode="decimal" placeholder="0,00" style="flex:1;min-width:0;min-height:44px;border:0;background:transparent;font:inherit;font-size:16px;font-weight:700;color:var(--ink);padding:0;outline:none" /><span style="font-size:16px;font-weight:700;color:var(--ink)">€</span></span></label>
            </div>
            <div style="display:flex;flex-direction:column;gap:10px"><span style=${S.label}>Payé par</span>${chipRow(xnames.map((n) => [n, n === me ? n + ' (toi)' : n]), payer, (v) => this.setPub({ payer: v }), 'Qui a payé')}</div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:32px"><span style=${S.label}>Pour qui, et combien</span>${Object.keys(p.custom || {}).length > 0 && html`<button onClick=${() => this.setPub({ custom: {} })} style="min-height:44px;padding:0;border:0;background:transparent;color:var(--pritext);font:inherit;font-size:13px;font-weight:700;cursor:pointer">Tout à parts égales</button>`}</div>
              <div role="group" aria-label="Répartition" style="display:flex;flex-direction:column;gap:4px">
                ${xnames.map((n) => {
                  const on = forWho.includes(n), typed = on && p.custom && p.custom[n] != null, locked = typed && String(p.custom[n]).trim() !== '', c = sp.shareC[n] || 0;
                  return html`<div key=${n} style=${'display:flex;align-items:center;gap:6px;min-height:52px;padding:2px 4px 2px 8px;border-radius:14px;background:' + (on ? 'var(--bg2)' : 'transparent')}>
                    <button onClick=${() => this.setPub({ forWho: on ? forWho.filter((x) => x !== n) : forWho.concat(n), custom: on ? setCustom(n, null) : p.custom })} aria-pressed=${on} style=${'flex:1;min-width:0;min-height:44px;padding:0;border:0;background:transparent;display:flex;align-items:center;gap:10px;text-align:left;font:inherit;font-size:15px;font-weight:600;cursor:pointer;color:' + (on ? 'var(--ink)' : 'var(--ink3)')}><span aria-hidden="true" style=${'width:22px;height:22px;flex:none;box-sizing:border-box;border-radius:7px;display:grid;place-items:center;color:#ffffff;border:2px solid ' + (on ? 'var(--pri)' : 'var(--ink3)') + ';background:' + (on ? 'var(--pri)' : 'transparent')}>${on && Ico(I.check, 12, 3.6)}</span>${n === me ? n + ' (toi)' : n}</button>
                    ${locked && html`<button onClick=${() => this.setPub({ custom: setCustom(n, null) })} aria-label=${'Remettre ' + n + ' à part égale'} style="width:36px;height:44px;flex:none;border:0;border-radius:10px;background:transparent;color:var(--pritext);display:grid;place-items:center;cursor:pointer">${Ico(I.replay, 18, 2.2)}</button>`}
                    ${on && html`<label style=${'display:flex;align-items:center;gap:4px;width:108px;height:44px;flex:none;padding:0 10px;box-sizing:border-box;border-radius:11px;background:var(--card);border:1.5px solid ' + (locked ? 'var(--pri)' : 'var(--line)')}><input value=${typed ? p.custom[n] : (sp.A ? this.num(c) : '')} onInput=${(e) => this.setPub({ custom: setCustom(n, e.target.value) })} onFocus=${(e) => { try { e.target.select(); } catch (x) { /* rien */ } }} inputMode="decimal" placeholder="0,00" aria-label=${'Part de ' + n + ', en euros'} style=${'flex:1;min-width:0;border:0;background:transparent;text-align:right;font:inherit;font-size:15px;padding:0;outline:none;font-variant-numeric:tabular-nums;font-weight:' + (locked ? 800 : 600) + ';color:' + (locked ? 'var(--ink)' : 'var(--ink2)')} /><span style="font-size:14px;font-weight:700;color:var(--ink2)">€</span></label>`}
                  </div>`;
                })}
              </div>
              <p style=${'margin:0;font-size:13px;font-weight:600;line-height:1.4;color:' + splitColor}>${splitText}</p>
            </div>
          <//>`}
          ${p.type === 'idea' && html`<${React.Fragment}>
            ${field('Ton idée', p.idea, (e) => this.setPub({ idea: e.target.value }), 'Luge de nuit au Semnoz' + NB + '?')}
            <div style="display:flex;flex-direction:column;gap:10px"><span style=${S.label}>Quel jour</span>${chipRow(days.map((d) => [d.key, this.dayShort(d.date) + ' ' + this.fd(d.date, { day: 'numeric' })]), p.iday || this.progDay(), (v) => this.setPub({ iday: v }), 'Jour')}</div>
            ${this.timeRow(p.itime, (v) => this.setPub({ itime: v }), 'Heure de l’idée')}
            <p style="margin:0;font-size:13px;color:var(--ink2)">Elle arrive direct dans le programme, la bande vote.</p>
          <//>`}
          <div style="margin-top:auto;display:flex;flex-direction:column;gap:14px">
            ${p.error && html`<p role="alert" style="margin:0;font-size:14px;font-weight:600;color:var(--acctext)">${p.error}</p>`}
            <div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:18px;background:var(--bg2)">${Av(meAv, 36, 15)}<span style="font-size:14px;line-height:1.35"><span style="color:var(--ink2)">Publié au nom de</span> <strong>${me}</strong></span></div>
            ${st.busy && p.files.some((f) => f.video) && html`<p role="status" style="margin:0;font-size:13px;font-weight:600;line-height:1.4;color:var(--ink2)">Garde l’appli ouverte${NB}: une vidéo peut prendre une minute.</p>`}
            <button onClick=${() => { if (!st.busy) this.publish(); }} disabled=${st.busy} style=${S.cta + ';min-height:58px;box-shadow:0 14px 28px rgba(63,81,230,.32);opacity:' + (st.busy ? 0.6 : 1)}>${st.busy ? (st.upText || 'Envoi en cours…') : (p.editId ? 'Enregistrer la dépense' : { photo: 'Publier', quote: 'Afficher au mur', expense: 'Ajouter la dépense', idea: 'Proposer l’idée' }[p.type])}</button>
          </div>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- tricount
    // Personnes qui comptent dans les comptes : la bande présente, plus toute personne déjà
    // citée dans une dépense ou un remboursement (même passée « absente » depuis).
    triNames() {
      const st = this.state, involved = new Set();
      st.expenses.forEach((e) => { involved.add(e.payer); (e.for || []).forEach((n) => involved.add(n)); Object.keys(e.shares || {}).forEach((n) => involved.add(n)); });
      (st.payments || []).forEach((r) => { involved.add(r.from); involved.add(r.to); });
      return st.people.filter((p) => p.status !== 'absent' || involved.has(p.name)).map((p) => p.name);
    }
    num(c) { return (Math.round(c) / 100).toFixed(2).replace('.', ','); }
    // Pour une dépense : la bande présente, plus les personnes déjà dans la dépense modifiée.
    expenseNames(p) {
      const st = this.state, base = st.people.filter((x) => x.status !== 'absent').map((x) => x.name);
      const old = p.editId ? st.expenses.find((x) => x.id === p.editId) : null;
      return QL.uniq(base.concat(old ? (old.for || []).concat(Object.keys(old.shares || {})) : []));
    }
    editExpense(id) {
      const e = this.state.expenses.find((x) => x.id === id); if (!e) return this.closeSheet();
      const forWho = e.shares && Object.keys(e.shares).length ? Object.keys(e.shares) : (e.for && e.for.length ? e.for.slice() : this.state.people.filter((p) => p.status !== 'absent').map((p) => p.name));
      this.go('publier', { pub: Object.assign({}, App.EMPTY_PUB, { type: 'expense', editId: id, label: e.label, amount: this.num(Math.round(e.amount * 100)), payer: e.payer, forWho, custom: QL.customFromShares(e.shares, (c) => this.num(c)) }) });
    }
    openPay(from, to, c) {
      this.setState({ payDraft: { from, to, due: c || 0, amount: c ? this.num(c) : '', method: 'Virement', manual: !c }, payError: '' });
      this.openSheet('pay', null);
    }
    setPay(patch) { this.setState((s) => ({ payDraft: Object.assign({}, s.payDraft, patch), payError: '' })); }
    savePay() {
      const st = this.state, d = st.payDraft; if (!d) return;
      const c = QL.cents(d.amount);
      if (!(c > 0)) return this.setState({ payError: 'Il manque le montant.' });
      if (!d.from || !d.to || d.from === d.to) return this.setState({ payError: 'Choisis deux personnes différentes.' });
      const r = { id: this.uid('r'), from: d.from, to: d.to, amount: c / 100, method: d.method, by: st.me || '', createdAt: Date.now() };
      this.commit('payments', (st.payments || []).concat(r), d.due && c < d.due ? 'Remboursement partiel enregistré. Il reste ' + this.eur((d.due - c) / 100) + '.' : 'Remboursement enregistré. Les comptes sont à jour.');
      this.closeSheet();
    }
    renderTricount(t) {
      const st = this.state, me = st.me, names = this.triNames();
      const td = QL.triData(names, st.expenses, st.payments || []);
      const myNet = td.bal[me] || 0, even = Math.abs(myNet) < 0.03;
      const active = st.people.filter((p) => p.status !== 'absent').map((p) => p.name);
      const pays = (st.payments || []).slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      const forLabel = (e) => { const sh = e.shares ? Object.keys(e.shares) : []; if (sh.length) return sh.length + (sh.length > 1 ? ' personnes' : ' personne') + ', parts ajustées'; const f = e.for || []; return !f.length || f.length === active.length ? 'toute la bande' : f.length + (f.length > 1 ? ' personnes' : ' personne'); };
      const duo = (a, b) => html`<span aria-hidden="true" style="display:flex;flex:none">${Av(this.av(this.pName(a), a), 38, 15, 'border:2px solid var(--card)')}<span style="margin-left:-10px">${Av(this.av(this.pName(b), b), 38, 15, 'border:2px solid var(--card)')}</span></span>`;
      return html`<${React.Fragment}>
        <div style="padding:calc(20px + env(safe-area-inset-top)) 20px 24px;color:var(--heroink);display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
          <div style="display:flex;flex-direction:column;gap:6px"><h1 style=${S.h1}>Les comptes</h1><p style=${S.sub}>Qui doit quoi, sans se fâcher.</p></div>
          <span aria-hidden="true" style=${S.tile(t.tileSoftBg, t.tileSoftFg)}>${Ico(I.euro, 24)}</span>
        </div>
        <div style="min-height:70vh;display:flex;flex-direction:column;gap:28px;padding:var(--sheetpad) 20px 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          <div style="position:relative;overflow:hidden;padding:22px;border-radius:28px;background:#3f51e6;color:#ffffff;display:flex;flex-direction:column;gap:16px;box-shadow:0 16px 32px rgba(63,81,230,.28)">
            <span aria-hidden="true" style="position:absolute;right:-50px;top:-60px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.10)"></span>
            <div style="position:relative;display:flex;flex-direction:column;gap:4px"><span style="font-size:14px;font-weight:600;color:#eef0ff">Total du week-end</span><span style="font-size:38px;font-weight:800;letter-spacing:-0.03em;font-variant-numeric:tabular-nums">${this.eur(td.total)}</span></div>
            <div style="position:relative;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
              <div style="padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.14);display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:600;color:#eef0ff">Ta part</span><span style="font-size:18px;font-weight:800;font-variant-numeric:tabular-nums">${this.eur(td.owed[me] || 0)}</span></div>
              <div style="padding:12px 14px;border-radius:18px;background:rgba(255,255,255,.14);display:flex;flex-direction:column;gap:2px"><span style="font-size:12px;font-weight:600;color:#eef0ff">Tu as payé</span><span style="font-size:18px;font-weight:800;font-variant-numeric:tabular-nums">${this.eur(td.paid[me] || 0)}</span></div>
            </div>
            <div style="position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:18px;background:#ffffff;color:#151a3b"><span style="font-size:14px;font-weight:600">${even ? 'Tu es à jour' : myNet >= 0 ? 'On te doit' : 'Tu dois'}</span><span style=${'font-size:18px;font-weight:800;font-variant-numeric:tabular-nums;color:' + (even ? '#151a3b' : myNet >= 0 ? '#3f51e6' : '#c81e5c')}>${this.eur(Math.abs(myNet))}</span></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px"><h2 style=${S.h2}>Qui rembourse qui</h2><button onClick=${() => this.openPay(me, names.find((n) => n !== me) || '', 0)} style="min-height:44px;padding:0;border:0;background:transparent;color:var(--pritext);font:inherit;font-size:14px;font-weight:700;cursor:pointer">Autre remboursement</button></div>
            ${td.transfers.map((x) => { const mine = x.from === me || x.to === me; return html`<div key=${x.from + '>' + x.to} style=${'display:flex;align-items:center;gap:12px;min-height:68px;box-sizing:border-box;padding:10px 10px 10px 14px;border-radius:22px;background:' + (mine ? 'var(--card)' : 'var(--bg2)') + ';border:1px solid ' + (mine ? 'var(--line)' : 'transparent')}>
              ${duo(x.from, x.to)}
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.3">
                <span style="font-size:14px">${x.from === me ? html`<strong>Tu</strong> <span style="color:var(--ink2)">dois à</span> <strong>${x.to}</strong>` : x.to === me ? html`<strong>${x.from}</strong> <span style="color:var(--ink2)">te doit</span>` : html`<strong>${x.from}</strong> <span style="color:var(--ink2)">doit à</span> <strong>${x.to}</strong>`}</span>
                <span style=${'font-size:16px;font-weight:800;font-variant-numeric:tabular-nums;color:' + (x.to === me ? 'var(--pritext)' : x.from === me ? 'var(--acctext)' : 'var(--ink)')}>${this.eur(x.c / 100)}</span>
              </span>
              <button onClick=${() => this.openPay(x.from, x.to, x.c)} aria-label=${'Enregistrer le remboursement de ' + x.from + ' à ' + x.to} style=${'flex:none;min-height:44px;padding:0 12px;border-radius:12px;border:0;font:inherit;font-size:13px;font-weight:700;cursor:pointer;background:' + (x.from === me ? 'var(--pri)' : 'var(--prisoft)') + ';color:' + (x.from === me ? '#ffffff' : 'var(--pritext)')}>${x.from === me ? 'Rembourser' : x.to === me ? 'J’ai reçu' : 'C’est réglé'}</button>
            </div>`; })}
            ${!td.transfers.length && html`<p style="margin:0;padding:20px;border-radius:20px;background:var(--bg2);text-align:center;font-size:15px;color:var(--ink2)">${st.expenses.length ? 'Tout le monde est à jour. Miracle.' : 'Aucune dépense pour l’instant. Profitez-en.'}</p>`}
          </div>
          ${pays.length > 0 && html`<div style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px"><h2 style=${S.h2}>Déjà remboursé</h2><span style="font-size:13px;font-weight:600;color:var(--ink2)">${this.eur(pays.reduce((a, r) => a + (Number(r.amount) || 0), 0))}</span></div>
            ${pays.map((r) => html`<div key=${r.id} style="display:flex;align-items:center;gap:12px;min-height:64px;box-sizing:border-box;padding:10px 4px 10px 12px;border-radius:22px;border:1.5px dashed var(--line)">
              <span aria-hidden="true" style=${S.tile('var(--prisoft)', 'var(--pritext)', 42) + ';border-radius:14px'}>${Ico(I.check, 20, 2.6)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.3"><span style="font-size:14px;font-weight:700">${r.from === me ? 'Tu as remboursé ' + r.to : r.to === me ? r.from + ' t’a remboursé' : r.from + ' a remboursé ' + r.to}</span><span style="font-size:12px;color:var(--ink2)">${(r.method || 'Remboursement') + ' · ' + this.ago(r.createdAt)}</span></span>
              <span style="flex:none;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">${this.eur(r.amount)}</span>
              <button onClick=${() => this.openSheet('actions', { kind: 'payment', id: r.id })} aria-label=${'Options du remboursement de ' + r.from + ' à ' + r.to} style=${S.icoBtn + ';width:40px;border-radius:12px'}>${Dots()}</button>
            </div>`)}
          </div>`}
          <div style="display:flex;flex-direction:column;gap:12px">
            <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px"><h2 style=${S.h2}>Les dépenses</h2><button onClick=${() => this.go('publier', { pub: Object.assign({}, App.EMPTY_PUB, { type: 'expense' }) })} style="min-height:44px;padding:0;border:0;background:transparent;color:var(--pritext);font:inherit;font-size:14px;font-weight:700;cursor:pointer">Ajouter</button></div>
            ${st.expenses.slice().sort((a, b) => (b.at || 0) - (a.at || 0)).map((e) => html`<div key=${e.id} style="display:flex;align-items:center;gap:12px;min-height:72px;box-sizing:border-box;padding:12px 4px 12px 12px;border-radius:22px;background:var(--bg2)">
              <span aria-hidden="true" style=${S.tile('var(--card)', 'var(--acc)', 46)}>${Ico(I.euro, 22)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.3"><span style="font-size:15px;font-weight:700">${e.label}</span><span style="font-size:13px;color:var(--ink2)">Payé par ${e.payer === me ? 'toi' : e.payer} · pour ${forLabel(e)}</span></span>
              <span style="flex:none;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">${this.eur(e.amount)}</span>
              <button onClick=${() => this.openSheet('actions', { kind: 'expense', id: e.id })} aria-label=${'Options de la dépense ' + e.label} style=${S.icoBtn + ';width:40px;border-radius:12px'}>${Dots()}</button>
            </div>`)}
          </div>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- moi
    renderMoi(t, phase) {
      const st = this.state, me = st.me, p = this.meP(), meAv = this.av(p, me);
      if (!st.fiche && p) setTimeout(() => this.loadFiche(), 0);
      const myPhotos = this.posts().filter((x) => x.by === me), myShots = myPhotos.reduce((a, x) => a.concat(x.media), []), myQuotes = st.quotes.filter((x) => (x.by || x.author) === me);
      const cultes = myPhotos.concat(myQuotes).reduce((a, x) => a + (x.likes || []).length, 0);
      const info = this.infoRow(), canEdit = !!(p && p.orga), d = st.infosDraft || info;
      const ann = this.annonceRow();
      const stLabel = (App.STATUS.find((x) => x[0] === (p && p.status)) || ['', 'À préciser'])[1];
      const moveSum = (dk, tk) => p && p[dk] ? this.dayLabel(p[dk]) + (p[tk] ? ', ' + this.fmtTime(p[tk]) : '') : 'à préciser';
      const ficheChips = [['Je viens', stLabel]].concat(!p || p.status === 'absent' ? [] : [['J’arrive', moveSum('arriveDay', 'arriveTime')], ['Je repars', moveSum('leaveDay', 'leaveTime')]].concat((p.tags || []).length ? [['Je ramène', p.tags.join(', ')]] : []));
      const annSub = ann.status === 'sent' ? 'Envoyée ' + this.ago(ann.sentAt) : ann.status === 'planned' ? 'Planifiée : ' + this.annWhenLabel(ann.at) : 'La notif « propose tes idées », une seule fois';
      const copyLabel = (key, base) => st.copied === key ? 'Copié' : base;
      const row = (label, sub, icon, color, onClick, sw) => html`<button onClick=${onClick} role=${sw === undefined ? undefined : 'switch'} aria-checked=${sw === undefined ? undefined : sw} style="display:flex;align-items:center;gap:12px;min-height:60px;padding:8px 12px;border-radius:18px;border:0;background:var(--bg2);color:var(--ink);font:inherit;text-align:left;cursor:pointer">
        <span aria-hidden="true" style=${S.tile('var(--card)', color, 42) + ';border-radius:14px'}>${Ico(icon, 22)}</span>
        <span style="flex:1;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:15px;font-weight:700">${label}</span>${sub && html`<span style="font-size:12px;color:var(--ink2)">${sub}</span>`}</span>
        ${sw === undefined ? Ico(I.chevron, 18, 2, 'color:var(--ink3)') : html`<span aria-hidden="true" style=${'width:48px;height:28px;flex:none;border-radius:999px;padding:3px;box-sizing:border-box;display:flex;transition:background-color var(--qg-base) var(--qg-ease);background:' + (sw ? 'var(--pri)' : 'var(--ink3)')}><span style=${'width:22px;height:22px;border-radius:50%;background:#ffffff;box-shadow:0 2px 6px rgba(21,26,59,.25);transition:transform var(--qg-base) var(--qg-ease);transform:translateX(' + (sw ? 20 : 0) + 'px)'}></span></span>`}
      </button>`;
      return html`<${React.Fragment}>
        <div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:calc(28px + env(safe-area-inset-top)) 20px 24px;text-align:center;color:var(--heroink)">
          <span style="width:104px;height:104px;border-radius:50%;padding:4px;box-sizing:border-box;background:linear-gradient(135deg,#3f51e6,#ff4f8b)">${Av(meAv, 96, 36, 'width:100%;height:100%;border:4px solid var(--app);box-sizing:border-box')}</span>
          <h1 style="margin:4px 0 0;font-size:26px;font-weight:800;letter-spacing:-0.02em">${me}</h1>
          <div style="display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:8px;font-size:14px;color:var(--heroink2)">${p && p.badge && html`<span style="padding:5px 12px;border-radius:999px;background:#ffe8f0;color:#c81e5c;font-size:12px;font-weight:700">${p.badge}</span>`}<span>${p && p.from ? 'Part de ' + p.from : 'Ville à préciser'}</span></div>
          <button onClick=${() => { this.loadFiche(); this.go('profil'); }} style="min-height:40px;padding:0 16px;border-radius:12px;border:0;background:var(--herosoft);color:var(--heroink);font:inherit;font-weight:700;font-size:13px;cursor:pointer">Modifier le profil</button>
        </div>
        <div style="min-height:70vh;display:flex;flex-direction:column;gap:16px;padding:var(--sheetpad) 20px 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          <div style=${S.card + ';border-radius:22px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:14px 6px;text-align:center'}>
            ${[[myQuotes.length, 'dinguerie' + (myQuotes.length > 1 ? 's' : '')], [myShots.length, myShots.some((m) => m.type === 'video') ? 'photos et vidéos' : 'photo' + (myShots.length > 1 ? 's' : '')], [cultes, cultes > 1 ? 'cultes reçus' : 'culte reçu']].map(([v, l]) => html`<span key=${l} style="display:flex;flex-direction:column;gap:2px"><span style="font-size:20px;font-weight:800">${v}</span><span style="font-size:12px;font-weight:600;color:var(--ink2)">${l}</span></span>`)}
          </div>
          <div style=${S.card + ';display:flex;flex-direction:column;gap:12px;padding:18px 18px 16px'}>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><div style="display:flex;flex-direction:column;gap:2px"><h2 style=${S.h2}>Ma fiche</h2><span style="font-size:12px;font-weight:600;color:var(--ink2)">Vue par toute la bande</span></div><button onClick=${() => { this.loadFiche(); this.openSheet('fiche', null); }} style="flex:none;min-height:44px;padding:0 14px;border-radius:12px;border:0;background:var(--prisoft);color:var(--pritext);font:inherit;font-weight:700;font-size:13px;cursor:pointer">Modifier</button></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${ficheChips.map(([k, v]) => html`<span key=${k} style="display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:0 12px;border-radius:999px;background:var(--bg2);font-size:13px;font-weight:700"><span style="font-weight:600;color:var(--ink2)">${k}</span>${v}</span>`)}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;padding:20px;border-radius:26px;background:var(--bg2)">
            <div style="display:flex;align-items:center;justify-content:space-between"><h2 style=${S.h2}>Infos du QG</h2>${canEdit && html`<button onClick=${() => this.setState({ infosEdit: !st.infosEdit, infosDraft: st.infosEdit ? null : Object.assign({}, info) })} style="min-height:36px;padding:0 12px;border-radius:12px;border:0;background:var(--card);color:var(--pritext);font:inherit;font-weight:700;font-size:13px;cursor:pointer">${st.infosEdit ? 'Fermer' : 'Modifier'}</button>`}</div>
            ${st.infosEdit && html`<div style="display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:20px;background:var(--card)">
              <label style=${S.field}>Adresse<input value=${d.address} onInput=${(e) => this.setState({ infosDraft: Object.assign({}, d, { address: e.target.value }) })} style=${S.line + ';font-size:15px'} /></label>
              <label style=${S.field}>Nom du wifi<input value=${d.wifiName} onInput=${(e) => this.setState({ infosDraft: Object.assign({}, d, { wifiName: e.target.value }) })} style=${S.line + ';font-size:15px'} /></label>
              <label style=${S.field}>Mot de passe du wifi<input value=${d.wifiPass} onInput=${(e) => this.setState({ infosDraft: Object.assign({}, d, { wifiPass: e.target.value }) })} style=${S.line + ';font-size:15px'} /></label>
              <label style=${S.field}>Lien du groupe WhatsApp<input value=${d.waLink || ''} type="url" inputMode="url" placeholder="https://chat.whatsapp.com/…" onInput=${(e) => this.setState({ infosDraft: Object.assign({}, d, { waLink: e.target.value }) })} style=${S.line + ';font-size:15px'} /></label>
              <button onClick=${() => this.saveInfos()} style=${S.cta + ';min-height:46px;border-radius:14px;font-size:15px'}>Enregistrer les infos</button>
            </div>`}
            <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:20px;background:var(--card)">
              <span aria-hidden="true" style=${S.tile('var(--prisoft)', 'var(--pritext)', 44) + ';border-radius:14px'}>${Ico(I.pin, 22)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:12px;font-weight:600;color:var(--ink2)">Adresse</span><span style="font-size:15px;font-weight:700">${info.address}</span></span>
              <button onClick=${() => this.copy(info.address, 'addr')} style="min-height:40px;padding:0 12px;border-radius:12px;border:0;background:var(--bg2);color:var(--pritext);font:inherit;font-weight:700;font-size:13px;cursor:pointer">${copyLabel('addr', 'Copier')}</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:12px;padding:12px;border-radius:20px;background:var(--card)">
              <div style="display:flex;align-items:center;gap:12px"><span aria-hidden="true" style=${S.tile('var(--accsoft)', 'var(--acc)', 44) + ';border-radius:14px'}>${Ico(I.wifi, 22)}</span><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:12px;font-weight:600;color:var(--ink2)">Wifi</span><span style="font-size:15px;font-weight:700;overflow-wrap:anywhere">${info.wifiName || 'Romain le complète bientôt'}</span></span></div>
              ${info.wifiPass && html`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:14px;background:var(--bg2)">
                <span style="display:flex;flex-direction:column;gap:1px;line-height:1.3;min-width:0"><span style="font-size:12px;font-weight:600;color:var(--ink2)">Mot de passe</span><span style="font-size:15px;font-weight:700;overflow-wrap:anywhere">${st.wifiShown ? info.wifiPass : '••••••••'}</span></span>
                <span style="display:flex;gap:6px;flex:none">
                  <button onClick=${() => this.setState({ wifiShown: !st.wifiShown })} aria-pressed=${st.wifiShown} aria-label=${st.wifiShown ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} style="width:40px;height:40px;border-radius:12px;border:0;background:var(--card);color:var(--pritext);display:grid;place-items:center;cursor:pointer">${Ico(I.eye, 20)}</button>
                  <button onClick=${() => this.copy(info.wifiPass, 'wifi')} style="min-height:40px;padding:0 12px;border-radius:12px;border:0;background:var(--pri);color:#ffffff;font:inherit;font-weight:700;font-size:13px;cursor:pointer">${copyLabel('wifi', 'Copier')}</button>
                </span>
              </div>`}
            </div>
            ${info.waLink ? html`<a href=${info.waLink} target="_blank" rel="noopener" style="display:flex;align-items:center;gap:12px;min-height:68px;padding:12px 14px 12px 12px;box-sizing:border-box;border-radius:20px;background:var(--card);color:var(--ink);text-decoration:none">
              <span aria-hidden="true" style=${S.tile('#dff5e8', '#16723f', 44) + ';border-radius:14px'}>${Ico(I.chat, 22)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:15px;font-weight:700">Groupe WhatsApp</span><span style="font-size:12px;color:var(--ink2)">La discussion de la bande</span></span>
              <span style="flex:none;min-height:40px;padding:0 14px;border-radius:12px;background:#16723f;color:#ffffff;display:inline-flex;align-items:center;font-weight:700;font-size:13px">Ouvrir</span>
            </a>` : html`<button onClick=${() => { if (canEdit) this.setState({ infosEdit: true, infosDraft: Object.assign({}, info) }); else this.flash('L’orga n’a pas encore ajouté le lien.'); }} style="display:flex;align-items:center;gap:12px;min-height:68px;padding:12px 14px 12px 12px;box-sizing:border-box;border-radius:20px;border:0;background:var(--card);color:var(--ink);font:inherit;text-align:left;cursor:pointer">
              <span aria-hidden="true" style=${S.tile('#dff5e8', '#16723f', 44) + ';border-radius:14px'}>${Ico(I.chat, 22)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:15px;font-weight:700">Groupe WhatsApp</span><span style="font-size:12px;color:var(--ink2)">${canEdit ? 'Colle le lien d’invitation dans Modifier' : 'L’orga n’a pas encore ajouté le lien'}</span></span>
            </button>`}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <h2 style=${S.h2 + ';margin:8px 0 4px'}>Plus</h2>
            ${row('Les spots', (QL.STATIC_SPOTS.length + (st.spots || []).length) + ' adresses autour du QG', I.map, 'var(--pritext)', () => this.go('carte'))}
            ${row('Tirage au sort', 'La roue désigne qui s’y colle', I.wheel, 'var(--acc)', () => this.go('roue'))}
            ${row('La playlist', (st.tracks || []).length + ((st.tracks || []).length > 1 ? ' sons proposés' : ' son proposé'), I.music, 'var(--acc)', () => this.go('playlist'))}
            ${row('Notifications', st.notifOn ? '' : 'Coupées sur ce téléphone', I.bell, 'var(--pritext)', () => { if (st.notifOn) this.disableNotifs(); else this.enableNotifs(); }, !!st.notifOn)}
            ${canEdit && row('Secret Santa', this.santaRow() ? this.santaSeen().length + ' sur ' + QL.SANTA.players.length + ' ont ouvert leur cadeau' : 'Former les duos et tirer au sort', I.gift, 'var(--acc)', () => { this.setState({ santaConfirm: false }); this.openSheet('santa', null); })}
            ${canEdit && row('Relancer la bande pour les idées', annSub, I.bulb, 'var(--acc)', () => { this.setState({ annError: '', annConfirm: false }); this.openSheet('annonce', null); })}
            ${row('Mode sombre', st.dark ? 'Activé' : 'Désactivé', I.moon, 'var(--pritext)', () => { this.save('dark', !st.dark); this.setState({ dark: !st.dark }); }, !!st.dark)}
            ${row('Se déconnecter', 'Retour à la page d’entrée', I.logout, 'var(--ink2)', () => this.logout())}
          </div>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- profil
    renderProfil(t) {
      const st = this.state, pr = st.prof, p = this.meP();
      if (!pr) { setTimeout(() => this.loadFiche(), 0); return null; }
      const a = Object.assign(this.av(p, st.me), { photo: pr.photo });
      return html`<${React.Fragment}>
        <div style="padding:calc(14px + env(safe-area-inset-top)) 20px 20px;color:var(--heroink)">
          <button onClick=${() => this.go('moi')} aria-label="Retour à mon profil" style=${S.icoBtn + ';margin-left:-10px;color:var(--heroink)'}>${Ico(I.back, 24)}</button>
          <h1 style=${S.h1 + ';margin-top:8px'}>Mon profil</h1>
        </div>
        <div style="min-height:calc(100svh - 140px);box-sizing:border-box;display:flex;flex-direction:column;gap:24px;padding:var(--sheetpad) 20px calc(32px + env(safe-area-inset-bottom));background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          <input ref=${this.avatarRef} type="file" accept="image/*" onChange=${(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; this.onAvatar(f); }} style="display:none" />
          <div style="display:flex;align-items:center;gap:16px">
            ${Av(a, 96, 34, 'box-shadow:0 0 0 4px var(--prisoft)')}
            <div style="display:flex;flex-direction:column;gap:8px">
              <button onClick=${() => this.avatarRef.current && this.avatarRef.current.click()} disabled=${st.busy} style="min-height:44px;padding:0 16px;border-radius:14px;border:0;background:var(--pri);color:#ffffff;font:inherit;font-weight:700;font-size:14px;cursor:pointer">${st.busy ? 'Envoi…' : pr.photo ? 'Changer la photo' : 'Ajouter une photo'}</button>
              ${pr.photo && html`<button onClick=${() => this.setState({ prof: Object.assign({}, pr, { photo: '', photoPath: '' }) })} style="min-height:40px;padding:0 14px;border-radius:12px;border:0;background:var(--bg2);color:var(--acctext);font:inherit;font-weight:700;font-size:13px;cursor:pointer">Retirer la photo</button>`}
            </div>
          </div>
          <label style=${S.field}>Mon titre<input value=${pr.badge} onInput=${(e) => this.setState({ prof: Object.assign({}, pr, { badge: e.target.value.slice(0, 32) }) })} placeholder="Ex. : Chef raclette" style=${S.line + ';font-size:17px;font-weight:700'} /></label>
          <div style="display:flex;flex-direction:column;gap:10px"><span style=${S.label}>Des idées de titre</span><div style="display:flex;flex-wrap:wrap;gap:8px">${App.TITLES.map((x) => html`<button key=${x} aria-pressed=${pr.badge === x} onClick=${() => this.setState({ prof: Object.assign({}, pr, { badge: x }) })} style=${S.chip(pr.badge === x)}>${x}</button>`)}</div></div>
          <label style=${S.field}>Je pars de<input value=${pr.from} onInput=${(e) => this.setState({ prof: Object.assign({}, pr, { from: e.target.value }) })} placeholder="Ta ville" style=${S.line} /></label>
          <button onClick=${() => this.saveProfil()} disabled=${st.busy} style=${S.cta + ';margin-top:auto;min-height:58px'}>Enregistrer mon profil</button>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- playlist
    renderPlaylist(t) {
      const st = this.state, me = st.me, tracks = (st.tracks || []).slice().sort((a, b) => (b.votes || []).length - (a.votes || []).length);
      return html`<${React.Fragment}>
        <div style="padding:calc(14px + env(safe-area-inset-top)) 20px 20px;color:var(--heroink)">
          <button onClick=${() => this.go('moi')} aria-label="Retour" style=${S.icoBtn + ';margin-left:-10px;color:var(--heroink)'}>${Ico(I.back, 24)}</button>
          <h1 style=${S.h1 + ';margin-top:8px'}>La playlist</h1>
        </div>
        <div style="min-height:70vh;display:flex;flex-direction:column;gap:22px;padding:var(--sheetpad) 20px 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          <div style="position:relative;overflow:hidden;padding:22px;border-radius:28px;background:linear-gradient(135deg,#5a48d6,#d42a6a);color:#ffffff;display:flex;flex-direction:column;gap:12px">
            <span aria-hidden="true" style="position:absolute;right:-30px;top:-30px;width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.12)"></span>
            <span aria-hidden="true" style="position:relative;width:48px;height:48px;border-radius:16px;background:rgba(255,255,255,.2);display:grid;place-items:center">${Ico(I.music, 24)}</span>
            <span style="position:relative;font-size:22px;font-weight:800">Le son du QG</span>
            <span style="position:relative;font-size:13px;font-weight:600;color:#ffe3ee">${tracks.length} son${tracks.length > 1 ? 's' : ''} proposé${tracks.length > 1 ? 's' : ''} par la bande</span>
            ${st.playlistUrl && html`<a href=${st.playlistUrl} target="_blank" rel="noopener" style="position:relative;align-self:flex-start;min-height:44px;padding:0 16px;border-radius:14px;background:#ffffff;color:#5a48d6;display:inline-flex;align-items:center;font-weight:700;font-size:14px;text-decoration:none">Ouvrir la playlist ↗</a>`}
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            <span style=${S.label}>${st.playlistUrl ? 'Changer le lien de la playlist' : 'Colle le lien de la playlist (Spotify, Deezer…)'}</span>
            <div style="display:flex;gap:8px"><input value=${st.plDraft} onInput=${(e) => this.setState({ plDraft: e.target.value })} placeholder="https://open.spotify.com/playlist/…" aria-label="Lien de la playlist" style=${S.box + ';flex:1;min-width:0;font-size:14px'} />
              <button onClick=${() => { const u = st.plDraft.trim(); if (!/^https?:\/\/\S+$/.test(u)) return this.flash('Colle un lien complet, qui commence par https://'); this.commit('playlistUrl', u, 'Playlist enregistrée. Montez le son.'); this.setState({ plDraft: '' }); }} style="min-height:46px;padding:0 16px;border-radius:14px;border:0;background:var(--pri);color:#ffffff;font:inherit;font-weight:700;font-size:14px;cursor:pointer">OK</button></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px">
            <h2 style=${S.h2}>Les sons proposés</h2>
            ${tracks.map((x) => { const on = (x.votes || []).includes(me); return html`<div key=${x.id} style="display:flex;align-items:center;gap:12px;min-height:64px;padding:8px 8px 8px 12px;border-radius:18px;background:var(--bg2)">
              <span aria-hidden="true" style=${S.tile('var(--card)', 'var(--acc)', 42) + ';border-radius:13px'}>${Ico(I.music, 20)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.3"><span style="font-size:14px;font-weight:700">${x.title}</span><span style="font-size:12px;color:var(--ink2)">${(x.artist || 'Artiste mystère') + ' · proposé par ' + (x.by === me ? 'toi' : x.by)}</span></span>
              <button onClick=${() => this.toggleIn('tracks', x.id, 'votes')} aria-pressed=${on} aria-label=${(on ? 'Retirer mon vote pour ' : 'Voter pour ') + x.title} style=${'flex:none;min-width:52px;min-height:40px;padding:0 10px;border-radius:12px;border:0;font:inherit;font-weight:800;font-size:13px;cursor:pointer;background:' + (on ? 'var(--pri)' : 'var(--card)') + ';color:' + (on ? '#ffffff' : 'var(--pritext)')}>+${(x.votes || []).length}</button>
              ${x.by === me && html`<button onClick=${() => this.commit('tracks', st.tracks.filter((y) => y.id !== x.id), 'Son retiré. Personne ne saura.')} aria-label=${'Retirer ' + x.title} style=${S.icoBtn + ';width:36px;font-size:18px'}>×</button>`}
            </div>`; })}
            ${!tracks.length && html`<p style="margin:0;padding:18px;border-radius:18px;background:var(--bg2);text-align:center;font-size:14px;color:var(--ink2)">Aucun son pour l’instant. Lance la soirée.</p>`}
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:22px;border:1.5px dashed var(--ink3)">
            <span style="font-size:15px;font-weight:700">Propose un son</span>
            <input value=${st.tTitle} onInput=${(e) => this.setState({ tTitle: e.target.value })} placeholder="Titre" aria-label="Titre du son" style=${S.box} />
            <input value=${st.tArtist} onInput=${(e) => this.setState({ tArtist: e.target.value })} placeholder="Artiste" aria-label="Artiste" style=${S.box} />
            <button onClick=${() => { const title = st.tTitle.trim(); if (!title) return this.flash('Il manque le titre.'); this.commit('tracks', (st.tracks || []).concat({ id: this.uid('t'), title, artist: st.tArtist.trim(), by: me, votes: [me], at: Date.now() }), 'Son ajouté.'); this.setState({ tTitle: '', tArtist: '' }); }} style=${S.cta + ';min-height:46px;border-radius:14px;font-size:15px'}>Ajouter à la playlist</button>
          </div>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- Secret Santa
    // L'orga lance depuis Moi (ligne info « santa » : { status: 'open', at, by }). Le duo et la personne
    // à gâter viennent de la fonction Netlify « santa » : le tirage n'est ni dans la base ni dans le
    // code. La base sait seulement qui a ouvert son cadeau : une ligne « santa-vu-Prénom » chacun,
    // pour que neuf ouvertures en même temps ne s'écrasent pas.
    santaRow() { return (this.state.info || []).find((x) => x.id === 'santa') || null; }
    santaOn() { const r = this.santaRow(); return !!(r && r.status === 'open' && QL.SANTA.players.includes(this.state.me)); }
    santaSeen() { const ids = (this.state.info || []).map((x) => x.id); return QL.SANTA.players.filter((n) => ids.includes('santa-vu-' + n)); }
    santaOpened() { return this.santaSeen().includes(this.state.me); }
    setSanta(patch) { this.setState((s) => ({ santa: Object.assign({}, s.santa, patch) })); }
    santaStep(step) { try { window.scrollTo(0, 0); } catch (e) { /* rien */ } this.setSanta({ step, shown: false }); }
    async santaCall(body) {
      const r = await fetch('/.netlify/functions/santa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error('santa ' + r.status);
      return r.json();
    }
    goSanta() {
      const seen = this.santaOpened();
      this.setState({ santa: { step: seen ? 'recap' : 'duo', stage: seen ? 2 : 0, shown: false, data: null, err: '' } });
      this.go('santa'); this.loadSanta();
    }
    // Gardé sur le téléphone après la première lecture : ça s'ouvre même sans réseau.
    async loadSanta() {
      const me = this.state.me, key = 'santa:' + me + ':' + ((this.santaRow() || {}).at || 0), kept = this.load(key, null);
      this.setSanta({ err: '' });
      try {
        const data = kept && kept.cible ? kept : await this.santaCall({ nom: me });
        if (!kept) this.save(key, data);
        if (this.state.me === me) this.setSanta({ data });
      } catch (e) { this.setSanta({ err: 'Impossible d’aller chercher ton cadeau. Vérifie ta connexion.' }); }
    }
    openGift() {
      const s = this.state.santa; if (s.stage || !s.data) return;
      const done = () => { this.setSanta({ stage: 2 }); this.markSanta(); };
      if (this.reduced) return done();
      this.setSanta({ stage: 1 });
      const el = this.rootRef.current && this.rootRef.current.querySelector('[data-shake]');
      try {
        el.getAnimations().forEach((a) => a.cancel());
        el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-7deg) scale(1.03)' }, { transform: 'rotate(7deg) scale(1.05)' }, { transform: 'rotate(-6deg) scale(1.06)' }, { transform: 'rotate(5deg) scale(1.07)' }, { transform: 'rotate(0) scale(1.08)' }], { duration: 560, easing: 'ease-in-out' });
      } catch (e) { /* rien */ }
      clearTimeout(this.santaT); this.santaT = setTimeout(done, 560);
    }
    async markSanta() {
      const me = this.state.me; if (!QL.SANTA.players.includes(me)) return;
      try {
        await this.store.addIfMissing('info', [{ id: 'santa-vu-' + me, at: Date.now() }]);
        this.setState({ info: this.store.snapshot('info') });
      } catch (e) { /* on le notera à la prochaine ouverture */ }
    }
    // Lancement par l'orga : on vérifie le tirage, on ouvre, on ajoute la remise au programme, on prévient.
    async launchSanta() {
      if (this.state.busy) return;
      if (!this.state.santaConfirm) return this.setState({ santaConfirm: true });
      const me = this.state.me; this.setState({ busy: true });
      try {
        const v = await this.santaCall({ verifier: true }); if (!v.ok) throw new Error('tirage');
        await this.store.addIfMissing('info', [{ id: 'santa', status: 'open', at: Date.now(), by: me }]);
        this.setState({ info: this.store.snapshot('info') });
        try { await this.store.addIfMissing('events', [{ id: 'santa-remise', day: QL.SANTA.day, time: QL.SANTA.time, title: 'Secret Santa, on s’offre les cadeaux', kind: 'plan', by: me, going: QL.SANTA.players.slice(), votes: [], seen: [], createdAt: Date.now() }]); } catch (e) { /* la carte de l'accueil donne déjà l'heure */ }
        this.setState({ events: this.store.snapshot('events') });
        let n = 0; try { n = (await this.santaCall({ prevenir: true })).sent || 0; } catch (e) { n = 0; }
        this.flash(n ? 'C’est lancé. ' + n + ' téléphone' + (n > 1 ? 's prévenus.' : ' prévenu.') : 'C’est lancé. Préviens la bande.');
      } catch (e) {
        this.store.apply('info', { puts: [], dels: ['santa'] }); // rien n'est parti : on ne le montre pas lancé
        this.flash('Lancement impossible pour l’instant. Réessaie dans un moment.');
      }
      this.setState({ busy: false, santaConfirm: false });
    }

    // Le paquet : la boîte et son couvercle séparés, pour pouvoir l'ouvrir.
    giftBox(size, open, extra) {
      const V = { width: size, height: size, viewBox: '0 0 240 240', 'aria-hidden': 'true' };
      return html`<span aria-hidden="true" ...${extra || {}} style=${'position:relative;display:block;flex:none;transform-origin:50% 92%;width:' + size + 'px;height:' + size + 'px'}>
        <svg ...${V} style="position:absolute;inset:0">${open && html`<path d="M20 84h200v14H20z" fill="#7d1440" />`}<path d="M20 92h200v124a16 16 0 0 1-16 16H36a16 16 0 0 1-16-16z" fill="#d42a6a" /><path d="M136 92h84v124a16 16 0 0 1-16 16h-68z" fill="#b81f59" /><path d="M104 92h32v140h-32z" fill="#ffffff" /></svg>
        <svg ...${V} style=${'position:absolute;inset:0;overflow:visible;transform-origin:80% 40%;transition:' + (this.reduced ? 'none' : 'transform .7s cubic-bezier(.2,.7,.3,1),opacity .35s .3s') + ';transform:' + (open ? 'translate(60px,-170px) rotate(46deg)' : 'none') + ';opacity:' + (open ? 0 : 1)}><rect x="10" y="56" width="220" height="44" rx="12" fill="#e8467f" /><path d="M104 56h32v44h-32z" fill="#ffffff" /><path d="M120 56C92 4 34 8 46 38c8 20 46 20 74 18zM120 56c28-52 86-48 74-18-8 20-46 20-74 18z" fill="#ffffff" /><rect x="106" y="40" width="28" height="22" rx="9" fill="#dfe3ff" /></svg>
      </span>`;
    }
    snow(n, seed, fall) {
      return Array.from({ length: n }, (_, i) => {
        const x = (i * 21.3 + seed) % 98, y = (i * 17.7 + seed * 3) % 96, side = x < 11 || x > 88;
        const s = side ? 4 + (i % 4) : 2 + (i % 3), o = side ? 0.55 + (i % 4) / 10 : 0.16 + (i % 3) / 20;
        return html`<span key=${'n' + i} aria-hidden="true" data-sflake=${fall ? 11000 + ((i * 937) % 7000) : undefined} style=${`position:absolute;left:${x}%;top:${y}%;width:${s}px;height:${s}px;border-radius:50%;background:#ffffff;opacity:${o};pointer-events:none`}></span>`;
      });
    }
    santaAv(name, size, font, extra) { return Av(this.av(this.pName(name), name), size, font, 'box-sizing:border-box;' + (extra || '')); }

    // Carte en haut de l'accueil.
    renderSantaCard(phase) {
      if (!this.santaOn() || phase === 'fini') return null;
      const seen = this.santaOpened();
      return html`<div style="padding:0 20px 20px"><section aria-label="Secret Santa" style="position:relative;overflow:hidden;min-height:184px;box-sizing:border-box;padding:20px;border-radius:28px;background:linear-gradient(150deg,#151a3b 0%,#2a3580 100%);color:#ffffff;box-shadow:0 18px 36px rgba(21,26,59,.28);display:flex;align-items:stretch;gap:8px">
        ${this.snow(12, 7, false)}
        <div style="position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:8px">
          <span style="font-size:13px;font-weight:700;color:#ff9cc0">Secret Santa</span>
          <h2 style="margin:0 0 8px;font-size:21px;font-weight:800;line-height:1.2;letter-spacing:-0.01em">${seen ? 'Remise dimanche à 18 h 30, au QG' : 'Ton duo et ton cadeau t’attendent'}</h2>
          <button onClick=${() => this.goSanta()} style="margin-top:auto;min-height:46px;padding:0 20px;border-radius:14px;border:0;background:#ffffff;color:#151a3b;font:inherit;font-weight:700;font-size:15px;cursor:pointer">${seen ? 'Revoir mon tirage' : 'Découvrir'}</button>
        </div>
        <span style="position:relative;align-self:center">${this.giftBox(112, false, { 'data-swiggle': seen ? undefined : '1' })}</span>
      </section></div>`;
    }

    renderSanta(t) {
      const st = this.state, me = st.me, s = st.santa;
      if (!this.santaOn()) return html`<div style="min-height:70vh;display:grid;place-items:center;padding:40px 20px;color:var(--heroink)"><button onClick=${() => this.go('accueil')} style=${S.cta + ';padding:0 24px'}>Retour à l’accueil</button></div>`;
      return s.step === 'recap' ? this.renderSantaRecap(t) : this.renderSantaNight(t);
    }
    // Duo, puis cadeau : la même nuit de Noël.
    renderSantaNight(t) {
      const st = this.state, me = st.me, s = st.santa, d = s.data, duo = s.step === 'duo', open = s.stage === 2;
      const H = window.innerHeight || 844, k = Math.max(0.6, Math.min(1, (H - 366) / 380));
      const team = d ? [me].concat(d.duo) : [], trio = team.length === 3;
      const back = () => duo ? this.go('accueil') : open ? this.santaStep('recap') : this.santaStep('duo');
      const CONF = [[-1, 14, 10, 18, 3, 24], [29, 94, 12, 12, 6, 0], [-13, 184, 9, 16, 3, -30], [49, 194, 8, 8, 4, 0], [13, 284, 10, 18, 3, 50], [61, 14, 8, 14, 3, -18], [265, 16, 10, 18, 3, -24], [309, 64, 12, 12, 6, 0], [283, 136, 9, 16, 3, 36], [321, 194, 10, 18, 3, -48], [265, 210, 8, 8, 4, 0], [299, 286, 12, 12, 6, 0], [251, 0, 8, 8, 4, 0], [-9, -46, 8, 14, 3, 12], [321, -40, 8, 14, 3, -12], [35, 354, 8, 8, 4, 0], [287, 362, 9, 16, 3, 20], [325, 130, 7, 7, 4, 0]];
      const target = d ? this.av(this.pName(d.cible), d.cible) : null;
      let body;
      if (!d) body = html`<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;padding:0 20px;text-align:center">
        ${this.giftBox(160, false, { 'data-swiggle': '1' })}
        <p role="status" style="margin:0;max-width:300px;font-size:16px;line-height:1.5;color:#dfe3ff">${s.err || 'On va chercher ton cadeau…'}</p>
        ${s.err && html`<button onClick=${() => this.loadSanta()} style="min-height:50px;padding:0 24px;border-radius:16px;border:0;background:#ffffff;color:#151a3b;font:inherit;font-weight:700;font-size:15px;cursor:pointer">Réessayer</button>`}
      </div>`;
      else if (duo) body = html`<div style="flex:1;display:flex;flex-direction:column;text-align:center;padding:8px 20px calc(28px + env(safe-area-inset-bottom))">
        <div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding-bottom:20px">
          <div style="display:flex;flex-direction:column;gap:8px"><span style="font-size:16px;font-weight:700;color:#ff9cc0">Secret Santa</span><h1 style="margin:0;font-size:38px;font-weight:800;line-height:1.05;letter-spacing:-0.03em">Ton ${trio ? 'trio' : 'duo'} de<br />shopping</h1></div>
          <div style="position:relative;display:flex;justify-content:center;padding-bottom:22px">
            ${team.map((n, i) => html`<span key=${n} data-sjoin=${i === 0 ? -90 : i === team.length - 1 ? 90 : 0} style=${'border-radius:50%;box-shadow:0 18px 36px rgba(9,12,34,.4);margin-left:' + (i ? -25 : 0) + 'px'}>${this.santaAv(n, trio ? 118 : 144, 46, 'border:6px solid #ffffff')}</span>`)}
            <span aria-hidden="true" data-spop="420" style="position:absolute;left:50%;bottom:0;width:56px;height:56px;margin-left:-28px;box-sizing:border-box;border-radius:50%;border:4px solid #222b66;background:#d42a6a;color:#ffffff;display:grid;place-items:center">${Ico(I.bag, 24, 2.2)}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;align-items:center">
            <span style="font-size:26px;font-weight:800;line-height:1.2;letter-spacing:-0.01em">${this.listJoin(team)}</span>
            <p style="margin:0;max-width:310px;font-size:16px;line-height:1.5;color:#dfe3ff">${trio ? 'Vous cherchez vos cadeaux à trois. Chacun a sa propre personne à gâter, et les deux autres peuvent aider.' : 'Vous cherchez vos cadeaux ensemble. Chacun a sa propre personne à gâter, et l’autre peut aider.'}</p>
          </div>
        </div>
        <button onClick=${() => this.santaStep('cadeau')} style="min-height:58px;border-radius:20px;border:0;background:#d42a6a;color:#ffffff;font:inherit;font-weight:700;font-size:17px;cursor:pointer;box-shadow:0 16px 32px rgba(9,12,34,.35)">Qui vais-je gâter${NB}?</button>
      </div>`;
      else body = html`<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:12px;text-align:center;padding:20px 20px calc(28px + env(safe-area-inset-bottom))">
        <div aria-live="polite" style="min-height:96px;display:flex;flex-direction:column;gap:8px">
          ${open ? html`<${React.Fragment}><span style="font-size:20px;font-weight:700;color:#ff9cc0">Tu gâtes</span><h1 key="nom" data-spop="260" style="margin:0;font-size:58px;font-weight:800;line-height:1.05;letter-spacing:-0.03em">${d.cible}${NB}!</h1><//>`
            : html`<${React.Fragment}><h1 key="titre" style="margin:0;font-size:36px;font-weight:800;line-height:1.05;letter-spacing:-0.03em">Ton cadeau à ouvrir</h1><p style="margin:0;font-size:16px;line-height:1.5;color:#dfe3ff">Vérifie que personne ne regarde ton écran.</p><//>`}
        </div>
        <div style=${'position:relative;flex:none;width:320px;height:' + Math.round(380 * k) + 'px'}>
          <div style=${'position:absolute;left:0;top:0;width:320px;height:380px;transform-origin:50% 0;transform:scale(' + k + ')'}>
            ${open && html`<${React.Fragment}>
              <span aria-hidden="true" style="position:absolute;left:20px;top:0;width:280px;height:292px;background:linear-gradient(0deg,rgba(255,156,192,.55),rgba(255,156,192,0));clip-path:polygon(34% 100%,66% 100%,100% 0,0 0)"></span>
              ${CONF.map((c, i) => html`<span key=${'c' + i} aria-hidden="true" data-sconf=${c.join(',')} style=${`position:absolute;left:${c[0]}px;top:${c[1]}px;width:${c[2]}px;height:${c[3]}px;border-radius:${c[4]}px;background:${['#ff4f8b', '#ffffff', '#8fa0ff', '#ffc2d8'][i % 4]};transform:rotate(${c[5]}deg)`}></span>`)}
              <span data-srise="1" style="position:absolute;left:82px;top:0;border-radius:50%;box-shadow:0 20px 44px rgba(9,12,34,.45)">${Av(target, 156, 62, 'box-sizing:border-box;border:7px solid #ffffff')}</span>
            <//>`}
            <div style=${'position:absolute;left:40px;width:240px;height:240px;transform-origin:50% 100%;transition:' + (this.reduced ? 'none' : 'top .6s cubic-bezier(.2,.8,.2,1),transform .6s cubic-bezier(.2,.8,.2,1)') + ';top:' + (open ? 130 : 76) + 'px;transform:scale(' + (open ? 0.82 : 1) + ')'}>
              <span aria-hidden="true" style="position:absolute;left:10px;right:10px;bottom:-6px;height:26px;border-radius:50%;background:rgba(9,12,34,.35)"></span>
              ${this.giftBox(240, open, { 'data-shake': '1', 'data-swiggle': s.stage ? undefined : '1' })}
              ${!s.stage && html`<button onClick=${() => this.openGift()} aria-label="Ouvrir le cadeau" style="position:absolute;inset:-14px;border:0;border-radius:40px;background:transparent;cursor:pointer"></button>`}
            </div>
          </div>
        </div>
        ${open ? html`<div style="width:100%;display:flex;flex-direction:column;align-items:center;gap:18px">
          <p style="margin:0;max-width:320px;font-size:16px;line-height:1.5;color:#ffffff;text-wrap:balance">Un cadeau à 10 € maximum, à trouver avec ${this.listJoin(d.duo)}. Remise dimanche à 18 h 30, au QG.</p>
          <button onClick=${() => this.santaStep('recap')} style="width:100%;min-height:58px;border-radius:20px;border:0;background:#ffffff;color:#151a3b;font:inherit;font-weight:700;font-size:17px;cursor:pointer;box-shadow:0 16px 32px rgba(9,12,34,.35)">Je garde le secret</button>
        </div>` : html`<div style="width:100%;display:flex;flex-direction:column;align-items:center;gap:14px">
          <span style="font-size:18px;font-weight:700">Touche le paquet</span>
          <button onClick=${() => this.go('accueil')} style="min-height:48px;padding:0 24px;border:0;background:transparent;color:#dfe3ff;font:inherit;font-weight:700;font-size:15px;cursor:pointer">Plus tard</button>
        </div>`}
      </div>`;
      return html`<div style="position:relative;overflow:hidden;min-height:100svh;box-sizing:border-box;display:flex;flex-direction:column;background:linear-gradient(180deg,#151a3b 0%,#1f2860 55%,#2f3c96 100%);color:#ffffff">
        ${this.snow(24, 5, true)}
        <svg aria-hidden="true" viewBox="0 0 390 150" preserveAspectRatio="none" style="position:absolute;left:0;bottom:0;width:100%;height:150px;pointer-events:none"><path d="M0 92c60-40 120-36 190-8s130 22 200-14v80H0z" fill="#ffffff" opacity=".10" /><path d="M0 122c80-34 150-20 220-4s120 10 170-10v42H0z" fill="#ffffff" opacity=".14" /></svg>
        <div style="position:relative;display:flex;align-items:center;gap:12px;padding:calc(12px + env(safe-area-inset-top)) 20px 0 10px">
          <button onClick=${back} aria-label="Retour" style=${S.icoBtn + ';color:#ffffff'}>${Ico(I.back, 24)}</button>
          <span aria-hidden="true" style="flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px"><span style="height:5px;border-radius:999px;background:#ff4f8b"></span><span style=${'height:5px;border-radius:999px;transition:background .4s;background:' + (duo ? 'rgba(255,255,255,.22)' : '#ff4f8b')}></span></span>
          <span style="flex:none;font-size:13px;font-weight:700;color:#c9cff2">${duo ? '1 sur 2' : '2 sur 2'}</span>
        </div>
        <div key=${d ? s.step : 'attente'} style="position:relative;flex:1;display:flex;flex-direction:column">${body}</div>
      </div>`;
    }
    renderSantaRecap(t) {
      const st = this.state, me = st.me, s = st.santa, d = s.data, trio = d && d.duo.length === 2;
      return html`<div style="background:#1b2254">
        <div style="position:relative;overflow:hidden;padding:calc(12px + env(safe-area-inset-top)) 20px 24px;color:#ffffff">
          ${this.snow(10, 11, false)}
          <button onClick=${() => this.go('accueil')} aria-label="Retour à l’accueil" style=${S.icoBtn + ';position:relative;margin-left:-10px;color:#ffffff'}>${Ico(I.back, 24)}</button>
          <h1 style=${S.h1 + ';position:relative;margin-top:6px'}>Mon Secret Santa</h1>
          <p style="position:relative;margin:6px 0 0;font-size:15px;line-height:1.4;color:#dfe3ff">Pas un mot avant dimanche soir.</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;min-height:75vh;padding:18px 20px calc(130px + env(safe-area-inset-bottom));margin-bottom:calc(-120px - env(safe-area-inset-bottom));background:var(--bg);color:var(--ink);border-radius:32px 32px 0 0">
          ${!d ? html`<div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:40px 10px;text-align:center"><p role="status" style="margin:0;font-size:15px;line-height:1.5;color:var(--ink2)">${s.err || 'On va chercher ton tirage…'}</p>${s.err && html`<button onClick=${() => this.loadSanta()} style=${S.ghost + ';padding:0 24px'}>Réessayer</button>`}</div>` : html`<${React.Fragment}>
            <div style="display:flex;align-items:center;gap:14px;padding:16px;border-radius:24px;background:var(--accsoft)">
              ${s.shown ? this.santaAv(d.cible, 64, 24, 'border:4px solid var(--card)') : html`<span aria-hidden="true" style="width:64px;height:64px;flex:none;border-radius:50%;background:#d42a6a;color:#ffffff;display:grid;place-items:center">${Ico(I.gift, 28)}</span>`}
              <span aria-live="polite" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.2"><span style="font-size:13px;font-weight:700;color:var(--acctext)">Tu gâtes</span><span style="font-size:24px;font-weight:800;letter-spacing:-0.01em">${s.shown ? d.cible : 'Chut…'}</span></span>
              <button onClick=${() => this.setSanta({ shown: !s.shown })} aria-pressed=${!!s.shown} style="flex:none;min-height:44px;padding:0 14px;border-radius:13px;border:0;background:var(--card);color:var(--acctext);font:inherit;font-weight:700;font-size:14px;cursor:pointer">${s.shown ? 'Masquer' : 'Afficher'}</button>
            </div>
            <div style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:24px;background:var(--bg2)">
              <span aria-hidden="true" style="display:flex;flex:none;padding-left:12px">${d.duo.map((n) => html`<span key=${n} style="margin-left:-12px">${this.santaAv(n, 48, 18, 'border:3px solid var(--card)')}</span>`)}</span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;line-height:1.3"><span style="font-size:16px;font-weight:700">${this.listJoin(d.duo)}</span><span style="font-size:13px;color:var(--ink2)">Ton ${trio ? 'trio' : 'duo'} pour chercher les cadeaux</span></span>
            </div>
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
              ${[['10 €', 'maximum, un seul cadeau'], ['18 h 30', 'dimanche au QG, avant le resto']].map(([a, b]) => html`<div key=${a} style="padding:14px 16px;border-radius:22px;border:1px solid var(--line);display:flex;flex-direction:column;gap:2px;line-height:1.3"><span style="font-size:22px;font-weight:800">${a}</span><span style="font-size:13px;color:var(--ink2)">${b}</span></div>`)}
            </div>
            <h2 style=${S.h2 + ';margin-top:6px'}>Qui cherche avec qui</h2>
            <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
              ${d.duos.map((g) => html`<div key=${g.join()} style=${'min-height:80px;box-sizing:border-box;padding:12px;border-radius:20px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;background:' + (g.includes(me) ? 'var(--prisoft)' : 'var(--bg2)')}>
                <span aria-hidden="true" style="display:flex;padding-left:8px">${g.map((n) => html`<span key=${n} style="margin-left:-8px">${this.santaAv(n, 32, 13, 'border:2px solid var(--card)')}</span>`)}</span>
                <span style="font-size:13px;font-weight:700;line-height:1.3">${this.listJoin(g)}</span>
              </div>`)}
            </div>
            <button onClick=${() => this.go('carte', { cat: 'noel', selected: 'n1', mapZoom: 'near' })} style="min-height:52px;border-radius:18px;border:0;background:var(--prisoft);color:var(--pritext);font:inherit;display:flex;align-items:center;justify-content:center;gap:10px;font-weight:700;font-size:15px;cursor:pointer">${Ico(I.pin, 20)}Voir les spots Noël</button>
          <//>`}
        </div>
      </div>`;
    }

    // ---------------------------------------------------------------- tirage au sort
    // Tirage uniforme (QGLogic.wheelSpin) : on choisit d'abord le nom, puis l'angle d'arrivée pour
    // que la flèche tombe dans sa part. Le nom affiché est donc toujours celui sous la flèche.
    wheelNames() { return this.state.people.filter((p) => p.status !== 'absent').map((p) => p.name); }
    spin() {
      const w = this.state.wheel, list = w.spinning ? w.names : this.wheelNames();
      if (w.spinning || list.length < 2) return;
      const r = QL.wheelSpin(list.length, w.rot, Math.random(), Math.random(), this.reduced ? 0 : 1800);
      this.setState({ wheel: { rot: r.rot, spinning: true, result: null, names: list } });
      clearTimeout(this.wheelT);
      this.wheelT = setTimeout(() => this.setState((s) => ({ wheel: Object.assign({}, s.wheel, { spinning: false, result: list[QL.wheelIndexAt(r.rot, list.length)] }) })), this.reduced ? 0 : 4400);
    }
    renderRoue(t) {
      const st = this.state, w = st.wheel;
      const names = w.spinning || w.result ? (w.names || []) : this.wheelNames(), n = names.length, a = n ? 360 / n : 360;
      const SEG = [['#3f51e6', '#ffffff'], ['#e7eefc', '#2f43d6'], ['#d42a6a', '#ffffff'], ['#5a48d6', '#ffffff']];
      const segOf = (i) => (n % 4 === 1 && i === n - 1) ? SEG[1] : SEG[i % 4];
      const grad = n ? 'conic-gradient(' + names.map((_, i) => segOf(i)[0] + ' ' + (i * a).toFixed(2) + 'deg ' + ((i + 1) * a).toFixed(2) + 'deg').join(', ') + ')' : 'var(--bg2)';
      const fs = n > 10 ? 12 : 14;
      return html`<${React.Fragment}>
        <div style="padding:calc(14px + env(safe-area-inset-top)) 20px 20px;color:var(--heroink)">
          <button onClick=${() => this.go(st.prev && !['roue', 'publier', 'onb'].includes(st.prev) ? st.prev : 'accueil')} aria-label="Retour" style=${S.icoBtn + ';margin-left:-10px;color:var(--heroink)'}>${Ico(I.back, 24)}</button>
          <h1 style=${S.h1 + ';margin-top:8px'}>Tirage au sort</h1>
          <p style="margin:6px 0 0;font-size:14px;font-weight:600;color:var(--heroink2)">Un clic, la roue désigne qui s’y colle.</p>
        </div>
        <div style="min-height:70vh;display:flex;flex-direction:column;gap:22px;padding:var(--sheetpad) 20px 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          <div style="position:relative;align-self:center;width:min(320px,100%);aspect-ratio:320/334;margin-top:8px">
            <span aria-hidden="true" style="position:absolute;left:50%;top:0;z-index:3;width:0;height:0;margin-left:-15px;border-left:15px solid transparent;border-right:15px solid transparent;border-top:28px solid #d42a6a;filter:drop-shadow(0 4px 6px rgba(15,19,48,.3))"></span>
            <div aria-hidden="true" style=${'position:absolute;left:1.25%;top:5.4%;width:97.5%;aspect-ratio:1;box-sizing:border-box;border-radius:50%;overflow:hidden;border:6px solid var(--card);box-shadow:0 18px 40px var(--shadow),0 0 0 1px var(--line);background:' + grad + ';transform:rotate(' + w.rot + 'deg);transition:' + (this.reduced ? 'none' : 'transform 4.3s cubic-bezier(.12,.66,.08,1)')}>
              ${names.map((nm, i) => html`<span key=${nm + i} style=${'position:absolute;inset:0;display:flex;justify-content:center;pointer-events:none;transform:rotate(' + ((i + 0.5) * a).toFixed(2) + 'deg)'}><span style=${'margin-top:16px;font-size:' + fs + 'px;font-weight:800;line-height:1;color:' + segOf(i)[1]}>${nm}</span></span>`)}
            </div>
            <span aria-hidden="true" style="position:absolute;left:50%;top:52%;z-index:2;width:60px;height:60px;margin:-30px 0 0 -30px;box-sizing:border-box;border-radius:50%;background:var(--card);border:4px solid var(--card);box-shadow:0 6px 16px var(--shadow);display:grid;place-items:center;color:var(--pritext);font-size:15px;font-weight:800">QG</span>
          </div>
          <div aria-live="polite" style="min-height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;text-align:center">
            ${w.result && !w.spinning ? html`<${React.Fragment}><span style="font-size:13px;font-weight:700;color:var(--ink2)">Le sort a désigné</span><span style="font-size:40px;font-weight:800;line-height:1.1;letter-spacing:-0.03em;color:var(--pritext)">${w.result + ' !'}</span><//>` : html`<span style="font-size:15px;color:var(--ink2)">${w.spinning ? 'Ça tourne…' : n < 2 ? 'Il faut au moins deux personnes dans la bande.' : 'Touche le bouton, la roue fait le reste.'}</span>`}
          </div>
          <button onClick=${() => this.spin()} aria-disabled=${w.spinning || n < 2} style=${'min-height:56px;border-radius:18px;border:0;font:inherit;font-weight:700;font-size:16px;cursor:pointer;background:' + (w.spinning ? 'var(--bg2)' : 'var(--pri)') + ';color:' + (w.spinning ? 'var(--ink2)' : '#ffffff')}>${w.spinning ? 'Ça tourne…' : w.result ? 'Relancer la roue' : 'Lancer la roue'}</button>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- carte
    renderCarte(t) {
      const st = this.state, all = this.allSpots(), me = st.me;
      const visible = all.filter((s) => st.cat === 'all' || s.cat === st.cat);
      const sel = st.selected === 'home' ? this.home() : (all.find((s) => s.id === st.selected) || this.home());
      const d = st.sDraft, cats = QL.CATS, home = sel.id === 'home';
      const zoom = st.mapZoom === 'near' && visible.some((s) => QL.distKm(s) <= QL.NEAR_KM) ? 'near' : 'far';
      const catLabel = (s) => s.id === 'home' ? 'Le QG' : s.by ? 'Adresse de la bande' : (this.catOf(s.cat) || [0, ''])[1];
      const km = QL.distKm(sel);
      const pick = (s) => { this.setState({ selected: s.id, mapZoom: s.id === 'home' || QL.distKm(s) <= QL.NEAR_KM ? st.mapZoom : 'far' }); this.panTo(s); };
      return html`<${React.Fragment}>
        <div style="padding:calc(14px + env(safe-area-inset-top)) 20px 20px;color:var(--heroink)">
          <button onClick=${() => this.go('moi')} aria-label="Retour" style=${S.icoBtn + ';margin-left:-10px;color:var(--heroink)'}>${Ico(I.back, 24)}</button>
          <h1 style=${S.h1 + ';margin-top:8px'}>Les bons spots</h1>
          <p style="margin:6px 0 0;font-size:14px;font-weight:600;color:var(--heroink2)">Autour du QG · 11 → 14 déc.</p>
        </div>
        <div style="min-height:70vh;display:flex;flex-direction:column;gap:18px;padding:var(--sheetpad) 20px 0;background:var(--bg);border-radius:var(--sheetr) var(--sheetr) 0 0">
          <div role="radiogroup" aria-label="Catégorie" style="display:flex;gap:8px;overflow-x:auto;scrollbar-width:none">${cats.map(([k, l, color]) => { const on = st.cat === k; return html`<button key=${k} role="radio" aria-checked=${on} onClick=${() => { const first = all.find((s) => k === 'all' || s.cat === k); this.setState({ cat: k, selected: k === 'all' ? st.selected : (first ? first.id : 'home'), mapZoom: 'near' }); }} style=${S.chip(on, true) + ';flex:none;display:inline-flex;align-items:center;gap:8px'}><span aria-hidden="true" style=${'width:8px;height:8px;border-radius:50%;background:' + (on ? '#ffffff' : color)}></span>${l}</button>`; })}</div>
          <div style="position:relative;height:300px;border-radius:26px;overflow:hidden;background:var(--bg2);border:1px solid var(--line)">
            <div ref=${this.mapRef} role="application" aria-label="Carte des spots autour du QG" style="position:absolute;inset:0;opacity:0;transition:opacity var(--qg-slow) var(--qg-ease)"></div>
            <div role="radiogroup" aria-label="Zoom de la carte" style="position:absolute;top:10px;left:10px;z-index:3;display:flex;gap:2px;padding:3px;border-radius:12px;background:rgba(255,255,255,.92);box-shadow:0 6px 16px rgba(21,26,59,.15)">
              ${[['near', 'Quartier'], ['far', 'Région']].map(([k, l]) => { const on = zoom === k; return html`<button key=${k} role="radio" aria-checked=${on} onClick=${() => this.setState({ mapZoom: k })} style=${'min-height:36px;padding:0 12px;border-radius:9px;border:0;font:inherit;font-size:12px;font-weight:700;cursor:pointer;background:' + (on ? '#3f51e6' : 'transparent') + ';color:' + (on ? '#ffffff' : '#151a3b')}>${l}</button>`; })}
            </div>
            ${st.placing && html`<div style="position:absolute;left:12px;right:60px;bottom:12px;z-index:5;padding:10px 14px;border-radius:14px;background:var(--pri);color:#ffffff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:space-between;gap:10px">Touche la carte pour placer le point<button onClick=${() => this.setState({ placing: false, sBusy: false })} style="min-height:36px;padding:0 12px;border-radius:999px;border:1.5px solid #ffffff;background:transparent;color:#ffffff;font:inherit;font-weight:700;font-size:13px;cursor:pointer">Annuler</button></div>`}
          </div>
          <div style=${S.card + ';display:flex;flex-direction:column;gap:10px;padding:18px'}>
            <span style="font-size:12px;font-weight:700;color:var(--acctext)">${catLabel(sel)}</span>
            <span style="font-size:20px;font-weight:800;line-height:1.2">${sel.name}</span>
            <p style="margin:0;font-size:14px;line-height:1.45;color:var(--ink2)">${sel.desc}</p>
            ${sel.addr && !home && html`<span style="font-size:13px;color:var(--ink2)">${sel.addr}</span>`}
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
              <span style="display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:13px;font-weight:700;color:var(--pritext)">${this.travel(sel)}</span><span style="font-size:12px;color:var(--ink2)">${home ? 'Tous les trajets partent d’ici' : (km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)) + ' km du QG' + (sel.by ? ' · ajouté par ' + (sel.by === me ? 'toi' : sel.by) : '')}</span></span>
              <span style="display:flex;gap:6px;flex:none">
                ${sel.by && html`<button onClick=${() => this.openSheet('actions', { kind: 'spot', id: sel.id })} aria-label=${'Options de ' + sel.name} style=${S.icoBtn + ';border-radius:12px;background:var(--bg2)'}>${Dots()}</button>`}
                <button onClick=${() => { this.setState({ routeMode: null }); this.openSheet('route', { kind: 'route', id: sel.id }); }} style="display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;border-radius:12px;border:0;background:var(--pri);color:#ffffff;font:inherit;font-size:14px;font-weight:700;cursor:pointer">${Ico(I.nav, 18, 2.2)}Y aller</button>
              </span>
            </div>
          </div>
          ${st.sOpen ? html`<div style="display:flex;flex-direction:column;gap:12px;padding:16px;border-radius:22px;border:1.5px dashed var(--ink3)">
            <span style="font-size:15px;font-weight:700">Ajouter une adresse</span>
            <input value=${d.name} onInput=${(e) => this.setState({ sDraft: Object.assign({}, d, { name: e.target.value }) })} placeholder="Nom du lieu" aria-label="Nom du lieu" style=${S.box} />
            <div style="display:flex;flex-wrap:wrap;gap:8px">${cats.filter((c) => c[0] !== 'all').map(([k, l]) => html`<button key=${k} aria-pressed=${d.cat === k} onClick=${() => this.setState({ sDraft: Object.assign({}, d, { cat: k }) })} style=${S.chip(d.cat === k)}>${l}</button>`)}</div>
            <input value=${d.desc} onInput=${(e) => this.setState({ sDraft: Object.assign({}, d, { desc: e.target.value }) })} placeholder="Pourquoi on doit y aller" aria-label="Description" style=${S.box} />
            <input value=${d.addr} onInput=${(e) => this.setState({ sDraft: Object.assign({}, d, { addr: e.target.value }) })} placeholder="Adresse (facultatif)" aria-label="Adresse" style=${S.box} />
            <div style="display:flex;gap:8px"><button onClick=${() => this.submitSpot()} disabled=${st.sBusy} style=${S.cta + ';flex:1;min-height:46px;border-radius:14px;font-size:15px'}>${st.sBusy ? 'Recherche…' : 'Ajouter à la carte'}</button><button onClick=${() => this.setState({ sOpen: false, placing: false })} style=${S.ghost + ';min-height:46px;padding:0 16px'}>Annuler</button></div>
          </div>` : html`<button onClick=${() => this.setState({ sOpen: true })} style="min-height:52px;border-radius:16px;border:1.5px dashed var(--ink3);background:transparent;color:var(--pritext);display:flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-weight:700;font-size:15px;cursor:pointer">${Ico(I.plus, 20, 2.4)}Ajouter une adresse</button>`}
          <div style="display:flex;flex-direction:column;gap:6px">
            ${[this.home()].concat(visible.slice().sort((a, b) => QL.distKm(a) - QL.distKm(b))).map((s) => { const on = s.id === sel.id; return html`<button key=${s.id} onClick=${() => pick(s)} aria-pressed=${on} style=${'display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 12px;border-radius:16px;border:0;color:var(--ink);font:inherit;text-align:left;cursor:pointer;background:' + (on ? 'var(--prisoft)' : 'var(--bg2)')}>
              <span aria-hidden="true" style=${'width:10px;height:10px;flex:none;border-radius:50%;background:' + this.spotColor(s)}></span>
              <span style="flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.3"><span style="font-size:14px;font-weight:700">${s.name}</span><span style="font-size:12px;color:var(--ink2)">${catLabel(s)}${s.by ? ' · ' + s.by : ''}</span></span>
              <span style="flex:none;font-size:12px;color:var(--ink2);text-align:right">${this.travel(s)}</span>
            </button>`; })}
          </div>
        </div>
      <//>`;
    }

    // ---------------------------------------------------------------- feuilles
    renderSheet(t) {
      const st = this.state; if (!st.sheet || st.anim) return null;
      const me = st.me, info = this.targetInfo();
      let body = null, label = 'Options';
      if (st.sheet === 'notifs') {
        label = 'Activité';
        const { all } = this.feedItems();
        const ann = this.annonceRow();
        const acts = all.filter((x) => x.at > 1e12).concat(ann.status === 'sent' && ann.sentAt ? [{ kind: 'annonce', at: ann.sentAt, by: '', item: {} }] : []).sort((a, b) => b.at - a.at).slice(0, 8);
        const txt = (x) => x.kind === 'annonce' ? 'Le QG' + NB + ': une idée pour le week-end' + NB + '? Ajoute-la au programme, la bande votera.' : x.kind === 'photo' ? (x.by === me ? 'Tu as' : x.by + ' a') + ' posté ' + QL.mediaLabel(x.item.media) + (x.item.place ? ' · ' + x.item.place : '') : x.kind === 'quote' ? 'Nouvelle dinguerie de ' + x.item.author : x.kind === 'idea' ? (x.by === me ? 'Tu proposes' : x.by + ' propose') + ' : ' + x.item.title : (x.by === me ? 'Tu as' : x.by + ' a') + ' ajouté une dépense : ' + x.item.label;
        const ico = { photo: I.image, quote: I.quote, idea: I.bulb, expense: I.euro, annonce: I.bell };
        body = html`<${React.Fragment}>
          <div style="display:flex;align-items:center;justify-content:space-between"><h2 style="margin:0;font-size:20px;font-weight:800">Activité de la bande</h2><span style="font-size:12px;font-weight:600;color:var(--ink2)">5 notifs max par jour</span></div>
          ${acts.map((x, i) => html`<div key=${i} style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:var(--bg2)"><span aria-hidden="true" style=${S.tile('var(--card)', 'var(--pritext)', 40) + ';border-radius:13px'}>${Ico(ico[x.kind], 20)}</span><span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.35"><span style="font-size:14px;font-weight:600">${txt(x)}</span><span style="font-size:12px;color:var(--ink2)">${this.ago(x.at)}</span></span></div>`)}
          ${!acts.length && html`<p style="margin:0;padding:20px;border-radius:18px;background:var(--bg2);text-align:center;font-size:14px;color:var(--ink2)">Rien de neuf pour l’instant.</p>`}
          <button onClick=${() => { if (st.notifOn) this.disableNotifs(); else this.enableNotifs(); }} style=${S.ghost + ';color:var(--pritext)'}>${st.notifOn ? 'Couper les notifications' : 'Activer les notifications (5 max par jour)'}</button>
        <//>`;
      }
      if (st.sheet === 'person' && st.target) {
        const p = st.people.find((x) => x.id === st.target.id);
        if (p) {
          label = 'Fiche de ' + p.name;
          const statusLabel = p.status === 'confirmé' ? 'Confirmé' : p.status === 'à confirmer' ? 'À confirmer' : 'Absent';
          const when = (dk, tm) => dk ? this.dayLabel(dk) + (tm ? ' · ' + this.fmtTime(tm) : '') : 'pas encore dit';
          body = html`<${React.Fragment}>
            <div style="display:flex;align-items:center;gap:14px">${Av(this.av(p), 72, 26)}<span style="display:flex;flex-direction:column;gap:6px;min-width:0"><span style="font-size:22px;font-weight:800">${p.name}</span><span style="display:flex;flex-wrap:wrap;gap:6px">${p.badge && html`<span style="padding:4px 10px;border-radius:999px;background:var(--accsoft);color:var(--acctext);font-size:12px;font-weight:700">${p.badge}</span>`}<span style=${'padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;background:' + (p.status === 'confirmé' ? 'var(--prisoft)' : p.status === 'à confirmer' ? 'var(--accsoft)' : 'var(--bg2)') + ';color:' + (p.status === 'confirmé' ? 'var(--pritext)' : p.status === 'à confirmer' ? 'var(--acctext)' : 'var(--ink2)')}>${statusLabel}</span></span></span></div>
            <div style="display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:18px;background:var(--bg2);font-size:14px;line-height:1.4">
              <span><span style="color:var(--ink2)">Part de</span> <strong>${p.from || 'on ne sait pas encore'}</strong></span>
              <span><span style="color:var(--ink2)">Arrive</span> <strong>${when(p.arriveDay, p.arriveTime)}</strong></span>
              <span><span style="color:var(--ink2)">Repart</span> <strong>${when(p.leaveDay, p.leaveTime)}</strong></span>
              <span><span style="color:var(--ink2)">Ramène</span> <strong>${(p.tags || []).length ? p.tags.join(', ') : 'rien de prévu'}</strong></span>
              ${p.note && html`<span style="color:var(--ink2)">${p.note}</span>`}
            </div>
            <button onClick=${() => this.closeSheet()} style=${S.cta + ';min-height:52px;border-radius:16px;font-size:15px'}>Fermer</button>
          <//>`;
        }
      }
      if (st.sheet === 'event' && st.evDraft) {
        const d = st.evDraft, days = this.dayList();
        label = d.id ? 'Modifier' : 'Ajouter au programme';
        body = html`<${React.Fragment}>
          <h2 style="margin:0;font-size:20px;font-weight:800">${label}</h2>
          <label style=${S.field}>Quoi<input value=${d.title} onInput=${(e) => this.setEv({ title: e.target.value })} placeholder="Luge, raclette, bar…" style=${S.line + ';font-size:17px;font-weight:700'} /></label>
          <div role="radiogroup" aria-label="Jour" style=${'display:grid;grid-template-columns:repeat(' + days.length + ',minmax(0,1fr));gap:6px'}>
            ${days.map((x) => { const on = d.day === x.key; return html`<button key=${x.key} role="radio" aria-checked=${on} onClick=${() => this.setEv({ day: x.key })} style=${'min-height:44px;border-radius:12px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;background:' + (on ? 'var(--pri)' : 'var(--bg2)') + ';color:' + (on ? '#ffffff' : 'var(--ink2)')}>${this.dayLabel(x.key)}</button>`; })}
          </div>
          ${this.timeRow(d.time, (v) => this.setEv({ time: v }), 'Heure')}
          <div role="radiogroup" aria-label="Statut" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:4px;border-radius:16px;background:var(--bg2)">
            ${[['plan', 'C’est calé'], ['idea', 'Idée à voter']].map(([k, l]) => { const on = d.kind === k; return html`<button key=${k} role="radio" aria-checked=${on} onClick=${() => this.setEv({ kind: k })} style=${'min-height:44px;border-radius:12px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;background:' + (on ? 'var(--card)' : 'transparent') + ';color:' + (on ? 'var(--ink)' : 'var(--ink2)') + ';box-shadow:' + (on ? '0 4px 12px var(--shadow)' : 'none')}>${l}</button>`; })}
          </div>
          ${d.kind === 'idea' && !d.id && html`<p style="margin:-4px 0 0;font-size:13px;color:var(--ink2)">Elle s’ouvrira chez les autres à leur prochaine visite, pour le vote.</p>`}
          ${st.evError && html`<p role="alert" style="margin:0;font-size:14px;font-weight:600;color:var(--acctext)">${st.evError}</p>`}
          <button onClick=${() => this.saveEvent()} style=${S.cta + ';min-height:54px;border-radius:18px'}>${d.id ? 'Enregistrer' : d.kind === 'idea' ? 'Proposer l’idée' : 'Ajouter'}</button>
          ${d.id && html`<button onClick=${() => this.removeEvent()} style=${'min-height:44px;border-radius:14px;border:0;font:inherit;font-weight:700;font-size:15px;cursor:pointer;background:' + (st.evConfirm ? '#d42a6a' : 'transparent') + ';color:' + (st.evConfirm ? '#ffffff' : 'var(--acctext)')}>${st.evConfirm ? 'Oui, retirer pour toute la bande' : 'Retirer du programme'}</button>`}
        <//>`;
      }
      if (st.sheet === 'pay' && st.payDraft) {
        const d = st.payDraft, names = this.triNames();
        label = d.manual ? 'Enregistrer un remboursement' : d.from === me ? 'Rembourser' : d.to === me ? 'Tu as été remboursé' + NB + '?' : 'Enregistrer un remboursement';
        const pick = (cur, key, aria) => html`<div role="radiogroup" aria-label=${aria} style="display:flex;gap:6px;overflow-x:auto;scrollbar-width:none">${names.map((n) => { const on = cur === n; return html`<button key=${n} role="radio" aria-checked=${on} onClick=${() => this.setPay({ [key]: n })} style=${S.chip(on, true) + ';flex:none'}>${n === me ? n + ' (toi)' : n}</button>`; })}</div>`;
        body = html`<${React.Fragment}>
          <h2 style="margin:0;font-size:20px;font-weight:800">${label}</h2>
          ${d.manual ? html`<${React.Fragment}>
            <div style="display:flex;flex-direction:column;gap:8px"><span style=${S.label}>Qui rembourse</span>${pick(d.from, 'from', 'Qui rembourse')}</div>
            <div style="display:flex;flex-direction:column;gap:8px"><span style=${S.label}>À qui</span>${pick(d.to, 'to', 'À qui')}</div>
          <//>` : html`<div style="display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:18px;background:var(--bg2)">
            <span aria-hidden="true" style="display:flex;flex:none">${Av(this.av(this.pName(d.from), d.from), 36, 14, 'border:2px solid var(--bg2)')}<span style="margin-left:-10px">${Av(this.av(this.pName(d.to), d.to), 36, 14, 'border:2px solid var(--bg2)')}</span></span>
            <span style="font-size:15px;font-weight:600;line-height:1.35">${d.from === me ? 'Tu rembourses ' + d.to : d.to === me ? d.from + ' te rembourse' : d.from + ' rembourse ' + d.to}</span>
          </div>`}
          <label style="display:flex;align-items:center;gap:12px;min-height:60px;padding:0 16px;border-radius:16px;background:var(--bg2);font-size:15px;font-weight:600;color:var(--ink2)">Montant
            <span style="margin-left:auto;display:flex;align-items:center;gap:4px"><input value=${d.amount} onInput=${(e) => this.setPay({ amount: e.target.value })} onFocus=${(e) => { try { e.target.select(); } catch (x) { /* rien */ } }} inputMode="decimal" placeholder="0,00" aria-label="Montant remboursé, en euros" style="width:120px;min-height:44px;border:0;background:transparent;color:var(--ink);font-family:inherit;font-size:22px;font-weight:800;text-align:right;outline:none;font-variant-numeric:tabular-nums" /><span style="font-size:20px;font-weight:800;color:var(--ink)">€</span></span>
          </label>
          ${!d.manual && d.due > 0 && html`<p style="margin:-8px 0 0;font-size:13px;color:var(--ink2)">Dû en tout${NB}: ${this.eur(d.due / 100)}. Un remboursement en partie marche aussi.</p>`}
          <div style="display:flex;flex-direction:column;gap:8px"><span style=${S.label}>Comment</span>
            <div role="radiogroup" aria-label="Moyen de paiement" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${['Virement', 'Wero', 'Lydia', 'Espèces'].map((m) => { const on = d.method === m; return html`<button key=${m} role="radio" aria-checked=${on} onClick=${() => this.setPay({ method: m })} style=${'min-height:44px;border-radius:12px;border:0;font:inherit;font-weight:700;font-size:13px;cursor:pointer;background:' + (on ? 'var(--pri)' : 'var(--bg2)') + ';color:' + (on ? '#ffffff' : 'var(--ink2)')}>${m}</button>`; })}</div>
          </div>
          ${st.payError && html`<p role="alert" style="margin:0;font-size:14px;font-weight:600;color:var(--acctext)">${st.payError}</p>`}
          <button onClick=${() => this.savePay()} style=${S.cta + ';min-height:54px;border-radius:18px'}>Enregistrer le remboursement</button>
          <button onClick=${() => this.closeSheet()} style="min-height:48px;border-radius:16px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:15px;cursor:pointer">Annuler</button>
        <//>`;
      }
      if (st.sheet === 'santa') {
        const r = this.santaRow(), players = QL.SANTA.players, done = this.santaSeen();
        label = 'Secret Santa, côté orga';
        body = r ? html`<${React.Fragment}>
          <div style="display:flex;flex-direction:column;gap:6px"><h2 style="margin:0;font-size:24px;font-weight:800;line-height:1.15;letter-spacing:-0.02em">${done.length === players.length ? 'Tout le monde a ouvert son cadeau' : !done.length ? 'Personne n’a encore ouvert son cadeau' : done.length + ' sur ' + players.length + (done.length > 1 ? ' ont ouvert leur cadeau' : ' a ouvert son cadeau')}</h2><p style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">Tu vois qui a ouvert, jamais qui a tiré qui.</p></div>
          <div aria-hidden="true" style="height:10px;border-radius:999px;background:var(--line);overflow:hidden"><div style=${'height:100%;border-radius:999px;background:#d42a6a;transition:width .4s;width:' + (done.length / players.length * 100) + '%'}></div></div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px">
            ${players.map((n) => { const ok = done.includes(n); return html`<div key=${n} style=${'min-height:108px;box-sizing:border-box;padding:12px 6px;border-radius:20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;border:1.5px ' + (ok ? 'solid var(--line)' : 'dashed var(--ink3)')}>${this.santaAv(n, 42, 16)}<span style="font-size:14px;font-weight:700;line-height:1.2">${n}</span><span style=${'font-size:12px;font-weight:600;line-height:1.2;color:' + (ok ? 'var(--pritext)' : 'var(--ink2)')}>${ok ? 'Ouvert' : 'Pas encore'}</span></div>`; })}
          </div>
          <button onClick=${() => this.closeSheet()} style=${S.ghost + ';min-height:54px;font-size:16px'}>Fermer</button>
        <//>` : html`<${React.Fragment}>
          <div style="display:flex;flex-direction:column;gap:6px"><h2 style="margin:0;font-size:24px;font-weight:800;line-height:1.15;letter-spacing:-0.02em">Lancer le Secret Santa</h2><p style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">L’appli forme les duos, tire au sort et prévient tout le monde.</p></div>
          <div style="display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:20px;background:var(--bg2)">
            <span aria-hidden="true" style="display:flex;padding-left:12px">${players.map((n) => html`<span key=${n} style="margin-left:-12px">${this.santaAv(n, 34, 13, 'border:2px solid var(--card)')}</span>`)}</span>
            <span style="font-size:15px;font-weight:700">${players.length} joueurs</span>
          </div>
          <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:14px">
            ${['3 duos et 1 trio, au hasard, pour chercher les cadeaux ensemble.', 'Chacun tire une personne différente, jamais lui-même ni quelqu’un de son duo.', 'Le tirage reste secret, même pour toi.'].map((x) => html`<li key=${x} style="display:flex;align-items:flex-start;gap:12px;font-size:15px;line-height:1.4"><span style="color:var(--pritext)">${Ico(I.check, 22, 2.6)}</span><span>${x}</span></li>`)}
          </ul>
          <div style="display:flex;flex-direction:column;gap:6px">
            <button onClick=${() => this.launchSanta()} disabled=${st.busy} style=${S.cta + ';background:' + (st.santaConfirm ? '#d42a6a' : 'var(--pri)') + ';opacity:' + (st.busy ? 0.6 : 1)}>${st.busy ? 'Tirage en cours…' : st.santaConfirm ? 'Oui, lancer pour toute la bande' : 'Lancer et prévenir la bande'}</button>
            <button onClick=${() => this.closeSheet()} style="min-height:46px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:15px;cursor:pointer">Annuler</button>
          </div>
        <//>`;
      }
      if (st.sheet === 'annonce') {
        const a = this.annonceRow(), sent = a.status === 'sent', planned = a.status === 'planned';
        label = 'Relancer la bande pour les idées';
        body = html`<${React.Fragment}>
          <h2 style="margin:0;font-size:20px;font-weight:800">Relancer la bande pour les idées</h2>
          <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:var(--bg2)">
            <span aria-hidden="true" style="width:38px;height:38px;flex:none;border-radius:11px;background:#3f51e6;color:#ffffff;display:grid;place-items:center">${Ico(I.snow, 20)}</span>
            <span style="flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;line-height:1.3"><span style="font-size:12px;font-weight:700">Le QG</span><span style="font-size:13px;color:var(--ink2)">Une idée pour le week-end${NB}? Ajoute-la au programme, la bande votera.</span></span>
          </div>
          <p style="margin:0;font-size:14px;line-height:1.45;color:var(--ink2)">Une seule fois, aux téléphones qui ont activé les notifications (5 max par jour). Un toucher ouvre le programme avec « Idée à voter » prêt.</p>
          ${sent ? html`<p style="margin:0;padding:14px;border-radius:16px;background:var(--prisoft);color:var(--pritext);font-size:14px;font-weight:700">Envoyée ${this.ago(a.sentAt)}${a.sent != null ? ' à ' + a.sent + ' téléphone' + (a.sent > 1 ? 's' : '') : ''}. Elle ne peut plus repartir.</p>` : html`<${React.Fragment}>
            ${planned && html`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;border-radius:16px;background:var(--prisoft)"><span style="font-size:14px;font-weight:700;color:var(--pritext)">Planifiée${NB}: ${this.annWhenLabel(a.at)}</span><button onClick=${() => { this.saveAnnonce({ status: 'none', at: null }); this.flash('Planification annulée.'); }} style="min-height:44px;padding:0 12px;border-radius:12px;border:0;background:var(--card);color:var(--acctext);font:inherit;font-weight:700;font-size:13px;cursor:pointer">Annuler</button></div>`}
            <button onClick=${() => { if (!st.busy) this.sendAnnonce(); }} disabled=${st.busy} style=${'min-height:54px;border-radius:18px;border:0;font:inherit;font-weight:700;font-size:16px;cursor:pointer;color:#ffffff;background:' + (st.annConfirm ? '#d42a6a' : 'var(--pri)')}>${st.busy ? 'Envoi…' : st.annConfirm ? 'Oui, envoyer à toute la bande' : 'Envoyer maintenant'}</button>
            <div style="display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:18px;border:1.5px dashed var(--ink3)">
              <span style=${S.label}>Ou planifier pendant le week-end (du ven. 11, 8 h, au lun. 14, 20 h)</span>
              <div style="display:flex;gap:8px;align-items:center">
                <input type="datetime-local" value=${st.annWhen} min="2026-12-11T08:00" max="2026-12-14T20:00" step="900" onChange=${(e) => this.setState({ annWhen: e.target.value, annError: '' })} aria-label="Date et heure d’envoi" style=${S.box + ';flex:1;min-width:0;font-size:15px'} />
                <button onClick=${() => this.planAnnonce()} style="min-height:46px;padding:0 14px;border-radius:14px;border:0;background:var(--bg2);color:var(--pritext);font:inherit;font-weight:700;font-size:14px;cursor:pointer">${planned ? 'Changer' : 'Planifier'}</button>
              </div>
            </div>
            ${st.annError && html`<p role="alert" style="margin:0;font-size:14px;font-weight:600;color:var(--acctext)">${st.annError}</p>`}
          <//>`}
          <button onClick=${() => this.closeSheet()} style=${S.ghost}>Fermer</button>
        <//>`;
      }
      if (st.sheet === 'route' && st.target) {
        const sp = st.target.id === 'home' ? this.home() : this.allSpots().find((x) => x.id === st.target.id);
        if (sp) {
          const t0 = sp.id === 'home' ? { walk: true, label: '' } : QL.spotTime(sp);
          const walk = st.routeMode ? st.routeMode === 'walk' : t0.walk;
          const icons = { google: I.map, apple: I.pin, waze: I.car };
          label = 'Y aller avec…';
          body = html`<${React.Fragment}>
            <div style="display:flex;flex-direction:column;gap:4px"><h2 style="margin:0;font-size:20px;font-weight:800">Y aller avec…</h2><span style="font-size:14px;color:var(--ink2)">${sp.name}${t0.label ? ' · ' + t0.label.replace('≈ ', '') : ''}</span></div>
            <div role="radiogroup" aria-label="Moyen de transport" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:4px;border-radius:16px;background:var(--bg2)">
              ${[['walk', 'À pied'], ['car', 'En voiture']].map(([k, l]) => { const on = (k === 'walk') === walk; return html`<button key=${k} role="radio" aria-checked=${on} onClick=${() => this.setState({ routeMode: k })} style=${'min-height:44px;border-radius:12px;border:0;font:inherit;font-weight:700;font-size:14px;cursor:pointer;background:' + (on ? 'var(--card)' : 'transparent') + ';color:' + (on ? 'var(--ink)' : 'var(--ink2)') + ';box-shadow:' + (on ? '0 4px 12px var(--shadow)' : 'none')}>${l}</button>`; })}
            </div>
            <div style="display:flex;flex-direction:column;gap:6px">
              ${QL.routeLinks(sp, walk).map((a) => html`<a key=${a.key} href=${a.url} target="_blank" rel="noopener" style="display:flex;align-items:center;gap:14px;min-height:60px;padding:0 14px 0 10px;border-radius:16px;background:var(--bg2);color:var(--ink);text-decoration:none;font-size:15px;font-weight:700"><span aria-hidden="true" style=${S.tile('var(--card)', 'var(--pritext)', 40) + ';border-radius:12px'}>${Ico(icons[a.key] || I.nav, 20)}</span><span style="flex:1">${a.name}</span>${Ico(I.out, 18, 2, 'color:var(--ink3)')}</a>`)}
              <button onClick=${() => this.copy(sp.addr || (sp.lat + ', ' + sp.lng), 'spot')} style="display:flex;align-items:center;gap:14px;min-height:60px;padding:0 14px 0 10px;border-radius:16px;border:0;background:transparent;color:var(--ink);font:inherit;text-align:left;font-size:15px;font-weight:700;cursor:pointer"><span aria-hidden="true" style=${S.tile('var(--bg2)', 'var(--ink2)', 40) + ';border-radius:12px'}>${Ico(I.copy, 20)}</span>${st.copied === 'spot' ? 'Adresse copiée' : 'Copier l’adresse'}</button>
            </div>
            <button onClick=${() => this.closeSheet()} style=${S.ghost + ';min-height:54px;font-size:16px'}>Annuler</button>
          <//>`;
        }
      }
      if (st.sheet === 'fiche') {
        label = 'Ma fiche';
        body = html`<${React.Fragment}>
          <h2 style="margin:0;font-size:20px;font-weight:800">Ma fiche</h2>
          ${st.fiche ? this.renderFicheForm() : html`<span aria-hidden="true" className="qg-skeleton" style="height:200px;border-radius:20px"></span>`}
          <button onClick=${() => { this.saveFiche('Fiche enregistrée. La bande est au courant.'); this.closeSheet(); }} disabled=${!st.fiche} style=${S.cta + ';min-height:54px;border-radius:18px'}>Enregistrer ma fiche</button>
          <button onClick=${() => this.closeSheet()} style="min-height:44px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:15px;cursor:pointer">Annuler</button>
        <//>`;
      }
      if (st.sheet === 'actions' && info) {
        const x = info.item;
        const multi = info.kind === 'photo' && x.media.length > 1;
        const at = info.kind === 'photo' ? Math.min((st.target && st.target.i) || 0, x.media.length - 1) : 0, shot = info.kind === 'photo' ? x.media[at] || {} : {}, clip = shot.type === 'video';
        const saveLabel = (which, text) => st.saving === which ? 'Préparation…' : st.saveReady === which ? 'C’est prêt, touche encore' : text;
        const title = info.kind === 'photo' ? (multi ? 'Post de ' : clip ? 'Vidéo de ' : 'Photo de ') + (x.by || 'quelqu’un') : info.kind === 'quote' ? 'Dinguerie de ' + x.author : info.kind === 'expense' ? x.label : info.kind === 'payment' ? x.from + ' → ' + x.to : x.name;
        const sub = info.kind === 'photo' ? (multi ? QL.mediaLabel(x.media) + ' · ' : '') + this.ago(x.at) + (x.place ? ' · ' + x.place : '') : info.kind === 'quote' ? '« ' + x.text + ' »' : info.kind === 'expense' ? this.eur(x.amount) + ' payés par ' + x.payer : info.kind === 'payment' ? this.eur(x.amount) + ' · ' + (x.method || 'Remboursement') + ' · ' + this.ago(x.createdAt) : 'Ajouté par ' + x.by;
        const opt = (lbl, icon, onClick, danger) => html`<button onClick=${onClick} style=${'display:flex;align-items:center;gap:14px;min-height:56px;padding:0 12px;border-radius:16px;border:0;font:inherit;text-align:left;font-size:15px;cursor:pointer;background:' + (danger ? 'var(--accsoft)' : 'transparent') + ';color:' + (danger ? 'var(--acctext)' : 'var(--ink)') + ';font-weight:' + (danger ? 700 : 600)}><span aria-hidden="true" style=${S.tile(danger ? 'var(--card)' : 'var(--prisoft)', danger ? '#d42a6a' : 'var(--pritext)', 40) + ';border-radius:13px'}>${Ico(icon, 20)}</span>${lbl}</button>`;
        body = html`<${React.Fragment}>
          <div style="display:flex;align-items:center;gap:12px;padding:10px;border-radius:20px;background:var(--bg2)">${info.kind === 'photo' && html`<img src=${clip ? shot.poster : shot.src} alt="" style="width:52px;height:52px;flex:none;border-radius:14px;object-fit:cover" />`}<span style="display:flex;flex-direction:column;gap:2px;line-height:1.3;min-width:0"><span style="font-size:15px;font-weight:700">${title}</span><span style="font-size:13px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${sub}</span></span></div>
          <div style="display:flex;flex-direction:column;gap:6px">
            ${info.kind === 'photo' && opt(clip ? 'Lire la vidéo' : 'Voir en grand', clip ? I.play : I.zoom, () => this.openMedia(x, at))}
            ${info.kind === 'photo' && opt(saveLabel('one', 'Télécharger' + (multi ? (clip ? ' la vidéo ' : ' la photo ') + (at + 1) + ' sur ' + x.media.length : '')), I.download, () => this.savePost(x, at, 'one'))}
            ${multi && opt(saveLabel('all', 'Tout télécharger (' + x.media.length + ')'), I.download, () => this.savePost(x, at, 'all'))}
            ${info.kind === 'quote' && opt(st.copied === 'quote' ? 'Phrase copiée' : 'Copier la phrase', I.copy, () => this.copy('« ' + x.text + ' » ' + x.author, 'quote'))}
            ${info.kind === 'expense' && opt('Modifier la dépense', I.pen, () => this.editExpense(x.id))}
            ${opt(info.kind === 'expense' ? 'Supprimer la dépense' : info.kind === 'payment' ? 'Annuler le remboursement' : info.kind === 'spot' ? 'Retirer de la carte' : 'Supprimer pour tout le monde', I.trash, () => this.openSheet('confirm'), true)}
          </div>
          <button onClick=${() => this.closeSheet()} style=${S.ghost + ';min-height:54px;font-size:16px'}>Annuler</button>
        <//>`;
      }
      if (st.sheet === 'confirm' && info) {
        label = 'Confirmer la suppression';
        const [ttl, txt] = info.kind === 'photo' ? (info.item.media.length > 1 ? ['Supprimer ce post' + NB + '?', 'Les ' + info.item.media.length + ' disparaissent du fil de toute la bande (' + QL.mediaLabel(info.item.media) + '). Pas de retour en arrière possible.'] : ['Supprimer cette ' + (info.item.media[0] && info.item.media[0].type === 'video' ? 'vidéo' : 'photo') + NB + '?', 'Elle disparaît du fil de toute la bande. Pas de retour en arrière possible.']) : info.kind === 'quote' ? ['Effacer cette dinguerie' + NB + '?', 'Elle disparaît du mur de toute la bande.'] : info.kind === 'expense' ? ['Supprimer cette dépense' + NB + '?', 'Les comptes de toute la bande sont recalculés.'] : info.kind === 'payment' ? ['Annuler ce remboursement' + NB + '?', 'La dette revient dans les comptes de toute la bande.'] : ['Retirer cette adresse' + NB + '?', 'Elle disparaît de la carte de toute la bande.'];
        body = html`<${React.Fragment}>
          <div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:8px 8px 4px;text-align:center"><span aria-hidden="true" style="width:64px;height:64px;border-radius:50%;background:var(--accsoft);color:#d42a6a;display:grid;place-items:center">${Ico(I.trash, 30)}</span><h2 style="margin:0;font-size:22px;font-weight:800;letter-spacing:-0.01em">${ttl}</h2><p style="margin:0;max-width:30ch;font-size:15px;line-height:1.45;color:var(--ink2)">${txt}</p></div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px"><button onClick=${() => this.closeSheet()} style=${S.ghost + ';min-height:54px;font-size:16px'}>Annuler</button><button onClick=${() => this.doDelete()} style="min-height:54px;border-radius:18px;border:0;background:#d42a6a;color:#ffffff;font:inherit;font-weight:700;font-size:16px;cursor:pointer">${info.kind === 'payment' ? 'Oui, annuler' : 'Oui, supprimer'}</button></div>
        <//>`;
      }
      // Pendant l'animation de sortie, l'élément visé a parfois déjà disparu (suppression) :
      // on garde le dernier contenu affiché pour que la feuille sorte proprement.
      if (body) this.lastSheet = { body, label, key: st.sheet };
      else if (st.sheetOut && this.lastSheet) ({ body, label } = this.lastSheet);
      if (!body) return null;
      const out = st.sheetOut;
      return html`<div style="position:fixed;inset:0;z-index:1100">
        <button className=${'qg-backdrop' + (out ? ' qg-backdrop--out' : '')} onClick=${() => this.closeSheet()} aria-label="Fermer" style="position:absolute;inset:0;width:100%;border:0;background:rgba(15,19,48,.55);cursor:pointer"></button>
        <section className=${'qg-sheet' + (out ? ' qg-sheet--out' : '')} role="dialog" aria-modal="true" aria-label=${label} style="position:absolute;left:0;right:0;bottom:0;margin:0 auto;width:100%;max-width:480px;max-height:86vh;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:12px 20px calc(28px + env(safe-area-inset-bottom));border-radius:32px 32px 0 0;background:var(--card);color:var(--ink);display:flex;flex-direction:column;gap:16px;box-shadow:0 -16px 40px rgba(21,26,59,.2)">
          <span aria-hidden="true" style="align-self:center;width:44px;height:5px;border-radius:999px;background:var(--line)"></span>
          <div key=${st.sheet} className="qg-fade" style="display:flex;flex-direction:column;gap:16px">${body}</div>
        </section>
      </div>`;
    }

    // ---------------------------------------------------------------- nouvelles idées à voter
    renderPop() {
      const st = this.state, pp = st.pop;
      if (!pp || !pp.open || st.anim || st.tuto != null || !['accueil', 'programme'].includes(st.screen)) return null;
      const done = pp.i >= pp.queue.length;
      const cur = done ? null : st.events.find((e) => e.id === pp.queue[pp.i]);
      // Idée retirée entre-temps : on passe à la suivante.
      if (!done && !cur) { setTimeout(() => this.setState((s) => (s.pop && s.pop.i === pp.i ? { pop: Object.assign({}, s.pop, { i: s.pop.i + 1 }) } : null)), 0); return null; }
      const n = pp.queue.length, votes = cur ? (cur.votes || []).length : 0;
      const author = cur && cur.by ? this.pName(cur.by) : null;
      return html`<div role="dialog" aria-modal="true" aria-label="Nouvelles idées à voter" className="qg-backdrop" style="position:fixed;inset:0;z-index:1140;background:rgba(15,19,48,.6);display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding:14px 14px calc(14px + env(safe-area-inset-bottom))">
        <div key=${done ? 'fini' : cur.id} className="qg-pop" style="width:100%;max-width:452px;box-sizing:border-box;padding:22px 20px 12px;border-radius:30px;background:var(--card);color:var(--ink);display:flex;flex-direction:column;gap:18px;box-shadow:0 24px 48px rgba(15,19,48,.3)">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">
            <span style="font-size:13px;font-weight:700;color:var(--ink2)">${done ? 'Nouvelles idées' : 'Pendant ton absence · ' + (pp.i + 1) + ' sur ' + n}</span>
            <span aria-hidden="true" style="display:flex;gap:5px">${pp.queue.map((_, j) => html`<span key=${j} style=${'height:6px;border-radius:999px;transition:width .3s,background .3s;width:' + (j === pp.i ? '20px' : '6px') + ';background:' + (j <= pp.i ? 'var(--pri)' : 'var(--line)')}></span>`)}</span>
          </div>
          ${!done ? html`<${React.Fragment}>
            <div style="display:flex;flex-direction:column;gap:10px">
              <span style="display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:700;color:var(--acctext)">${Av(this.av(author, cur.by || 'Bande'), 28, 12)}${cur.by ? cur.by + ' propose' : 'Idée de la bande'}</span>
              <h2 style="margin:0;font-size:28px;font-weight:800;line-height:1.15;letter-spacing:-0.02em;text-wrap:balance;overflow-wrap:anywhere">${cur.title}</h2>
              <div style="display:flex;flex-wrap:wrap;gap:8px">
                <span style="padding:8px 12px;border-radius:999px;background:var(--prisoft);color:var(--pritext);font-size:13px;font-weight:700">${this.dayLabel(cur.day) + ' · ' + this.fmtTime(cur.time)}</span>
                <span style="padding:8px 12px;border-radius:999px;background:var(--bg2);color:var(--ink2);font-size:13px;font-weight:700">${votes ? votes + (votes > 1 ? ' sont chauds' : ' est chaud') : 'Personne n’a encore voté'}</span>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.5fr);gap:10px">
              <button onClick=${() => this.answerPop(false)} style="min-height:56px;border-radius:18px;border:0;background:var(--bg2);color:var(--ink);font:inherit;font-weight:700;font-size:16px;cursor:pointer">Bof</button>
              <button onClick=${() => this.answerPop(true)} style="min-height:56px;border-radius:18px;border:0;background:#d42a6a;color:#ffffff;display:inline-flex;align-items:center;justify-content:center;gap:8px;font:inherit;font-weight:700;font-size:16px;cursor:pointer">${Flame(true)}Je suis chaud</button>
            </div>
            <button onClick=${() => this.closePop(false)} style="min-height:44px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:14px;cursor:pointer">Plus tard</button>
          <//>` : html`<${React.Fragment}>
            <div style="display:flex;flex-direction:column;gap:8px">
              <h2 style="margin:0;font-size:30px;font-weight:800;line-height:1.1;letter-spacing:-0.02em">C’est voté${NB}!</h2>
              <p style="margin:0;font-size:15px;line-height:1.5;color:var(--ink2)">${pp.hot ? 'Tu es chaud pour ' + pp.hot + (pp.hot > 1 ? ' idées. Elles sont' : ' idée. Elle est') + ' dans le programme, avec ton vote.' : 'Rien ne t’a tenté. Les idées restent dans le programme si tu changes d’avis.'}</p>
            </div>
            <button onClick=${() => this.closePop(true)} style=${S.cta + ';min-height:54px;border-radius:18px'}>Voir le programme</button>
            <button onClick=${() => this.closePop(false)} style="min-height:44px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:14px;cursor:pointer">Fermer</button>
          <//>`}
        </div>
      </div>`;
    }


    // ---------------------------------------------------------------- tutoriel
    renderTuto() {
      const st = this.state;
      if (st.tuto == null || st.screen !== 'accueil' || st.anim) return null;
      const T = QL.TUTO, i = Math.min(st.tuto, T.length - 1), def = T[i], key = def[0], last = i === T.length - 1;
      const b = st.tutoBox && st.tutoBox.key === key ? st.tutoBox : null;
      const vw = window.innerWidth || 390, vh = window.innerHeight || 844;
      const ease = this.reduced ? 'none' : 'left .4s cubic-bezier(.2,.8,.2,1),top .4s cubic-bezier(.2,.8,.2,1),width .4s cubic-bezier(.2,.8,.2,1),height .4s cubic-bezier(.2,.8,.2,1),border-radius .4s';
      let hole = null, card = 'top:50%;transform:translate(-50%,-50%)';
      if (b) {
        const round = key === 'publier', pad = round ? 4 : 6;
        const x = Math.max(6, b.x - pad), y = Math.max(6, b.y - pad);
        const w = Math.min(vw - 6, b.x + b.w + pad) - x, hh = Math.min(vh - 6, b.y + b.h + pad) - y;
        hole = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px;border-radius:' + (round ? Math.round(Math.max(w, hh) / 2) : 20) + 'px';
        card = (y + hh / 2 < vh / 2 ? 'top:' + (y + hh + 16) + 'px' : 'bottom:' + (vh - y + 16) + 'px') + ';transform:translateX(-50%)';
      }
      const next = () => { if (last) this.endTuto('À toi de jouer' + NB + '!'); else this.setState({ tuto: i + 1 }); };
      return html`<div role="dialog" aria-modal="true" aria-labelledby="qg-tuto-title" aria-describedby="qg-tuto-text" style=${'position:fixed;inset:0;z-index:1150;' + (hole ? '' : 'background:rgba(15,19,48,.74)')}>
        ${hole && html`<span aria-hidden="true" style=${'position:fixed;' + hole + ';box-shadow:0 0 0 3px #ffffff,0 0 0 9999px rgba(15,19,48,.74);pointer-events:none;transition:' + ease}></span>`}
        <div style=${'position:fixed;left:50%;width:min(440px,calc(100% - 40px));box-sizing:border-box;padding:18px 18px 14px;border-radius:24px;background:var(--card);color:var(--ink);display:flex;flex-direction:column;gap:8px;box-shadow:0 20px 40px rgba(0,0,0,.25);' + card}>
          <span aria-hidden="true" style="display:flex;gap:5px">${T.map((_, j) => html`<span key=${j} style=${'height:6px;border-radius:999px;transition:width .3s,background .3s;width:' + (j === i ? '20px' : '6px') + ';background:' + (j <= i ? 'var(--pri)' : 'var(--line)')}></span>`)}</span>
          <h2 id="qg-tuto-title" style="margin:4px 0 0;font-size:20px;font-weight:800;letter-spacing:-0.01em">${def[1]} <span style="font-size:13px;font-weight:600;color:var(--ink3)">${i + 1}/${T.length}</span></h2>
          <p id="qg-tuto-text" style="margin:0;font-size:15px;line-height:1.45;color:var(--ink2)">${def[2]}</p>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:6px">
            ${!last && html`<button onClick=${() => this.endTuto('')} style="min-height:44px;padding:0 4px;border:0;background:transparent;color:var(--ink2);font:inherit;font-weight:700;font-size:14px;cursor:pointer">Passer</button>`}
            <button key=${'n' + i} autoFocus=${true} onClick=${next} style="margin-left:auto;min-height:46px;padding:0 20px;border-radius:14px;border:0;background:var(--pri);color:#ffffff;font:inherit;font-weight:700;font-size:15px;cursor:pointer">${last ? 'C’est parti' : 'Suivant'}</button>
          </div>
        </div>
      </div>`;
    }

    // ---------------------------------------------------------------- animations d'ouverture et de fin
    renderAnim() {
      const st = this.state, A = st.anim, s = st.animStage; if (!A) return null;
      const flakes = Array.from({ length: 22 }, (_, i) => ({ x: (i * 67 + 13) % 420, s: 3 + (i % 4), dur: 5200 + ((i * 937) % 4000), dx: ((i * 29) % 41) - 20 }));
      if (A === 'live') return html`<div role="status" aria-live="polite" style=${'position:fixed;inset:0;z-index:1500;overflow:hidden;transition:opacity .6s ease;opacity:' + (s >= 4 ? 0 : 1)}>
        <span aria-hidden="true" style=${'position:absolute;left:50%;top:75%;width:1600px;height:1600px;margin:-800px 0 0 -800px;border-radius:50%;background:radial-gradient(circle at 50% 40%,#4b5df0,#2f43d6 45%,#1f2fb8 80%);transition:transform .75s cubic-bezier(.7,0,.3,1);transform:scale(' + (s >= 1 ? 1 : 0) + ')'}></span>
        ${flakes.map((f, i) => html`<span key=${i} aria-hidden="true" data-flake="1" data-fall="1000" data-dur=${f.dur} data-dx=${f.dx} style=${`position:absolute;left:${f.x}px;top:-10px;width:${f.s}px;height:${f.s}px;border-radius:50%;background:#ffffff;transition:opacity .6s;opacity:${s >= 2 ? 0.9 : 0}`}></span>`)}
        <svg aria-hidden="true" viewBox="0 0 390 300" preserveAspectRatio="none" style=${'position:absolute;left:0;width:100%;height:300px;bottom:120px;transition:transform .9s cubic-bezier(.2,.8,.2,1);transform:translateY(' + (s >= 2 ? '0px' : '320px') + ')'}><path d="M0 300 60 150l40 40 70-120 60 80 40-40 120 190z" fill="#ffffff" opacity=".28" /></svg>
        <svg aria-hidden="true" viewBox="0 0 390 260" preserveAspectRatio="none" style=${'position:absolute;left:0;width:100%;height:260px;bottom:90px;transition:transform 1s .12s cubic-bezier(.2,.8,.2,1);transform:translateY(' + (s >= 2 ? '0px' : '300px') + ')'}><path d="M0 260 80 110l40 45 75-125 85 130 40-40 70 140z" fill="#ffffff" /><path d="m195 30 26 38-18-7-10 14-9-11-16 8z" fill="#c9d3ff" /></svg>
        <div aria-hidden="true" style=${'position:absolute;left:0;right:0;bottom:0;background:linear-gradient(180deg,#9cc2ff,#3f51e6);transition:height .9s .2s cubic-bezier(.2,.8,.2,1);height:' + (s >= 2 ? '110px' : '0px')}><span data-shimmer="1" style="position:absolute;left:12%;top:24px;width:30%;height:3px;border-radius:2px;background:rgba(255,255,255,.7)"></span><span data-shimmer="2" style="position:absolute;left:50%;top:46px;width:22%;height:3px;border-radius:2px;background:rgba(255,255,255,.6)"></span><span data-shimmer="3" style="position:absolute;left:25%;top:70px;width:38%;height:3px;border-radius:2px;background:rgba(255,255,255,.5)"></span></div>
        <svg aria-hidden="true" width="70" height="70" viewBox="0 0 70 70" style=${'position:absolute;left:0;top:0;transition:transform 1.7s cubic-bezier(.45,0,.25,1);transform:translate(' + (s >= 2 ? 'calc(100vw + 20px)' : '-90px') + ',' + (s >= 2 ? '68vh' : '40vh') + ') rotate(24deg)'}><circle cx="40" cy="12" r="6" fill="#ff4f8b" /><path d="M38 19 30 36l12 6-6 14M30 36l-10 4M38 22l10 8" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><path d="M10 60h52" stroke="#151a3b" strokeWidth="4" strokeLinecap="round" /><path d="m48 30 8 24" stroke="#151a3b" strokeWidth="2" strokeLinecap="round" /></svg>
        <div style=${'position:absolute;left:24px;right:24px;top:18vh;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;color:#ffffff;transition:opacity .5s,transform .6s cubic-bezier(.3,1.5,.5,1);opacity:' + (s >= 3 ? 1 : 0) + ';transform:scale(' + (s >= 3 ? 1 : 0.7) + ')'}>
          <span style="padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.18);font-size:13px;font-weight:800;letter-spacing:.1em;text-transform:uppercase">Ven. 11 déc. · 16 h</span>
          <span style="font-size:40px;font-weight:800;line-height:1.02;letter-spacing:-0.03em">Le QG est ouvert</span>
          <span style="font-size:16px;font-weight:600;color:#dfe3ff">Bon week-end la bande. Annecy est à vous.</span>
        </div>
      </div>`;
      return html`<div role="status" aria-live="polite" style=${'position:fixed;inset:0;z-index:1500;overflow:hidden;transition:opacity .7s ease;opacity:' + (s >= 4 ? 0 : 1)}>
        <span aria-hidden="true" style=${'position:absolute;inset:0;background:linear-gradient(180deg,#2f43d6 0%,#7b5cd6 40%,#ff7a8a 68%,#ffb36b 100%);transition:opacity .9s;opacity:' + (s >= 1 ? 1 : 0)}></span>
        <span aria-hidden="true" style=${'position:absolute;left:50%;width:130px;height:130px;margin-left:-65px;border-radius:50%;background:radial-gradient(circle,#fff3c4,#ffd27a 60%,#ffb36b);box-shadow:0 0 80px rgba(255,210,122,.8);transition:top 2s cubic-bezier(.45,0,.3,1);top:' + (s >= 2 ? '56vh' : '20vh')}></span>
        <svg aria-hidden="true" viewBox="0 0 390 230" preserveAspectRatio="none" style=${'position:absolute;left:0;width:100%;height:230px;bottom:30vh;transition:opacity .9s;opacity:' + (s >= 1 ? 1 : 0)}><path d="M0 230 70 90l45 50 80-120 90 110 45-45 60 145z" fill="#2a2160" /><path d="M0 230 40 170l50 30 60-60 70 70 60-40 110 60z" fill="#3a2d7a" /></svg>
        <div aria-hidden="true" style=${'position:absolute;left:0;right:0;bottom:0;height:30vh;background:linear-gradient(180deg,#5a48d6,#151a3b);transition:opacity .9s;opacity:' + (s >= 1 ? 1 : 0)}><span data-shimmer="1" style="position:absolute;left:34%;top:20px;width:32%;height:4px;border-radius:2px;background:rgba(255,210,122,.8)"></span><span data-shimmer="2" style="position:absolute;left:39%;top:44px;width:22%;height:4px;border-radius:2px;background:rgba(255,210,122,.6)"></span><span data-shimmer="3" style="position:absolute;left:43%;top:66px;width:14%;height:4px;border-radius:2px;background:rgba(255,210,122,.45)"></span></div>
        <div style=${'position:absolute;left:24px;right:24px;top:14vh;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;color:#ffffff;transition:opacity .7s,transform .8s cubic-bezier(.2,.8,.2,1);opacity:' + (s >= 3 ? 1 : 0) + ';transform:translateY(' + (s >= 3 ? '0px' : '30px') + ')'}>
          <span style="font-size:44px;font-weight:800;line-height:1;letter-spacing:-0.03em">C’est fini.</span>
          <span style="font-size:17px;font-weight:600;color:#fff0e6">À l’année prochaine. Si on se parle encore.</span>
        </div>
      </div>`;
    }
  }

  ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));
})();
