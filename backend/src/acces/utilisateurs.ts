export interface Utilisateur {
  nom: string;
  entite: string;
}

/** Utilisateurs fictifs, identifiés par un jeton fixe comme le permet l'énoncé. */
export const UTILISATEURS: ReadonlyMap<string, Utilisateur> = new Map([
  ['jeton-horus', { nom: 'Utilisateur Horus', entite: 'Horus' }],
  ['jeton-strong', { nom: 'Utilisateur Strong', entite: 'Strong' }],
]);
