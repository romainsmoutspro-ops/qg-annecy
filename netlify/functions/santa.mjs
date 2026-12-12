// Le QG : Secret Santa. Appelée par l'appli en POST.
// - { verifier: true } -> dit si le tirage est possible, sans rien en révéler ;
// - { nom }            -> le duo de cette personne, qui elle gâte, et la liste des duos ;
// - { prevenir: true } -> la notification à toute la bande, une seule fois.
// Les deux derniers ne répondent que si l'orga a lancé le Secret Santa (ligne info « santa »).
import { ready, json, env, getItems, claim, sendToBand } from '../lib/push.mjs';
import { JOUEURS, NOTIF, tirage, valide } from '../lib/santa.mjs';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST attendu' });
  if (!ready()) return json(503, { error: 'pas encore configuré' });
  let body;
  try { body = await req.json(); } catch (e) { return json(400, { error: 'JSON attendu' }); }
  try {
    const { duos, cibles } = await tirage(env('VAPID_PRIVATE_KEY'));
    if (body && body.verifier) return json(200, { ok: valide(duos, cibles), joueurs: JOUEURS.length, equipes: duos.map((d) => d.length) });

    const row = (await getItems('info', ['santa']))[0];
    if (!row || row.status !== 'open') return json(403, { error: 'pas encore lancé' });

    if (body && body.prevenir) {
      if (!(await claim('santa:lancement'))) return json(200, { skipped: 'déjà envoyée' });
      const r = await sendToBand((p) => JOUEURS.includes(p) ? NOTIF : null, { horsPlafond: true, ttl: 12 * 3600 });
      return json(200, { sent: r.sent, reached: r.reached });
    }
    const nom = String((body && body.nom) || '');
    if (!JOUEURS.includes(nom)) return json(400, { error: 'prénom inconnu' });
    return json(200, { duo: duos.find((d) => d.includes(nom)).filter((n) => n !== nom), cible: cibles[nom], duos });
  } catch (e) {
    return json(500, { error: 'tirage impossible', detail: String((e && e.message) || e) });
  }
};
