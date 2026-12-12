// Le QG : Secret Santa du week-end. Les duos de shopping, puis qui gâte qui.
// Rien n'est écrit nulle part : le tirage se recalcule à l'identique à partir de la clé secrète VAPID
// (variable Netlify). Il n'est donc ni dans la base ni déductible du code, qui est public.
import { webcrypto } from 'node:crypto';

// Les prénoms doivent être écrits comme dans l'appli (et comme QGLogic.SANTA.players). Ne plus
// toucher à cette liste une fois le Secret Santa lancé : le tirage changerait.
export const JOUEURS = ['Alice', 'Axel', 'Bastien', 'Clement', 'Elodie', 'Fabrice', 'Karla', 'Margaud', 'Romain'];

const bytes = (s) => new TextEncoder().encode(String(s));
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');

// 1. Les duos : on mélange les joueurs et on les prend deux par deux (trois à la fin si impair).
// 2. Qui gâte qui : on mélange à nouveau, chacun reçoit le nom qui tombe en face du sien. On
//    recommence tant que quelqu'un tombe sur lui-même ou sur une personne de son duo : le résultat
//    est un tirage au hasard parmi tous ceux qui respectent la règle.
export async function tirage(secret) {
  if (!secret) throw new Error('clé du tirage manquante');
  const key = await webcrypto.subtle.importKey('raw', bytes(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const melange = async (quoi) => {
    const rangs = await Promise.all(JOUEURS.map(async (nom) => ({ nom, rang: hex(await webcrypto.subtle.sign('HMAC', key, bytes('le-qg-santa-2026:' + quoi + ':' + nom))) })));
    return rangs.sort((a, b) => (a.rang < b.rang ? -1 : 1)).map((x) => x.nom);
  };
  const ordre = await melange('duos'), duos = [];
  while (ordre.length) duos.push(ordre.splice(0, ordre.length === 3 ? 3 : 2));
  for (let essai = 0; essai < 2000; essai++) {
    const noms = await melange('cibles:' + essai), cibles = {};
    JOUEURS.forEach((nom, i) => { cibles[nom] = noms[i]; });
    if (valide(duos, cibles)) return { duos, cibles };
  }
  throw new Error('aucun tirage possible');
}

// Chacun gâte une personne différente, jamais lui-même ni quelqu'un de son duo.
export function valide(duos, cibles) {
  const pris = new Set(Object.values(cibles));
  return pris.size === JOUEURS.length && JOUEURS.every((nom) => JOUEURS.includes(cibles[nom]) && !(duos.find((d) => d.includes(nom)) || [nom]).includes(cibles[nom]));
}

export const NOTIF = { title: 'Secret Santa', body: 'Ton duo et ton cadeau t’attendent dans l’appli. Ouvre-le à l’abri des regards.', tag: 'santa', url: './' };
