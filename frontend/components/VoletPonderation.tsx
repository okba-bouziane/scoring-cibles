'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import type { Api, ChampNote, Parametre } from '@/lib/api';
import { decrireRegle, partsDesPoids, pourcentage } from '@/lib/format';
import { useLangue } from './Langue';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';
import { Skeleton } from './ui/skeleton';
import { Texte } from './Texte';

interface Props {
  ouvert: boolean;
  api: Api;
  fermer: () => void;
  /** Appelé quand des poids ont changé. */
  modifie: () => void;
}

export function VoletPonderation({ ouvert, api, fermer, modifie }: Props) {
  const { t } = useLangue();
  const [parametres, setParametres] = useState<Parametre[] | null>(null);
  const [saisie, setSaisie] = useState<Partial<Record<ChampNote, string>>>({});
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    if (!ouvert) return;
    setParametres(null);
    api
      .parametres()
      .then((liste) => {
        setParametres(liste);
        setSaisie(Object.fromEntries(liste.map((p) => [p.cle, String(p.poids)])));
      })
      .catch((e: Error) => toast.error(e.message));
  }, [api, ouvert]);

  const parts = partsDesPoids(
    (parametres ?? []).map((p) => ({ poids: Number(saisie[p.cle]) || 0 })),
  );

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    if (!parametres) return;
    const changes = parametres.filter((p) => Number(saisie[p.cle]) !== p.poids);
    if (changes.length === 0) return void toast.info(t.aucunPoidsModifie);

    setEnregistrement(true);
    try {
      const misAJour = await Promise.all(
        changes.map((p) => api.modifierPoids(p.cle, Number(saisie[p.cle]))),
      );
      setParametres(parametres.map((p) => misAJour.find((m) => m.cle === p.cle) ?? p));
      toast.success(t.ponderationEnregistree);
      modifie();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <Sheet open={ouvert} onOpenChange={(o) => !o && fermer()}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <form onSubmit={enregistrer} className="flex h-full flex-col">
          <SheetHeader className="border-b pb-4">
            <SheetTitle className="text-lg">
              <Texte de={(t) => t.ponderation} />
            </SheetTitle>
            <SheetDescription>
              <Texte de={(t) => t.ponderationDescription} />
            </SheetDescription>
          </SheetHeader>

          <ul className="flex flex-col divide-y px-4">
            {parametres === null &&
              Array.from({ length: 5 }, (_, i) => (
                <li key={i} className="py-3">
                  <Skeleton className="h-10" />
                </li>
              ))}
            {parametres?.map((p, i) => (
              <li key={p.cle} className="grid grid-cols-[1fr_5.5rem_3rem] items-center gap-3 py-3">
                <Label htmlFor={`poids-${p.cle}`} className="flex flex-col items-start gap-0.5">
                  <Texte de={(t) => t.criteres[p.cle]} />
                  <span className="text-xs font-normal text-muted-foreground">
                    <Texte de={(_, l) => decrireRegle(p.cle, p.regle, l)} />
                  </span>
                </Label>
                <Input
                  id={`poids-${p.cle}`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={1000}
                  step="any"
                  required
                  className="text-right"
                  value={saisie[p.cle] ?? ''}
                  onChange={(e) => setSaisie({ ...saisie, [p.cle]: e.target.value })}
                />
                <span className="text-right text-xs text-muted-foreground">
                  {pourcentage(parts[i] ?? 0)}
                </span>
              </li>
            ))}
          </ul>

          <SheetFooter className="mt-auto border-t">
            <Button type="submit" disabled={!parametres || enregistrement}>
              <Texte de={(t) => (enregistrement ? t.enregistrement : t.enregistrer)} />
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
