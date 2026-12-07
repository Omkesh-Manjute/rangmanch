import type { Metadata } from 'next';
import { JetBrains_Mono, Playfair_Display, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { RentalProvider } from '@/components/rental-provider';
import { ToastViewport } from '@/components/ui-controls';

const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-playfair',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Rangmanch Costume House — Indian Stage, Dance and Drama Rental',
  description:
    'Indian stage, classical dance, drama, and school-function costume rental storefront paired with a complete CRM admin panel for stock, advance/balance payments, returns, and WhatsApp follow-ups.',
  openGraph: {
    title: 'Rangmanch Costume House — Indian Stage, Dance and Drama Rental',
    description:
      'Indian stage, classical dance, drama, and school-function costume rental storefront paired with a complete CRM admin panel.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rangmanch Costume House — Indian Stage, Dance and Drama Rental',
    description:
      'Indian stage, classical dance, drama, and school-function costume rental storefront paired with a complete CRM admin panel.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-[#FAF8F5] text-[#1C1917] antialiased">
        <RentalProvider>
          {children}
          <ToastViewport />
        </RentalProvider>
      </body>
    </html>
  );
}
