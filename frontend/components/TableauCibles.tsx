import { TriangleAlertIcon } from 'lucide-react';
import type { Cible } from '@/lib/api';
import { cn } from '@/lib/utils';
import { useLangue } from './Langue';
import { ProfilCriteres } from './ProfilCriteres';
import { Score } from './Score';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table';
import { Texte } from './Texte';

interface Props {
  cibles: Cible[];
  selection: string | null;
  ouvrir: (siren: string) => void;
}

const formaterSiren = (siren: string) => siren.replace(/(\d{3})(?=\d)/g, '$1 ');

export function TableauCibles({ cibles, selection, ouvrir }: Props) {
  const { t } = useLangue();
  return (
    <Table className="md:table-fixed">
      <TableCaption className="sr-only">
        <Texte de={(t) => t.legendeTableau} />
      </TableCaption>
      <TableHeader className="max-md:hidden">
        <TableRow>
          <TableHead className="w-14 text-right">
            <Texte de={(t) => t.colonnes.rang} />
          </TableHead>
          <TableHead>
            <Texte de={(t) => t.colonnes.entreprise} />
          </TableHead>
          <TableHead className="w-60">
            <Texte de={(t) => t.colonnes.score} />
          </TableHead>
          <TableHead className="w-[38%]">
            <Texte de={(t) => t.colonnes.profil} />
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {cibles.map((cible, i) => (
          <TableRow
            key={cible.siren}
            data-state={cible.siren === selection ? 'selected' : undefined}
            onClick={() => ouvrir(cible.siren)}
            className="group cursor-pointer max-md:grid max-md:grid-cols-[2rem_1fr] max-md:gap-x-3 max-md:gap-y-2 max-md:py-3"
          >
            <TableCell className="py-4 text-right text-muted-foreground max-md:row-span-3 max-md:py-0 max-md:text-left">
              {cible.score === null ? '' : i + 1}
            </TableCell>
            <TableCell className="py-4 max-md:py-0">
              <button
                type="button"
                className="block text-left font-medium group-hover:underline focus-visible:underline focus-visible:outline-none"
                onClick={(e) => {
                  e.stopPropagation();
                  ouvrir(cible.siren);
                }}
              >
                {cible.nom}
              </button>
              <span className="text-xs text-muted-foreground">
                SIREN {formaterSiren(cible.siren)}
              </span>
            </TableCell>
            <TableCell className="py-4 max-md:py-0">
              <Score cible={cible} />
              {cible.incomplet && (
                <span className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-800">
                  <TriangleAlertIcon className="size-3.5" aria-hidden />
                  <Texte de={(t) => t.registreIndisponible} />
                </span>
              )}
            </TableCell>
            <TableCell className={cn('py-4 max-md:py-0')}>
              <ProfilCriteres criteres={cible.criteres} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
