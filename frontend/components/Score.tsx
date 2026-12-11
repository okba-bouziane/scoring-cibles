import type { Cible } from '@/lib/api';
import { pourcentage } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useLangue } from './Langue';
import { Texte } from './Texte';

/** Le score n'apparaît jamais sans sa complétude. */
export function Score({ cible, grand = false }: { cible: Cible; grand?: boolean }) {
  const { t } = useLangue();
  return (
    <div className={cn('flex gap-x-2', grand ? 'flex-col' : 'items-baseline')}>
      <span
        className={cn(
          'font-semibold whitespace-nowrap',
          grand ? 'text-4xl tracking-tight' : 'min-w-16 text-xl',
        )}
      >
        {cible.score === null ? '–' : pourcentage(cible.score)}
      </span>
      <span className={cn('text-muted-foreground', grand ? 'text-sm' : 'text-xs leading-tight')}>
        <Texte
          de={(t) =>
            cible.score === null ? t.aucunCritere : t.scoreBase(pourcentage(cible.completude))
          }
        />
      </span>
    </div>
  );
}
