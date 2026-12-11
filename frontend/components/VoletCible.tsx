'use client';

import { useEffect, useRef, useState } from 'react';
import type { Api, Cible, EtatRegistre } from '@/lib/api';
import {
  decrireOrigine,
  decrireRegle,
  formaterValeur,
  LIBELLES_STATUT,
  partsDesPoids,
} from '@/lib/format';
import { Score } from './Score';

const MESSAGES_REGISTRE: Record<EtatRegistre, string> = {
  trouve: 'Données complétées depuis le registre.',
  absent: 'Le registre ne connaît pas cette entreprise. Les critères restent inconnus.',
  panne:
    'Le registre ne répond pas. Les critères concernés sont marqués indisponibles ; réessayez plus tard.',
  non_sollicite: 'Aucune donnée à compléter : le registre n’a pas été consulté.',
};

interface Props {
  cible: Cible;
  api: Api;
  fermer: () => void;
  /** Appelé après une action qui a recalculé la cible. */
  actualiser: () => Promise<void>;
}

export function VoletCible({ cible, api, fermer, actualiser }: Props) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [enCours, setEnCours] = useState<'enrichir' | 'recalculer' | null>(null);
  const [message, setMessage] = useState<{ texte: string; ton: 'info' | 'alerte' } | null>(null);

  useEffect(() => {
    if (!dialogue.current?.open) dialogue.current?.showModal();
  }, []);

  useEffect(() => setMessage(null), [cible.siren]);

  const aCompleter = cible.criteres.some(
    (c) => (c.cle === 'effectif' || c.cle === 'resultat_net') && c.valeur === null,
  );
  const parts = partsDesPoids(cible.criteres);

  async function agir(action: 'enrichir' | 'recalculer') {
    setEnCours(action);
    setMessage(null);
    try {
      if (action === 'enrichir') {
        const { registre } = await api.enrichir(cible.siren);
        setMessage({
          texte: MESSAGES_REGISTRE[registre],
          ton: registre === 'panne' ? 'alerte' : 'info',
        });
      } else {
        await api.recalculer(cible.siren);
        setMessage({ texte: 'Score recalculé avec la pondération en vigueur.', ton: 'info' });
      }
      await actualiser();
    } catch (e) {
      setMessage({ texte: e instanceof Error ? e.message : String(e), ton: 'alerte' });
    } finally {
      setEnCours(null);
    }
  }

  return (
    <dialog
      ref={dialogue}
      className="volet"
      aria-labelledby="volet-titre"
      onClose={fermer}
      onClick={(e) => e.target === dialogue.current && dialogue.current.close()}
    >
      <div className="volet-contenu">
        <header className="volet-entete">
          <div>
            <h2 id="volet-titre">{cible.nom}</h2>
            <p className="siren">
              SIREN {cible.siren} – entité {cible.entite}
            </p>
          </div>
          <button type="button" className="bouton-fermer" onClick={() => dialogue.current?.close()}>
            Fermer
          </button>
        </header>

        <Score cible={cible} grand />
        {cible.perime && (
          <p className="bandeau bandeau-alerte">
            Score calculé avec une ancienne pondération. Recalculez pour appliquer la grille
            actuelle.
          </p>
        )}
        {cible.incomplet && (
          <p className="bandeau bandeau-alerte">
            Score incomplet : le registre était en panne lors de la dernière consultation.
          </p>
        )}

        <ol className="criteres">
          {cible.criteres.map((critere, i) => (
            <li key={critere.cle} className={`critere statut-${critere.statut}`}>
              <div className="critere-tete">
                <h3>{critere.libelle}</h3>
                <span className={`badge statut-${critere.statut}`}>
                  {LIBELLES_STATUT[critere.statut]}
                </span>
              </div>
              <p className="critere-valeur">
                {formaterValeur(critere.cle, critere.valeur) ||
                  (critere.statut === 'indisponible' ? 'Non obtenue' : 'Non renseignée')}
              </p>
              <dl className="critere-details">
                <div>
                  <dt>Attendu</dt>
                  <dd>{critere.regle ? decrireRegle(critere.cle, critere.regle) : '–'}</dd>
                </div>
                <div>
                  <dt>Poids</dt>
                  <dd>
                    {critere.poids} ({Math.round(parts[i] ?? 0)} % de la grille)
                  </dd>
                </div>
                <div>
                  <dt>Origine</dt>
                  <dd>{decrireOrigine(critere)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ol>

        <div className="volet-actions">
          {aCompleter && (
            <button
              type="button"
              className="bouton bouton-principal"
              disabled={enCours !== null}
              onClick={() => agir('enrichir')}
            >
              {enCours === 'enrichir'
                ? 'Consultation du registre…'
                : 'Compléter depuis le registre'}
            </button>
          )}
          <button
            type="button"
            className="bouton"
            disabled={enCours !== null}
            onClick={() => agir('recalculer')}
          >
            {enCours === 'recalculer' ? 'Recalcul…' : 'Recalculer'}
          </button>
        </div>
        <p
          role="status"
          className={message ? `bandeau bandeau-${message.ton}` : 'visuellement-cache'}
        >
          {message?.texte}
        </p>
        {cible.calculeLe && (
          <p className="pied">
            Calcul n° {cible.calculId} du{' '}
            {new Date(cible.calculeLe).toLocaleString('fr-FR', {
              dateStyle: 'long',
              timeStyle: 'short',
            })}
          </p>
        )}
      </div>
    </dialog>
  );
}
