import type { Cible } from '@/lib/api';
import { pourcentage } from '@/lib/format';

/** Le score n'apparaît jamais sans sa complétude. */
export function Score({ cible, grand = false }: { cible: Cible; grand?: boolean }) {
  return (
    <div className={grand ? 'score score-grand' : 'score'}>
      <span className="score-valeur">{cible.score === null ? '–' : pourcentage(cible.score)}</span>
      <span className="score-base">
        {cible.score === null
          ? 'aucun critère connu'
          : `calculé sur ${pourcentage(cible.completude)} des critères`}
      </span>
    </div>
  );
}
