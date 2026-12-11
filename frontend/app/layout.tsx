import type { Metadata } from 'next';
import { Public_Sans } from 'next/font/google';
import './globals.css';

const police = Public_Sans({ subsets: ['latin'], variable: '--police' });

export const metadata: Metadata = {
  title: "Cibles d'acquisition",
  description: 'Classement des entreprises candidates selon la grille de notation',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={police.variable}>
      <body>{children}</body>
    </html>
  );
}
