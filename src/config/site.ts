import { PUBLIC_CONTACT_EMAIL, PUBLIC_WHATSAPP_NUMBER } from 'astro:env/client';

export const SITE = {
  nombre: 'VELATRIX',
  descripcion:
    'Automatización, inteligencia artificial, desarrollo de software y productos SaaS propios para empresas y profesionales.',
  claim: 'Transformamos procesos en soluciones inteligentes.',
  ogImagen: '/og/default.png',
  contacto: {
    email: PUBLIC_CONTACT_EMAIL || null,
    whatsapp: PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '') || null,
  },
  // Completar cuando existan perfiles oficiales.
  redes: [] as { nombre: string; url: string; icono: string }[],
} as const;

export const enlaceWhatsapp = (mensaje = 'Hola VELATRIX, quiero hacer una consulta.') =>
  SITE.contacto.whatsapp
    ? `https://wa.me/${SITE.contacto.whatsapp}?text=${encodeURIComponent(mensaje)}`
    : null;
