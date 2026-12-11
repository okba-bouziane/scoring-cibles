'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LegendeStatuts } from '@/components/ProfilCriteres';
import { TableauCibles } from '@/components/TableauCibles';
import { VoletCible } from '@/components/VoletCible';
import { VoletPonderation } from '@/components/VoletPonderation';
import { creerApi, UTILISATEURS, type Cible } from '@/lib/api';

const CLE_UTILISATEUR = 'utilisateur';

export default function Page() {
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
    localStorage.setItem(CLE_UTILISATEUR, nouveau);
    setJeton(nouveau);
  }

  async function recalculerTout() {
    setRecalculEnCours(true);
    try {
      setCibles(await api.recalculerTout());
    } catch (e) {
      setErreur(e instanceof Error ? e.message : String(e));
    } finally {
      setRecalculEnCours(false);
    }
  }

  const scoresPerimes = cibles?.some((c) => c.perime) ?? false;
  const cibleChoisie = cibles?.find((c) => c.siren === selection);

  return (
    <>
      <header className="barre">
        <h1>Cibles d&apos;acquisition</h1>
        <fieldset className="choix-entite">
          <legend>Entité</legend>
          {UTILISATEURS.map((u) => (
            <label key={u.jeton} className={u.jeton === jeton ? 'actif' : undefined}>
              <input
                type="radio"
                name="entite"
                value={u.jeton}
                checked={u.jeton === jeton}
                onChange={() => changerUtilisateur(u.jeton)}
              />
              {u.entite}
            </label>
          ))}
        </fieldset>
      </header>

      <main className="page">
        <div className="intro">
          <p>
            Les cibles de l&apos;entité {utilisateur.entite}, de la mieux notée à la moins bien
            notée. Une donnée inconnue ne compte ni pour ni contre : le score indique sur quelle
            part de la grille il a été calculé.
          </p>
          <div className="intro-actions">
            <button type="button" className="bouton" onClick={() => setPonderationOuverte(true)}>
              Modifier la pondération
            </button>
            <button
              type="button"
              className="bouton"
              onClick={recalculerTout}
              disabled={recalculEnCours}
            >
              {recalculEnCours ? 'Recalcul…' : 'Recalculer toutes les cibles'}
            </button>
          </div>
        </div>

        {scoresPerimes && (
          <p className="bandeau bandeau-alerte">
            La pondération a changé depuis le dernier calcul de certaines cibles : leurs scores
            utilisent encore l&apos;ancienne. Recalculez les cibles pour appliquer la nouvelle.
          </p>
        )}
        {erreur && (
          <p className="bandeau bandeau-alerte" role="alert">
            Impossible de charger les cibles : {erreur}
          </p>
        )}

        {cibles === null && !erreur && <p className="chargement">Chargement des cibles…</p>}
        {cibles?.length === 0 && (
          <p className="vide">
            Aucune cible pour l&apos;entité {utilisateur.entite}. Importez un CSV depuis l&apos;API
            (POST /api/cibles/import).
          </p>
        )}
        {cibles && cibles.length > 0 && (
          <>
            <LegendeStatuts />
            <TableauCibles cibles={cibles} selection={selection} ouvrir={setSelection} />
          </>
        )}
      </main>

      {cibleChoisie && (
        <VoletCible
          cible={cibleChoisie}
          api={api}
          fermer={() => setSelection(null)}
          actualiser={charger}
        />
      )}
      {ponderationOuverte && (
        <VoletPonderation api={api} fermer={() => setPonderationOuverte(false)} modifie={charger} />
      )}
    </>
  );
}
