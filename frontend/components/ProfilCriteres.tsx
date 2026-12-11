import type { Critere } from '@/lib/api';
import { partsDesPoids } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useLangue } from './Langue';
import { FOND_STATUT } from './Statut';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

/**
 * Une bande par cible : chaque segment est un critère, large comme son poids,
 * coloré selon son statut. On y lit le score et la complétude d'un seul coup d'œil.
 */
export function ProfilCriteres({ criteres }: { criteres: Critere[] }) {
  const { t } = useLangue();
  const parts = partsDesPoids(criteres);
  const description = criteres
    .map((c) => `${t.criteres[c.cle]} : ${t.statuts[c.statut]}`)
    .join(', ');

  return (
    <div role="img" aria-label={description} className="flex h-5 min-w-40 gap-0.5">
      {criteres.map((critere, i) => (
        <Tooltip key={critere.cle}>
          <TooltipTrigger asChild>
            <span
              aria-hidden
              className={cn(
                'min-w-1 shrink first:rounded-l-sm last:rounded-r-sm',
                FOND_STATUT[critere.statut],
              )}
              style={{ flexBasis: `${parts[i]}%` }}
            />
          </TooltipTrigger>
          <TooltipContent>
            {t.criteres[critere.cle]} : {t.statuts[critere.statut]}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
