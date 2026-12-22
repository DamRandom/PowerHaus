'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/context/CartContext';
import { formatCurrency } from '@/lib/format';
import { STORE_CONFIG } from '@/config/store';
import Spinner from '@/components/ui/Spinner';
import styles from './Checkout.module.css';

interface CheckoutFormValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  district: string;
  city: string;
  reference: string;
}

type FormErrors = Partial<Record<keyof CheckoutFormValues, string>>;

interface CreatedOrderSummary {
  orderNumber: string;
  total: number;
  status: string;
  email: string;
}

const INITIAL_VALUES: CheckoutFormValues = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  address: '',
  district: '',
  city: '',
  reference: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(values: CheckoutFormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.firstName.trim()) errors.firstName = 'Ingresa tu nombre.';
  if (!values.lastName.trim()) errors.lastName = 'Ingresa tus apellidos.';
  if (!values.email.trim()) {
    errors.email = 'Ingresa tu correo electrónico.';
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Ingresa un correo electrónico válido.';
  }
  if (!values.phone.trim()) errors.phone = 'Ingresa un teléfono de contacto.';
  if (!values.address.trim()) errors.address = 'Ingresa la dirección de entrega.';
  if (!values.district.trim()) errors.district = 'Ingresa tu distrito.';
  if (!values.city.trim()) errors.city = 'Ingresa tu ciudad o departamento.';

  return errors;
}

/**
 * Página de checkout conectada a la API real de Fase 2 (POST /api/customers + POST /api/orders).
 * El servidor calcula todos los importes y reserva inventario. No recopila datos de tarjetas.
 */
