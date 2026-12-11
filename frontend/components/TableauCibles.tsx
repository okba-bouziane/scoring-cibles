import type { Cible } from '@/lib/api';
import { ProfilCriteres } from './ProfilCriteres';
import { Score } from './Score';

interface Props {
  cibles: Cible[];
  selection: string | null;
  ouvrir: (siren: string) => void;
}

export function TableauCibles({ cibles, selection, ouvrir }: Props) {
  return (
    <table className="tableau">
      <caption className="visuellement-cache">
        Cibles triées par score décroissant. Choisissez une cible pour voir le détail de chaque
        critère.
      </caption>
      <thead>
        <tr>
          <th scope="col" className="col-rang">
            Rang
          </th>
          <th scope="col">Entreprise</th>
          <th scope="col" className="col-score">
            Score
          </th>
          <th scope="col" className="col-profil">
            Profil des critères
          </th>
        </tr>
      </thead>
      <tbody>
        {cibles.map((cible, i) => (
          <tr
            key={cible.siren}
            className={cible.siren === selection ? 'ligne ligne-choisie' : 'ligne'}
            onClick={() => ouvrir(cible.siren)}
          >
            <td className="col-rang">{cible.score === null ? '' : i + 1}</td>
            <td>
              <button type="button" className="nom-cible" onClick={() => ouvrir(cible.siren)}>
                {cible.nom}
              </button>
              <span className="siren">SIREN {cible.siren.replace(/(\d{3})(?=\d)/g, '$1 ')}</span>
            </td>
            <td className="col-score">
              <Score cible={cible} />
              {cible.incomplet && <span className="alerte-courte">Registre indisponible</span>}
            </td>
            <td className="col-profil">
              <ProfilCriteres criteres={cible.criteres} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
