// Le QG : envoi planifié de l'annonce « propose tes idées ».
// L'orga choisit le moment dans Moi (ligne info « annonce-idees », status « planned »). Cette tâche
// passe tous les quarts d'heure, seulement du 11 au 14 décembre (heure UTC), et envoie si le moment
// est venu. Hors du week-end, elle ne fait rien. L'envoi ne peut avoir lieu qu'une fois (claim).
import { ready, getItems, sendIdees } from '../lib/push.mjs';

export const config = { schedule: '*/15 * 11-14 12 *' };

const WINDOW = { start: Date.parse('2026-12-11T08:00:00+01:00'), end: Date.parse('2026-12-14T20:00:00+01:00') };

export default async () => {
  if (!ready()) return;
  const now = Date.now();
  if (now < WINDOW.start || now > WINDOW.end + 30 * 60000) return;
  const row = (await getItems('info', ['annonce-idees']))[0];
  const at = Number(row && row.at);
  if (!row || row.status !== 'planned' || !(at <= now) || at < WINDOW.start || at > WINDOW.end) return;
  await sendIdees(row.by || '');
};
