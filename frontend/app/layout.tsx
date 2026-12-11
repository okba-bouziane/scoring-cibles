import type { Metadata } from 'next';
import { Public_Sans } from 'next/font/google';
import { FournisseurLangue } from '@/components/Langue';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import './globals.css';

const police = Public_Sans({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  description: 'Classement des entreprises candidates selon la grille de notation',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${police.variable} bg-background`}>
      <body className="min-h-dvh bg-muted/40 font-sans antialiased">
        <FournisseurLangue>
          <TooltipProvider delayDuration={150}>{children}</TooltipProvider>
          <Toaster position="top-center" richColors />
        </FournisseurLangue>
      </body>
    </html>
  );
}
