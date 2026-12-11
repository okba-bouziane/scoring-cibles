'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { LANGUES, TEXTES, type Langue, type Textes } from '@/lib/i18n';

const CLE = 'langue';

const Contexte = createContext<{ langue: Langue; t: Textes; changer: (langue: Langue) => void }>({
  langue: 'fr',
  t: TEXTES.fr,
  changer: () => undefined,
});

export function FournisseurLangue({ children }: { children: ReactNode }) {
  const [langue, setLangue] = useState<Langue>('fr');

  useEffect(() => {
    const memorisee = localStorage.getItem(CLE);
    if (LANGUES.includes(memorisee as Langue)) setLangue(memorisee as Langue);
  }, []);

  useEffect(() => {
    document.documentElement.lang = langue;
  }, [langue]);

  function changer(nouvelle: Langue) {
    localStorage.setItem(CLE, nouvelle);
    setLangue(nouvelle);
  }

  return (
    <Contexte value={{ langue, t: TEXTES[langue], changer }}>
      <title>{TEXTES[langue].titre}</title>
      {children}
    </Contexte>
  );
}

export const useLangue = () => useContext(Contexte);
