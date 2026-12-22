/**
 * ============================================================
 * CONFIGURACIÓN CENTRAL DE LA TIENDA (PERÚ)
 * ============================================================
 * Valores de presentación y marcadores de posición (placeholders)
 * hasta recibir la información comercial y fiscal definitiva.
 */

export const STORE_CONFIG = {
  brandName: 'PowerHaus',
  locale: 'es-PE',
  currency: 'PEN' as const,
  country: 'Perú',

  /**
   * URL base del sitio configurada por variable de entorno.
   * No definir un dominio de producción ficticio aquí.
   */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',

  /**
   * PLACEHOLDERS DE ENVÍO (REFERENCIALES — NO COMERCIALES)
   * Reemplazar en Fase 3 con tarifario real por Ubigeo / zona de despacho.
   */
  shipping: {
    isPlaceholder: true,
    freeShippingThresholdPEN: 1500,
    standardShippingFeePEN: 80,
  },

  /**
   * PLACEHOLDERS DE INFORMACIÓN COMERCIAL
   * Reemplazar con datos reales de la empresa antes del lanzamiento.
   */
  contact: {
    emailPlaceholder: '[correo-soporte@por-definir]',
    phonePlaceholder: '[Teléfono / WhatsApp Perú (+51) por definir]',
    hoursPlaceholder: '[Horario de atención — Hora de Perú (PET, UTC-5) por definir]',
    locationPlaceholder: '[Dirección de showroom / Lima, Perú por definir]',
  },
} as const;
