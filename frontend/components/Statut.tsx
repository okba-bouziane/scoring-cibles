import type { Statut } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Badge } from './ui/badge';
import { useLangue } from './Langue';
import { Texte } from './Texte';

/** Fond du segment ou de la pastille : couleur, plus un motif pour inconnu et indisponible. */
export const FOND_STATUT: Record<Statut, string> = {
  correspond: 'bg-correspond',
  ne_correspond_pas: 'bg-ne-correspond-pas',
  inconnu: 'motif-inconnu',
  indisponible: 'motif-indisponible',
};

export const BORDURE_STATUT: Record<Statut, string> = {
  correspond: 'border-l-correspond',
  ne_correspond_pas: 'border-l-ne-correspond-pas',
  inconnu: 'border-l-inconnu border-dashed',
  indisponible: 'border-l-indisponible',
};

const BADGE_STATUT: Record<Statut, string> = {
  correspond: 'bg-correspond text-white',
  ne_correspond_pas: 'border-border bg-transparent text-muted-foreground',
  inconnu: 'border-dashed border-inconnu bg-transparent text-muted-foreground',
  indisponible: 'border-indisponible/50 bg-indisponible-fond text-amber-900',
};

export function BadgeStatut({ statut }: { statut: Statut }) {
  const { t } = useLangue();
  return (
    <Badge className={cn('shrink-0', BADGE_STATUT[statut])}>
      <Texte de={(t) => t.statuts[statut]} />
    </Badge>
  );
}

export function LegendeStatuts() {
  const { t } = useLangue();
  return (
    <ul
      aria-label={t.legende}
      className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground"
    >
      {(Object.keys(FOND_STATUT) as Statut[]).map((statut) => (
        <li key={statut} className="flex items-center gap-2">
          <span aria-hidden className={cn('h-3 w-5 rounded-sm', FOND_STATUT[statut])} />
          <Texte de={(t) => t.statuts[statut]} />
        </li>
      ))}
    </ul>
  );
}
