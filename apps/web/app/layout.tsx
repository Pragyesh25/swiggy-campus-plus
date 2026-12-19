import type { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Swiggy Campus+ v2.0 Prototype | NIT Raipur',
  description: 'Explore nearby meals and review a single checkout across campus kitchens.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
