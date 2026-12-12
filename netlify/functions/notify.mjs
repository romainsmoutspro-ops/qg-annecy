// Le QG : notification après une publication.
// L'appli appelle POST /.netlify/functions/notify avec { kind, ids } juste après avoir enregistré
// une photo, une dinguerie ou une dépense. On ne fait pas confiance au contenu envoyé : on relit
// l'élément dans la base, on vérifie qu'il est récent et pas déjà notifié, puis on prévient la bande.
import { ready, json, getItems, claim, sendToBand, sendIdees, eur, cut } from '../lib/push.mjs';

const RECENT_MS = 15 * 60 * 1000; // un élément plus vieux que 15 min ne déclenche plus rien

const ANNONCES = {
  'photo-profil': {
    title: 'Ta photo de profil',
    body: (p) => p + ', ajoute une photo sur ton profil pour que la bande te reconnaisse dans le fil. Ça prend 10 secondes.',
    url: './?ecran=profil'
  }
};

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST attendu' });
  if (!ready()) return json(503, { error: 'notifications pas encore configurées' });
  let body;
  try { body = await req.json(); } catch (e) { return json(400, { error: 'JSON attendu' }); }
  const kind = String((body && body.kind) || '');
  const ids = (Array.isArray(body.ids) ? body.ids : [body.id]).filter((x) => typeof x === 'string' && x.length > 0 && x.length < 80).slice(0, 20);

  try {
    // Test depuis l'appli (Moi > Notifications) : seulement vers la personne, une fois toutes les 10 min.
    if (kind === 'test') {
      const person = String(body.person || '').slice(0, 60);
      if (!person) return json(400, { error: 'prénom manquant' });
      if (!(await claim('test:' + person + ':' + Math.floor(Date.now() / 600000)))) return json(200, { skipped: 'déjà testé il y a moins de 10 min' });
      const stats = await sendToBand((p) => p === person ? { title: 'Le QG', body: 'Les notifications marchent. À très vite au QG' + ' !', tag: 'test' } : null);
      return json(200, stats);
    }

    // Annonces de l'orga : le texte est écrit ici, personne ne peut envoyer un message libre.
    // Chaque annonce ne part qu'une fois par jour ; persons limite éventuellement les destinataires.
    // « Propose tes idées » : une seule fois en tout (pas une fois par jour).
    if (kind === 'annonce' && body.id === 'idees') return json(200, await sendIdees(String(body.by || '').slice(0, 60)));
    if (kind === 'annonce') {
      const a = ANNONCES[String(body.id || '')];
      if (!a) return json(400, { error: 'annonce inconnue' });
      const only = Array.isArray(body.persons) ? body.persons.map((x) => String(x).slice(0, 60)) : null;
      if (!(await claim('annonce:' + body.id + ':' + new Date().toISOString().slice(0, 10)))) return json(200, { skipped: 'déjà envoyée aujourd’hui' });
      const stats = await sendToBand((p) => (only && !only.includes(p)) ? null : { title: a.title, body: a.body(p), tag: 'annonce-' + body.id, url: a.url });
      return json(200, stats);
    }

    if (!['photos', 'quotes', 'expenses'].includes(kind) || !ids.length) return json(400, { error: 'élément inconnu' });
    const items = (await getItems(kind, ids)).filter((x) => x && Date.now() - Number(x.at || 0) < RECENT_MS);
    if (!items.length) return json(200, { skipped: 'rien de récent' });
    const first = items[0];
    if (!(await claim(kind + ':' + first.id))) return json(200, { skipped: 'déjà notifié' });

    let stats;
    if (kind === 'photos') {
      const by = first.by || 'Quelqu’un';
      // media : photos et vidéos d'un même post (v4) ; sinon une ligne par photo (ancienne version).
      const media = items.reduce((a, x) => a.concat(Array.isArray(x.media) && x.media.length ? x.media : [{ type: 'image' }]), []);
      const nv = media.filter((x) => x && x.type === 'video').length, np = media.length - nv;
      const say = (n, w) => n === 1 ? 'une ' + w : n + ' ' + w + 's';
      const what = [np ? say(np, 'photo') : '', nv ? say(nv, 'vidéo') : ''].filter(Boolean).join(' et ');
      const body = by + ' a posté ' + what + (first.place ? ' · ' + cut(first.place, 40) : '') + (first.caption ? '\n' + cut(first.caption, 80) : '');
      stats = await sendToBand((p) => p === first.by ? null : { title: np ? 'Nouvelle photo au QG' : 'Nouvelle vidéo au QG', body, tag: 'photo-' + first.id });
    } else if (kind === 'quotes') {
      const body = '« ' + cut(first.text, 100) + ' » ' + (first.author || '');
      stats = await sendToBand((p) => p === first.by ? null : { title: 'Nouvelle dinguerie', body, tag: 'dinguerie-' + first.id });
    } else {
      // Parts ajustées (shares) si elles existent, sinon parts égales entre les personnes cochées.
      const shares = first.shares && typeof first.shares === 'object' ? first.shares : null;
      const forWho = shares ? Object.keys(shares) : Array.isArray(first.for) ? first.for : [];
      const part = (p) => shares ? Number(shares[p] || 0) : (forWho.length ? Number(first.amount || 0) / forWho.length : 0);
      stats = await sendToBand((p) => (p === first.payer || !forWho.includes(p)) ? null : {
        title: 'Tricount',
        body: (first.payer || 'Quelqu’un') + ' a ajouté « ' + cut(first.label, 50) + ' » · ta part ' + eur(part(p)),
        tag: 'depense-' + first.id
      });
    }
    return json(200, stats);
  } catch (e) {
    return json(500, { error: 'envoi impossible', detail: String((e && e.message) || e) });
  }
};
