import type { Critere } from '@/lib/api';
import { LIBELLES_STATUT, partsDesPoids } from '@/lib/format';

/**
 * Une bande par cible : chaque segment est un critère, large comme son poids,
 * coloré selon son statut. On y lit le score et la complétude d'un seul coup d'œil.
 */
export function ProfilCriteres({ criteres }: { criteres: Critere[] }) {
  const parts = partsDesPoids(criteres);
  const description = criteres.map((c) => `${c.libelle} : ${LIBELLES_STATUT[c.statut]}`).join(', ');

  return (
    <div className="profil" role="img" aria-label={description}>
      {criteres.map((critere, i) => (
        <span
          key={critere.cle}
          className={`segment statut-${critere.statut}`}
          style={{ flexBasis: `${parts[i]}%` }}
          title={`${critere.libelle} : ${LIBELLES_STATUT[critere.statut]}`}
        />
      ))}
    </div>
  );
}

export function LegendeStatuts() {
  return (
    <ul className="legende" aria-label="Légende du profil">
      {Object.entries(LIBELLES_STATUT).map(([statut, libelle]) => (
        <li key={statut}>
          <span className={`pastille statut-${statut}`} aria-hidden />
          {libelle}
        </li>
      ))}
    </ul>
  );
}
