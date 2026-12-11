'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleAlertIcon, RefreshCwIcon, SlidersHorizontalIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useLangue } from '@/components/Langue';
import { LegendeStatuts } from '@/components/Statut';
import { TableauCibles } from '@/components/TableauCibles';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { VoletCible } from '@/components/VoletCible';
import { VoletPonderation } from '@/components/VoletPonderation';
import { creerApi, UTILISATEURS, type Cible } from '@/lib/api';
import { LANGUES, type Langue } from '@/lib/i18n';
import { Texte } from '@/components/Texte';

const CLE_UTILISATEUR = 'utilisateur';

export default function Page() {
  const { t, langue, changer } = useLangue();
  const [jeton, setJeton] = useState(UTILISATEURS[0]!.jeton);
  const [cibles, setCibles] = useState<Cible[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [selection, setSelection] = useState<string | null>(null);
  const [ponderationOuverte, setPonderationOuverte] = useState(false);
  const [recalculEnCours, setRecalculEnCours] = useState(false);

  const api = useMemo(() => creerApi(jeton), [jeton]);
  const utilisateur = UTILISATEURS.find((u) => u.jeton === jeton)!;

  useEffect(() => {
    const memorise = localStorage.getItem(CLE_UTILISATEUR);
    if (memorise && UTILISATEURS.some((u) => u.jeton === memorise)) setJeton(memorise);
  }, []);

  const charger = useCallback(async () => {
    try {
      setCibles(await api.lister());
      setErreur(null);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : String(e));
    }
  }, [api]);

  useEffect(() => {
    setCibles(null);
    setSelection(null);
    void charger();
  }, [charger]);

  function changerUtilisateur(nouveau: string) {
    if (!nouveau) return;
    localStorage.setItem(CLE_UTILISATEUR, nouveau);
    setJeton(nouveau);
  }

  async function recalculerTout() {
    setRecalculEnCours(true);
    try {
      setCibles(await api.recalculerTout());
      toast.success(t.toutRecalcule);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setRecalculEnCours(false);
    }
  }

  const scoresPerimes = cibles?.some((c) => c.perime) ?? false;

  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <h1 className="font-semibold">
            <Texte de={(t) => t.titre} />
          </h1>
          <div className="flex items-center gap-2">
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              aria-label={t.entite}
              value={jeton}
              onValueChange={changerUtilisateur}
            >
              {UTILISATEURS.map((u) => (
                <ToggleGroupItem
                  key={u.jeton}
                  value={u.jeton}
                  className="px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  {u.entite}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              aria-label={t.langue}
              value={langue}
              onValueChange={(valeur) => valeur && changer(valeur as Langue)}
            >
              {LANGUES.map((l) => (
                <ToggleGroupItem
                  key={l}
                  value={l}
                  lang={l}
                  aria-label={l === 'fr' ? 'Français' : 'English'}
                  className="px-2.5 uppercase data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
                >
                  {l}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8">
        {scoresPerimes && (
          <Alert>
            <RefreshCwIcon aria-hidden />
            <AlertTitle>
              <Texte de={(t) => t.perimesTitre} />
            </AlertTitle>
            <AlertDescription>
              <Texte de={(t) => t.perimes} />
            </AlertDescription>
          </Alert>
        )}
        {erreur && (
          <Alert variant="destructive" role="alert">
            <CircleAlertIcon aria-hidden />
            <AlertTitle>
              <Texte de={(t) => t.erreurChargement} />
            </AlertTitle>
            <AlertDescription>{erreur}</AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex max-w-2xl flex-col gap-1.5">
              <CardTitle className="text-lg">{utilisateur.entite}</CardTitle>
              <CardDescription>
                <Texte de={(t) => t.intro(utilisateur.entite)} />
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setPonderationOuverte(true)}>
                <SlidersHorizontalIcon aria-hidden />
                <Texte de={(t) => t.modifierPonderation} />
              </Button>
              <Button onClick={recalculerTout} disabled={recalculEnCours}>
                <RefreshCwIcon
                  aria-hidden
                  className={recalculEnCours ? 'animate-spin' : undefined}
                />
                <Texte de={(t) => (recalculEnCours ? t.recalculEnCours : t.recalculerTout)} />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <LegendeStatuts />
            {cibles === null && !erreur && (
              <div className="flex flex-col gap-2" aria-label={t.chargement}>
                {Array.from({ length: 3 }, (_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            )}
            {cibles?.length === 0 && (
              <p className="py-10 text-center text-muted-foreground">
                <Texte de={(t) => t.vide(utilisateur.entite)} />
              </p>
            )}
            {cibles && cibles.length > 0 && (
              <TableauCibles cibles={cibles} selection={selection} ouvrir={setSelection} />
            )}
          </CardContent>
        </Card>
      </main>

      <VoletCible
        cible={cibles?.find((c) => c.siren === selection)}
        api={api}
        fermer={() => setSelection(null)}
        actualiser={charger}
      />
      <VoletPonderation
        ouvert={ponderationOuverte}
        api={api}
        fermer={() => setPonderationOuverte(false)}
        modifie={charger}
      />
    </>
  );
}
