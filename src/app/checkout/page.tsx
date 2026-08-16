'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import Spinner from '@/components/ui/Spinner';

/**
 * Página de checkout completa.
 * Simula el flujo de pago. Para uso en producción, reemplaza `handleSubmit`
 * con una llamada real a tu pasarela de pago (Stripe, PayPal, etc.).
 */
export default function CheckoutPage() {
  const { items, cartTotal, clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const shippingCost = cartTotal >= 150 ? 0 : 15;
  const finalTotal = cartTotal + shippingCost;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    // TODO: Replace with real payment API call
    await new Promise((r) => setTimeout(r, 1800));
    clearCart();
    setSubmitting(false);
    setSuccess(true);
  };

  // ── Success state ──────────────────────────────────────────
  if (success) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          padding: '10rem 2rem',
          gap: '2rem',
        }}
      >
        <span style={{ fontSize: '3rem' }}>✓</span>
        <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)' }}>Compra Confirmada.</h1>
        <p style={{ color: 'var(--color-text-muted)', maxWidth: '420px', lineHeight: 1.7 }}>
          Gracias por su pedido. Recibirá un correo con los detalles y número de seguimiento.
        </p>
        <Link href="/products" className="btn btn-outline" style={{ marginTop: '1rem' }}>
          Volver al Catálogo
        </Link>
      </div>
    );
  }

  // ── Empty cart ─────────────────────────────────────────────
  if (items.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          padding: '10rem 2rem',
          gap: '1.5rem',
        }}
      >
        <h1 style={{ fontSize: '2.5rem' }}>Su bolsa está vacía.</h1>
        <Link href="/products" className="btn btn-primary">
          Explorar Colección
        </Link>
      </div>
    );
  }

  // ── Checkout form ──────────────────────────────────────────
  return (
    <div style={{ padding: '5rem 0' }}>
      <div className="container">
        <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', marginBottom: '4rem' }}>Checkout.</h1>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '6rem' }}>
          {/* ── Form ─────────────────────────────────────── */}
          <form onSubmit={handleSubmit} noValidate>
            {/* Shipping */}
            <SectionTitle>Información de Envío</SectionTitle>
            <div style={{ display: 'flex', gap: '2rem' }}>
              <input aria-label="Nombre" required type="text" placeholder="Nombre" className="input" style={{ flex: 1 }} />
              <input aria-label="Apellidos" required type="text" placeholder="Apellidos" className="input" style={{ flex: 1 }} />
            </div>
            <input aria-label="Correo electrónico" required type="email" placeholder="Correo electrónico" className="input" />
            <input aria-label="Dirección de entrega" required type="text" placeholder="Dirección de entrega" className="input" />
            <div style={{ display: 'flex', gap: '2rem' }}>
              <input aria-label="Ciudad" required type="text" placeholder="Ciudad" className="input" style={{ flex: 1 }} />
              <input aria-label="Código Postal" required type="text" placeholder="Código Postal" className="input" style={{ flex: '0 0 120px' }} />
            </div>

            {/* Payment */}
            <SectionTitle style={{ marginTop: '3rem' }}>Pago Seguro</SectionTitle>
            <input aria-label="Número de tarjeta" required type="text" placeholder="Número de tarjeta" className="input" maxLength={19} />
            <div style={{ display: 'flex', gap: '2rem' }}>
              <input aria-label="Mes y año de expiración" required type="text" placeholder="MM / AA" className="input" style={{ flex: 1 }} maxLength={7} />
              <input aria-label="Código de seguridad CVC" required type="text" placeholder="CVC" className="input" style={{ flex: '0 0 100px' }} maxLength={4} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '3rem', gap: '0.75rem' }}
            >
              {submitting ? (
                <><Spinner size={16} color="currentColor" /> Procesando...</>
              ) : (
                `Confirmar Pago — $${finalTotal.toFixed(2)}`
              )}
            </button>

            <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
              Pago simulado — No se realizará ningún cargo real.
            </p>
          </form>

          {/* ── Order Summary ─────────────────────────────── */}
          <div>
            <SectionTitle>Resumen del Pedido</SectionTitle>

            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
              {items.map((item) => (
                <li key={item.product.id} style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                  <div style={{ width: '70px', height: '88px', position: 'relative', flexShrink: 0, backgroundColor: 'var(--color-bg-subtle)' }}>
                    <Image src={item.product.media.mainImage} alt={item.product.core.name} fill style={{ objectFit: 'cover' }} sizes="70px" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '0.9375rem', lineHeight: 1.4 }}>{item.product.core.name}</p>
                    <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                      Cant: {item.quantity}
                    </p>
                  </div>
                  <span style={{ fontSize: '0.9375rem', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                    ${(item.product.pricing.price * item.quantity).toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>

            <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
              <Row label="Subtotal" value={`$${cartTotal.toFixed(2)}`} />
              <Row label="Envío" value={shippingCost === 0 ? 'Gratis' : `$${shippingCost.toFixed(2)}`} />
              <Row label="Impuestos" value="Incluidos" />
            </div>
            <div
              style={{
                borderTop: '1px solid var(--color-border)',
                paddingTop: '1.5rem',
                marginTop: '1rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
              }}
            >
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Total</span>
              <span style={{ fontSize: '1.5rem', fontVariantNumeric: 'tabular-nums' }}>${finalTotal.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Local helpers ────────────────────────────────────────────
function SectionTitle({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <h2
      style={{
        fontSize: '0.75rem',
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
        fontFamily: 'var(--font-sans)',
        fontWeight: 500,
        paddingBottom: '1rem',
        borderBottom: '1px solid var(--color-border)',
        marginBottom: '1.5rem',
        ...style,
      }}
    >
      {children}
    </h2>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
      <span style={{ fontSize: '0.875rem', color: 'var(--color-text-muted)' }}>{label}</span>
      <span style={{ fontSize: '0.875rem' }}>{value}</span>
    </div>
  );
}
