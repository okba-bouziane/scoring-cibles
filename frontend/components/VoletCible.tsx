'use client';

import { useState } from 'react';
import { DatabaseIcon, RefreshCwIcon, TriangleAlertIcon } from 'lucide-react';
import { toast } from 'sonner';
import type { Api, Cible } from '@/lib/api';
import {
  decrireOrigine,
  decrireRegle,
  formaterDate,
  formaterValeur,
  partsDesPoids,
  pourcentage,
} from '@/lib/format';
import { cn } from '@/lib/utils';
import { useLangue } from './Langue';
import { Score } from './Score';
import { BadgeStatut, BORDURE_STATUT } from './Statut';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { Button } from './ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import { Texte } from './Texte';

interface Props {
  cible: Cible | undefined;
  api: Api;
  fermer: () => void;
  /** Appelé après une action qui a recalculé la cible. */
  actualiser: () => Promise<void>;
}

export function VoletCible({ cible, api, fermer, actualiser }: Props) {
  const { t } = useLangue();
  const [enCours, setEnCours] = useState<'enrichir' | 'recalculer' | null>(null);

  async function agir(siren: string, action: 'enrichir' | 'recalculer') {
    setEnCours(action);
    try {
      if (action === 'enrichir') {
        const { registre } = await api.enrichir(siren);
        if (registre === 'panne') toast.warning(t.registre.panne);
        else toast.success(t.registre[registre]);
      } else {
        await api.recalculer(siren);
        toast.success(t.recalcule);
      }
      await actualiser();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setEnCours(null);
    }
  }

  const aCompleter = cible?.criteres.some(
    (c) => (c.cle === 'effectif' || c.cle === 'resultat_net') && c.valeur === null,
  );
  const parts = partsDesPoids(cible?.criteres ?? []);

  return (
    <Sheet open={cible !== undefined} onOpenChange={(ouvert) => !ouvert && fermer()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {cible && (
          <>
            <SheetHeader className="border-b pb-4">
              <SheetTitle className="text-lg">{cible.nom}</SheetTitle>
              <SheetDescription>
                SIREN {cible.siren} · <Texte de={(t) => t.entiteDe(cible.entite)} />
              </SheetDescription>
            </SheetHeader>

            <div className="flex flex-col gap-4 p-4">
              <Score cible={cible} grand />
              {cible.perime && (
                <Alert>
                  <RefreshCwIcon aria-hidden />
                  <AlertTitle>
                    <Texte de={(t) => t.perimesTitre} />
                  </AlertTitle>
                  <AlertDescription>
                    <Texte de={(t) => t.perimeCible} />
                  </AlertDescription>
                </Alert>
              )}
              {cible.incomplet && (
                <Alert className="border-indisponible/40 bg-indisponible-fond text-amber-900">
                  <TriangleAlertIcon aria-hidden />
                  <AlertTitle>
                    <Texte de={(t) => t.incompletTitre} />
                  </AlertTitle>
                  <AlertDescription className="text-amber-900/90">
                    <Texte de={(t) => t.incomplet} />
                  </AlertDescription>
                </Alert>
              )}

              <ul className="flex flex-col gap-3">
                {cible.criteres.map((critere, i) => (
                  <li
                    key={critere.cle}
                    className={cn(
                      'rounded-r-lg border border-l-4 bg-card p-3',
                      BORDURE_STATUT[critere.statut],
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium">
                        <Texte de={(t) => t.criteres[critere.cle]} />
                      </h3>
                      <BadgeStatut statut={critere.statut} />
                    </div>
                    <p
                      className={cn(
                        'mt-1 mb-2',
                        critere.valeur === null
                          ? 'text-sm text-muted-foreground italic'
                          : 'text-lg font-semibold',
                      )}
                    >
                      <Texte
                        de={(t, l) =>
                          formaterValeur(critere.cle, critere.valeur, l) ||
                          (critere.statut === 'indisponible' ? t.nonObtenue : t.nonRenseignee)
                        }
                      />
                    </p>
                    <dl className="grid grid-cols-[5.5rem_1fr] gap-y-0.5 text-xs">
                      <dt className="text-muted-foreground">
                        <Texte de={(t) => t.attendu} />
                      </dt>
                      <dd>
                        <Texte
                          de={(_, l) =>
                            critere.regle ? decrireRegle(critere.cle, critere.regle, l) : '–'
                          }
                        />
                      </dd>
                      <dt className="text-muted-foreground">
                        <Texte de={(t) => t.poids} />
                      </dt>
                      <dd>
                        {critere.poids} (
                        <Texte de={(t) => t.partGrille(pourcentage(parts[i] ?? 0))} />)
                      </dd>
                      <dt className="text-muted-foreground">
                        <Texte de={(t) => t.origine} />
                      </dt>
                      <dd>
                        <Texte de={(_, l) => decrireOrigine(critere, l)} />
                      </dd>
                    </dl>
                  </li>
                ))}
              </ul>
            </div>

            <SheetFooter className="mt-auto border-t">
              <div className="flex flex-wrap gap-2">
                {aCompleter && (
                  <Button disabled={enCours !== null} onClick={() => agir(cible.siren, 'enrichir')}>
                    <DatabaseIcon aria-hidden />
                    <Texte de={(t) => (enCours === 'enrichir' ? t.consultation : t.completer)} />
                  </Button>
                )}
                <Button
                  variant="outline"
                  disabled={enCours !== null}
                  onClick={() => agir(cible.siren, 'recalculer')}
                >
                  <RefreshCwIcon
                    aria-hidden
                    className={cn(enCours === 'recalculer' && 'animate-spin')}
                  />
                  <Texte de={(t) => t.recalculer} />
                </Button>
              </div>
              {cible.calculId !== null && cible.calculeLe && (
                <p className="text-xs text-muted-foreground">
                  <Texte
                    de={(t, l) =>
                      t.calcul(cible.calculId!, formaterDate(cible.calculeLe!, l, true))
                    }
                  />
                </p>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