export default function CheckoutPage() {
  const { items, cartTotal, clearCart } = useCart();
  const [values, setValues] = useState<CheckoutFormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<CreatedOrderSummary | null>(null);

  const freeThreshold = STORE_CONFIG.shipping.freeShippingThresholdPEN;
  const standardFee = STORE_CONFIG.shipping.standardShippingFeePEN;
  const shippingCost = cartTotal >= freeThreshold ? 0 : standardFee;
  const finalTotal = cartTotal + shippingCost;

  const handleChange = (field: keyof CheckoutFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setApiError(null);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApiError(null);

    const validationErrors = validateForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorField = Object.keys(validationErrors)[0];
      document.getElementById(`checkout-${firstErrorField}`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const custRes = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.trim(),
          phone: values.phone.trim(),
        }),
      });
      const custJson = await custRes.json();

      if (!custRes.ok || !custJson.ok) {
        setApiError(
          custJson?.error?.message ||
            'No se pudo registrar los datos del cliente.'
        );
        setSubmitting(false);
        return;
      }

      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: custJson.data.id,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
          })),
          shippingAddress: {
            recipientName: `${values.firstName.trim()} ${values.lastName.trim()}`,
            phone: values.phone.trim(),
            addressLine: values.address.trim(),
            district: values.district.trim(),
            city: values.city.trim(),
            reference: values.reference.trim() || undefined,
          },
        }),
      });
      const orderJson = await orderRes.json();

      if (!orderRes.ok || !orderJson.ok) {
        setApiError(
          orderJson?.error?.message || 'No se pudo crear el pedido.'
        );
        setSubmitting(false);
        return;
      }

      setCreatedOrder({
        orderNumber: orderJson.data.orderNumber,
        total: orderJson.data.total,
        status: orderJson.data.status,
        email: values.email.trim(),
      });
      clearCart();
    } catch {
      setApiError('Error de conexión con el servidor. Inténtalo nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className={styles.centeredState}>
        <span className={styles.successMark} aria-hidden="true">
          ✓
        </span>
        <h1 className={styles.stateTitle}>
          Pedido {createdOrder.orderNumber} Registrado.
        </h1>
        <p className={styles.stateDescription}>
          Tu pedido por <strong>{formatCurrency(createdOrder.total)}</strong> fue
          registrado para <strong>{createdOrder.email}</strong> con estado{' '}
          <strong>{createdOrder.status}</strong> (pendiente de integración de pasarela
          de pagos en Fase 4).
        </p>
        <Link href="/products" className="btn btn-outline">
          Volver al Catálogo
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.centeredState}>
        <h1 className={styles.stateTitle}>Tu bolsa está vacía.</h1>
        <p className={styles.stateDescription}>
          Explora nuestro catálogo de electrodomésticos para añadir productos a tu bolsa
          antes de continuar.
        </p>
        <Link href="/products" className="btn btn-primary">
          Explorar Catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className="container">
        <h1 className={styles.pageTitle}>Checkout.</h1>

        <div className={styles.layout}>
          <form onSubmit={handleSubmit} noValidate className={styles.form}>
            <section aria-labelledby="checkout-shipping-heading">
              <h2 id="checkout-shipping-heading" className={styles.sectionTitle}>
                Información de Contacto y Entrega
              </h2>

              <div className={styles.twoCol}>
                <FormField
                  id="checkout-firstName"
                  label="Nombre"
                  required
                  value={values.firstName}
                  error={errors.firstName}
                  placeholder="Ej. Valeria"
                  autoComplete="given-name"
                  onChange={(v) => handleChange('firstName', v)}
                />
                <FormField
                  id="checkout-lastName"
                  label="Apellidos"
                  required
                  value={values.lastName}
                  error={errors.lastName}
                  placeholder="Ej. Mendoza"
                  autoComplete="family-name"
                  onChange={(v) => handleChange('lastName', v)}
                />
              </div>

              <div className={styles.twoCol}>
                <FormField
                  id="checkout-email"
                  label="Correo electrónico"
                  type="email"
                  required
                  value={values.email}
                  error={errors.email}
                  placeholder="nombre@correo.com"
                  autoComplete="email"
                  onChange={(v) => handleChange('email', v)}
                />
                <FormField
                  id="checkout-phone"
                  label="Teléfono / WhatsApp"
                  type="tel"
                  required
                  value={values.phone}
                  error={errors.phone}
                  placeholder="Ej. 999 000 000"
                  autoComplete="tel"
                  onChange={(v) => handleChange('phone', v)}
                />
              </div>

              <FormField
                id="checkout-address"
                label="Dirección de entrega"
                required
                value={values.address}
                error={errors.address}
                placeholder="Av. / Calle, número, departamento o interior"
                autoComplete="street-address"
                onChange={(v) => handleChange('address', v)}
              />

              <div className={styles.twoCol}>
                <FormField
                  id="checkout-district"
                  label="Distrito"
                  required
                  value={values.district}
                  error={errors.district}
                  placeholder="Ej. Miraflores"
                  onChange={(v) => handleChange('district', v)}
                />
                <FormField
                  id="checkout-city"
                  label="Ciudad / Departamento"
                  required
                  value={values.city}
                  error={errors.city}
                  placeholder="Ej. Lima"
                  autoComplete="address-level1"
                  onChange={(v) => handleChange('city', v)}
                />
              </div>

              <FormField
                id="checkout-reference"
                label="Referencia (opcional)"
                value={values.reference}
                placeholder="Piso, ascensor o referencia de llegada"
                onChange={(v) => handleChange('reference', v)}
              />
            </section>

            <section
              aria-labelledby="checkout-payment-heading"
              className={styles.paymentNoticeSection}
            >
              <h2 id="checkout-payment-heading" className={styles.sectionTitle}>
                Método de Pago
              </h2>
              <div className={styles.paymentNotice} role="note">
                <p className={styles.paymentNoticeTitle}>
                  Registro de pedido en estado pendiente de pago
                </p>
                <p className={styles.paymentNoticeBody}>
                  Esta etapa registra el pedido y reserva el inventario en el servidor sin
                  solicitar ni almacenar datos de tarjetas. La pasarela de pagos (Culqi)
                  y la facturación electrónica (SUNAT) se integrarán en fases posteriores.
                </p>
              </div>
            </section>

            {apiError && (
              <p role="alert" className={styles.errorText} style={{ marginTop: '1.25rem' }}>
                {apiError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`btn btn-primary ${styles.submitBtn}`}
            >
              {submitting ? (
                <>
                  <Spinner size={16} color="currentColor" /> Registrando pedido...
                </>
              ) : (
                `Registrar Pedido — ${formatCurrency(finalTotal)}`
              )}
            </button>

            <p className={styles.disclaimer}>
              Los importes finales son calculados y validados por el servidor. No se realiza cobro en línea.
            </p>
          </form>

          <aside aria-label="Resumen del pedido" className={styles.summary}>
            <h2 className={styles.sectionTitle}>Resumen del Pedido</h2>

            <ul className={styles.itemList}>
              {items.map((item) => {
                const thumbSrc =
                  item.product.images[0] ?? '/products/appliances/refrigerator.svg';
                return (
                  <li key={item.product.id} className={styles.itemRow}>
                    <div className={styles.thumb}>
                      <Image
                        src={thumbSrc}
                        alt={item.product.name}
                        fill
                        style={{ objectFit: 'cover' }}
                        sizes="70px"
                      />
                    </div>
                    <div className={styles.itemMeta}>
                      <p className={styles.itemName}>{item.product.name}</p>
                      <p className={styles.itemQty}>Cantidad: {item.quantity}</p>
                    </div>
                    <span className={styles.itemTotal}>
                      {formatCurrency(item.product.price * item.quantity)}
                    </span>
                  </li>
                );
              })}
            </ul>

            <div className={styles.totalsBlock}>
              <Row label="Subtotal" value={formatCurrency(cartTotal)} />
              <Row
                label="Envío referencial"
                value={shippingCost === 0 ? 'Sin costo' : formatCurrency(shippingCost)}
              />
              <Row label="Impuestos" value="Cálculo fiscal pendiente (Fase 5)" />
            </div>

            <div className={styles.grandTotalRow}>
              <span className={styles.grandTotalLabel}>Total</span>
              <span className={styles.grandTotalValue}>
                {formatCurrency(finalTotal)}
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  type?: string;
  required?: boolean;
  value: string;
  error?: string;
  placeholder?: string;
  autoComplete?: string;
  onChange: (value: string) => void;
}

function FormField({
  id,
  label,
  type = 'text',
  required = false,
  value,
  error,
  placeholder,
  autoComplete,
  onChange,
}: FormFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        required={required}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`input ${styles.inputCompact} ${error ? styles.inputError : ''}`}
      />
      {error && (
        <p id={errorId} role="alert" className={styles.errorText}>
          {error}
        </p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <span className={styles.rowValue}>{value}</span>
    </div>
  );
}
