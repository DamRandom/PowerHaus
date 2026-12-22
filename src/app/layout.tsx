import type { Metadata, Viewport } from 'next';
import { Outfit, Geist_Mono } from 'next/font/google';
import '@/styles/globals.css';
import { STORE_CONFIG } from '@/config/store';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';

// ─── Fonts ────────────────────────────────────────────────────
const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
});

// ─── Site Metadata (Perú / es-PE) ─────────────────────────────
export const metadata: Metadata = {
  metadataBase: new URL(STORE_CONFIG.siteUrl),
  title: {
    default: 'PowerHaus | Electrodomésticos Premium',
    template: '%s | PowerHaus',
  },
  description:
    'Electrodomésticos premium de diseño contemporáneo y alta eficiencia para el hogar en Perú.',
  openGraph: {
    type: 'website',
    locale: 'es_PE',
    siteName: STORE_CONFIG.brandName,
    title: 'PowerHaus | Electrodomésticos Premium',
    description:
      'Electrodomésticos premium de diseño contemporáneo y alta eficiencia para el hogar en Perú.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PowerHaus | Electrodomésticos Premium',
    description:
      'Electrodomésticos premium de diseño contemporáneo y alta eficiencia para el hogar en Perú.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

// ─── Root Layout ──────────────────────────────────────────────
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-PE" suppressHydrationWarning>
      <body className={`${outfit.variable} ${geistMono.variable}`}>
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>
        <CartProvider>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="main-content">
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
