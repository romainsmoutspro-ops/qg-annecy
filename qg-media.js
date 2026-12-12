// Le QG : photos et vidéos côté téléphone (aperçu, allègement des vidéos, enregistrement).
// Rien n'est envoyé ici : qg-store.js s'occupe du stockage.
(function () {
  const M = {};

  // Le stockage gratuit accepte 50 Mo par fichier : on garde une marge.
  M.MAX_BYTES = 48 * 1024 * 1024;
  M.MAX_SECONDS = 180;
  M.PHOTO_SIDE = 1920; // assez pour un téléchargement correct, encore léger dans le fil
  const LONG_SIDE = 1280, VIDEO_BITRATE = 1800000;
  // Chargée seulement quand quelqu'un publie une vidéo (environ 200 Ko compressés).
  const LIB = 'https://cdn.jsdelivr.net/npm/mediabunny@1.66.7/dist/bundles/mediabunny.min.mjs';

  M.kindOf = (f) => {
    const t = String((f && f.type) || ''), n = String((f && f.name) || '').toLowerCase();
    if (/^image\//.test(t) || (!t && /\.(jpe?g|png|webp|heic|heif)$/.test(n))) return 'image';
    if (/^video\//.test(t) || (!t && /\.(mp4|mov|m4v|webm)$/.test(n))) return 'video';
    return '';
  };
  const fail = (code, message) => Object.assign(new Error(message), { code, say: message });
  M.mo = (bytes) => Math.max(1, Math.round(bytes / 1048576)) + ' Mo';

  // --- image d'aperçu d'une vidéo -------------------------------------------------------------
  // Le fil n'affiche que cette image : la vidéo n'est téléchargée que si on la lance.
  M.poster = (file) => new Promise((resolve) => {
    const url = URL.createObjectURL(file), v = document.createElement('video');
    const draw = () => {
      const w = v.videoWidth || 0, h = v.videoHeight || 0, r = Math.min(1, 960 / Math.max(w, h, 1));
      const c = document.createElement('canvas'); c.width = Math.round((w || 720) * r); c.height = Math.round((h || 480) * r);
      const g = c.getContext('2d');
      g.fillStyle = '#151a3b'; g.fillRect(0, 0, c.width, c.height);
      try { if (w) g.drawImage(v, 0, 0, c.width, c.height); } catch (e) { /* fond uni */ }
      return { data: c.toDataURL('image/jpeg', 0.8), w, h, dur: isFinite(v.duration) ? Math.round(v.duration * 10) / 10 : 0 };
    };
    let over = false;
    const end = () => { if (over) return; over = true; clearTimeout(t); const out = draw(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); resolve(out); };
    const t = setTimeout(end, 8000); // vidéo illisible ici : on garde un fond uni
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadeddata = () => { try { v.currentTime = Math.min(0.4, (v.duration || 1) / 3); } catch (e) { end(); } };
    v.onseeked = () => setTimeout(end, 60);
    v.onerror = end;
    v.src = url; v.load();
  });

  // --- allègement -----------------------------------------------------------------------------
  // Réduit à 1280 px de long et environ 2 Mbit/s, en MP4 H.264 lisible partout (les iPhone filment
  // en HEVC, que certains Android ne lisent pas). Le son est copié tel quel. Si le téléphone ne
  // sait pas convertir, on renvoie la vidéo d'origine.
  async function convert(file, onPct) {
    const B = await import(LIB);
    const input = new B.Input({ source: new B.BlobSource(file), formats: B.ALL_FORMATS });
    const track = await input.getPrimaryVideoTrack(); if (!track) return null;
    const codec = await track.getCodec(), w = await track.getDisplayWidth(), h = await track.getDisplayHeight();
    // Déjà légère et déjà dans le bon format : inutile de la dégrader.
    if (codec === 'avc' && file.size < 8 * 1048576 && Math.max(w, h) <= 1920 && /mp4/.test(file.type)) return null;
    const scale = Math.min(1, LONG_SIDE / Math.max(w, h)), even = (x) => Math.max(2, Math.round(x * scale / 2) * 2);
    const output = new B.Output({ format: new B.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new B.BufferTarget() });
    const conv = await B.Conversion.init({
      input, output, tracks: 'primary', showWarnings: false,
      video: { width: even(w), height: even(h), fit: 'contain', codec: 'avc', bitrate: VIDEO_BITRATE, forceTranscode: true, allowTransformationMetadata: false },
      audio: {}
    });
    // Pas d'encodeur H.264 ici : on enverra l'original plutôt qu'une vidéo sans image.
    if (!conv.isValid || conv.discardedTracks.some((d) => d.track.type === 'video')) return null;
    conv.onProgress = (p) => onPct && onPct(Math.min(99, Math.round(p * 100)));
    await conv.execute();
    return new Blob([output.target.buffer], { type: 'video/mp4' });
  }
  M.lighten = async (file, onPct) => {
    let out = null;
    try { out = await convert(file, onPct); } catch (e) { out = null; }
    return out && out.size > 1000 && out.size < file.size ? out : file;
  };

  // Vidéo prête à partir : { blob, type, ext, poster, w, h, dur }. Lève une erreur lisible (say).
  M.prepareVideo = async (file, onPct) => {
    const p = await M.poster(file);
    if (p.dur > M.MAX_SECONDS) throw fail('longue', 'Vidéo trop longue : 3 minutes maximum.');
    const blob = await M.lighten(file, onPct);
    if (blob.size > M.MAX_BYTES) throw fail('lourde', 'Vidéo trop lourde (' + M.mo(blob.size) + '). Coupe-la un peu et réessaie.');
    const mov = /quicktime/.test(blob.type) || /\.mov$/i.test(file.name || ''), webm = /webm/.test(blob.type);
    const light = blob !== file;
    return { blob, type: light || !webm ? 'video/mp4' : 'video/webm', ext: light ? 'mp4' : webm ? 'webm' : mov ? 'mov' : 'mp4', poster: p.data, w: p.w, h: p.h, dur: p.dur };
  };

  // Écran allumé pendant la préparation et l'envoi (une vidéo peut prendre une minute).
  M.stayAwake = async () => {
    try { const l = await navigator.wakeLock.request('screen'); return () => { try { l.release(); } catch (e) { /* rien */ } }; } catch (e) { return () => {}; }
  };

  // --- enregistrer sur le téléphone -----------------------------------------------------------
  // iPhone : la feuille de partage (« Enregistrer l'image » range tout dans Photos). Ailleurs :
  // téléchargement direct. Réponse : 'ok', 'shared', 'again' (toucher une 2e fois) ou 'cancel'.
  const kept = new Map(); // derniers fichiers récupérés : un second toucher n'attend plus
  M.fetchFile = async (it) => {
    if (kept.has(it.src)) return kept.get(it.src);
    const r = await fetch(it.src); if (!r.ok) throw new Error('téléchargement ' + r.status);
    const b = await r.blob(), type = b.type || (/\.mp4$/.test(it.name) ? 'video/mp4' : 'image/jpeg');
    const file = new File([b], it.name, { type });
    kept.set(it.src, file); if (kept.size > 20) kept.delete(kept.keys().next().value);
    return file;
  };
  // items : [{ src, name }]
  M.save = async (items, ios) => {
    const files = [];
    for (const it of items) files.push(await M.fetchFile(it));
    if (ios && navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files }); return 'shared'; } catch (e) {
        if (e && e.name === 'AbortError') return 'cancel';
        // La préparation a duré trop longtemps : iOS exige un nouveau toucher.
        if (e && e.name === 'NotAllowedError') return 'again';
        throw e;
      }
    }
    for (const file of files) {
      const url = URL.createObjectURL(file), a = document.createElement('a');
      a.href = url; a.download = file.name; a.style.display = 'none';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      if (files.length > 1) await new Promise((r) => setTimeout(r, 400));
    }
    return 'ok';
  };

  window.QGMedia = M;
})();
