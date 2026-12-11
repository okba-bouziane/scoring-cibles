'use client';

import type { ReactNode } from 'react';
import { LANGUES, TEXTES, type Langue, type Textes } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useLangue } from './Langue';

/**
 * Affiche un texte dans la langue choisie, en réservant la place de la version la plus longue.
 * Toutes les traductions occupent la même case de grille ; seule la langue active est visible.
 * Changer de langue ne déplace donc rien à l'écran.
 */
export function Texte({
  de,
  className,
}: {
  de: (t: Textes, langue: Langue) => ReactNode;
  className?: string;
}) {
  const { langue } = useLangue();
  return (
    <span className={cn('inline-grid', className)}>
      {LANGUES.map((l) => (
        <span
          key={l}
          lang={l}
          className={cn('[grid-area:1/1]', l !== langue && 'invisible')}
          aria-hidden={l !== langue || undefined}
        >
          {de(TEXTES[l], l)}
        </span>
      ))}
    </span>
  );
}
