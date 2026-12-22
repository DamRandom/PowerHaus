'use client';

import React, { useState } from 'react';

interface ContactErrors {
  name?: string;
  email?: string;
  message?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: ContactErrors = {};

    if (!name.trim()) nextErrors.name = 'Ingresa tu nombre.';
    if (!email.trim()) {
      nextErrors.email = 'Ingresa tu correo electrónico.';
    } else if (!EMAIL_REGEX.test(email.trim())) {
      nextErrors.email = 'Ingresa un correo electrónico válido.';
    }
    if (!message.trim()) nextErrors.message = 'Escribe tu consulta o mensaje.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstField = Object.keys(nextErrors)[0];
      document.getElementById(`contact-${firstField}`)?.focus();
      return;
    }

    setErrors({});
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div
        role="status"
        style={{
          padding: '2rem',
          backgroundColor: 'var(--color-bg-subtle)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1rem',
        }}
      >
        <h2 style={{ fontSize: '1.35rem', color: 'var(--color-text)' }}>
          Mensaje validado (Modo demostración)
        </h2>
        <p style={{ color: 'var(--color-text-muted)', lineHeight: 1.65 }}>
          Gracias, {name}. El envío real por correo electrónico se habilitará al
          conectar los servicios de backend en una fase posterior.
        </p>
        <button
          type="button"
          className="btn btn-outline"
          style={{ alignSelf: 'flex-start' }}
          onClick={() => {
            setName('');
            setEmail('');
            setMessage('');
            setSubmitted(false);
          }}
        >
          Enviar otra consulta
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Formulario de contacto"
      style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}
    >
      <div>
        <label
          htmlFor="contact-name"
          style={{
            display: 'block',
            marginBottom: '0.4rem',
            fontSize: '0.8125rem',
            fontFamily: 'var(--font-mono)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--color-text)',
          }}
        >
          Nombre <span aria-hidden="true">*</span>
        </label>
        <input
          type="text"
          id="contact-name"
          name="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="Ej. Valeria Mendoza"
          className="input"
          autoComplete="name"
          required
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'contact-name-error' : undefined}
          style={{ padding: '0.9rem 0', fontSize: '1rem' }}
        />
        {errors.name && (
          <p
            id="contact-name-error"
            role="alert"
            style={{ color: 'var(--color-error)', fontSize: '0.8125rem', marginTop: '0.35rem' }}
          >
            {errors.name}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="contact-email"
          style={{
            display: 'block',
            marginBottom: '0.4rem',
            fontSize: '0.8125rem',
            fontFamily: 'var(--font-mono)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--color-text)',
          }}
        >
          Correo electrónico <span aria-hidden="true">*</span>
        </label>
        <input
          type="email"
          id="contact-email"
          name="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          placeholder="nombre@correo.com"
          className="input"
          autoComplete="email"
          required
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? 'contact-email-error' : undefined}
          style={{ padding: '0.9rem 0', fontSize: '1rem' }}
        />
        {errors.email && (
          <p
            id="contact-email-error"
            role="alert"
            style={{ color: 'var(--color-error)', fontSize: '0.8125rem', marginTop: '0.35rem' }}
          >
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="contact-message"
          style={{
            display: 'block',
            marginBottom: '0.4rem',
            fontSize: '0.8125rem',
            fontFamily: 'var(--font-mono)',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--color-text)',
          }}
        >
          Mensaje <span aria-hidden="true">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
          }}
          placeholder="Cuéntanos en qué electrodoméstico o consulta podemos ayudarte"
          rows={5}
          className="input"
          required
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'contact-message-error' : undefined}
          style={{ resize: 'vertical', padding: '0.9rem 0', fontSize: '1rem' }}
        />
        {errors.message && (
          <p
            id="contact-message-error"
            role="alert"
            style={{ color: 'var(--color-error)', fontSize: '0.8125rem', marginTop: '0.35rem' }}
          >
            {errors.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="btn btn-primary"
        style={{ alignSelf: 'flex-start', marginTop: '0.5rem' }}
      >
        Enviar Mensaje
      </button>
    </form>
  );
}
