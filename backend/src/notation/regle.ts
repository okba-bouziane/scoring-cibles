import { CHAMPS_NUMERIQUES, type ChampNote, type Regle } from './types.js';

const estNombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const estListeDeTextes = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string' && x.trim() !== '');

/** Valide une règle reçue de l'extérieur et n'en garde que les champs attendus. */
export function lireRegle(
  champ: ChampNote,
  brut: Record<string, unknown>,
): Regle | { erreur: string } {
  const numerique = (CHAMPS_NUMERIQUES as readonly string[]).includes(champ);

  if (numerique && brut.type === 'intervalle') {
    const { min, max } = brut;
    if (!estNombre(min) || !estNombre(max))
      return { erreur: 'min et max doivent être des nombres' };
    if (min > max) return { erreur: 'min doit être inférieur ou égal à max' };
    return { type: 'intervalle', min, max };
  }
  if (numerique && brut.type === 'superieur') {
    if (!estNombre(brut.seuil)) return { erreur: 'seuil doit être un nombre' };
    return { type: 'superieur', seuil: brut.seuil };
  }
  if (!numerique && (brut.type === 'prefixe' || brut.type === 'valeur')) {
    if (!estListeDeTextes(brut.valeurs)) {
      return { erreur: 'valeurs doit être une liste non vide de textes' };
    }
    return { type: brut.type, valeurs: brut.valeurs };
  }
  const attendus = numerique ? 'intervalle ou superieur' : 'prefixe ou valeur';
  return { erreur: `type de règle attendu pour ${champ} : ${attendus}` };
}
