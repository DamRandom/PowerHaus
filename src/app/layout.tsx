import type { Metadata, Viewport } from 'next';
import { Outfit, Geist_Mono } from 'next/font/google';
import '@/styles/globals.css';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import CartDrawer from '@/components/cart/CartDrawer';

// ─── Fonts ────────────────────────────────────────────────────
/** Outfit: Clean, geometric, extremely elegant in light weights */
const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500'],
  display: 'swap',
});

/** Geist Mono: Technical, contrasting, for micro-copy */
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'swap',
});

// ─── Site Metadata ────────────────────────────────────────────
export const metadata: Metadata = {
  title: {
    default: 'PowerHaus',
    template: '%s | PowerHaus',
  },
  description: 'Equipment without compromises. Architecture and utility.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

// ─── Root Layout ──────────────────────────────────────────────
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${outfit.variable} ${geistMono.variable}`}
      >
        <CartProvider>
          <Navbar />
          <main className="main-content">{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
