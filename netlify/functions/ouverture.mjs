// QG Annecy : rappel automatique une heure avant l'ouverture du QG.
// Tâche planifiée Netlify : le 11 décembre à 14 h UTC, soit 15 h à Annecy (ouverture à 16 h).
import { ready, getItems, claim, sendToBand, parisDay } from '../lib/push.mjs';

export const config = { schedule: '0 14 11 12 *' };

export default async () => {
  if (!ready() || parisDay() !== '2026-12-11') return;
  if (!(await claim('ouverture-2026'))) return;
  let address = '12 Rue des Jardins';
  try {
    const info = await getItems('info', ['qg']);
    if (info[0] && info[0].address) address = String(info[0].address).split(',')[0];
  } catch (e) { /* on garde l'adresse par défaut */ }
  await sendToBand(() => ({ title: 'Le QG ouvre dans 1 h', body: 'Rendez-vous au ' + address + '. Les clés sont prêtes.', tag: 'ouverture' }));
};
