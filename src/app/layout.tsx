import type { Metadata } from 'next';
import { CartProvider } from '@/context/CartContext';
import { LayoutWrapper } from '@/components/storefront/LayoutWrapper';
import { TrackingScripts } from '@/components/storefront/TrackingScripts';
import '@/styles/globals.css';
import '@/styles/homepage.css';
import '@/styles/collections-theme.css';
import '@/styles/single-product.css';
import '@/styles/shop-page.css';
import '@/styles/storefront.css';
import '@/styles/admin.css';

import { origin } from '@/lib/seo';

export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: 'Daroodi',
  icons: { icon: '/favicon.ico', apple: '/icon.png' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..800&family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <CartProvider>
          <TrackingScripts />
          <LayoutWrapper>{children}</LayoutWrapper>
        </CartProvider>
      </body>
    </html>
  );
}
