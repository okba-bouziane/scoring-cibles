'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Api, ChampNote, Parametre } from '@/lib/api';
import { decrireRegle, partsDesPoids } from '@/lib/format';

interface Props {
  api: Api;
  fermer: () => void;
  /** Appelé quand des poids ont changé : les scores affichés ne sont plus à jour. */
  modifie: () => void;
}

export function VoletPonderation({ api, fermer, modifie }: Props) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [parametres, setParametres] = useState<Parametre[] | null>(null);
  const [saisie, setSaisie] = useState<Partial<Record<ChampNote, string>>>({});
  const [etat, setEtat] = useState<{ texte: string; ton: 'info' | 'alerte' } | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    dialogue.current?.showModal();
    api
      .parametres()
      .then((liste) => {
        setParametres(liste);
        setSaisie(Object.fromEntries(liste.map((p) => [p.cle, String(p.poids)])));
      })
      .catch((e: Error) => setEtat({ texte: e.message, ton: 'alerte' }));
  }, [api]);

  const apercu = (parametres ?? []).map((p) => ({ poids: Number(saisie[p.cle]) || 0 }));
  const parts = partsDesPoids(apercu);

  async function enregistrer(e: FormEvent) {
    e.preventDefault();
    if (!parametres) return;
    const changes = parametres.filter((p) => Number(saisie[p.cle]) !== p.poids);
    if (changes.length === 0) return setEtat({ texte: 'Aucun poids modifié.', ton: 'info' });

    setEnregistrement(true);
    setEtat(null);
    try {
      const misAJour = await Promise.all(
        changes.map((p) => api.modifierPoids(p.cle, Number(saisie[p.cle]))),
      );
      setParametres(parametres.map((p) => misAJour.find((m) => m.cle === p.cle) ?? p));
      setEtat({ texte: 'Pondération enregistrée.', ton: 'info' });
      modifie();
    } catch (err) {
      setEtat({ texte: err instanceof Error ? err.message : String(err), ton: 'alerte' });
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <dialog ref={dialogue} className="volet" aria-labelledby="ponderation-titre" onClose={fermer}>
      <form className="volet-contenu" onSubmit={enregistrer}>
        <header className="volet-entete">
          <div>
            <h2 id="ponderation-titre">Pondération</h2>
            <p className="siren">
              Commune à tout le groupe. Les scores changent au prochain recalcul.
            </p>
          </div>
          <button type="button" className="bouton-fermer" onClick={() => dialogue.current?.close()}>
            Fermer
          </button>
        </header>

        {parametres === null && !etat && <p>Chargement…</p>}
        <ul className="poids">
          {parametres?.map((p, i) => (
            <li key={p.cle}>
              <label htmlFor={`poids-${p.cle}`}>
                <span className="poids-libelle">{p.libelle}</span>
                <span className="poids-regle">{decrireRegle(p.cle, p.regle)}</span>
              </label>
              <input
                id={`poids-${p.cle}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={1000}
                step="any"
                required
                value={saisie[p.cle] ?? ''}
                onChange={(e) => setSaisie({ ...saisie, [p.cle]: e.target.value })}
              />
              <span className="poids-part">{Math.round(parts[i] ?? 0)} %</span>
            </li>
          ))}
        </ul>

        <div className="volet-actions">
          <button
            type="submit"
            className="bouton bouton-principal"
            disabled={!parametres || enregistrement}
          >
            {enregistrement ? 'Enregistrement…' : 'Enregistrer la pondération'}
          </button>
        </div>
        <p role="status" className={etat ? `bandeau bandeau-${etat.ton}` : 'visuellement-cache'}>
          {etat?.texte}
        </p>
      </form>
    </dialog>
  );
}
