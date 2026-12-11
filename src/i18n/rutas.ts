/**
 * Mapa de rutas por clave e idioma. Ningún componente escribe URLs a mano:
 * todas se construyen con `ruta()` para que agregar un idioma no rompa enlaces.
 */
export const RUTAS = {
  inicio: { es: '/' },
  servicios: { es: '/servicios' },
  servicio: { es: '/servicios/[slug]' },
  productos: { es: '/productos' },
  producto: { es: '/productos/[slug]' },
  comoTrabajamos: { es: '/como-trabajamos' },
  nosotros: { es: '/nosotros' },
  contacto: { es: '/contacto' },
  gracias: { es: '/contacto/gracias' },
  caso: { es: '/casos/[slug]' },
  privacidad: { es: '/privacidad' },
  terminos: { es: '/terminos' },
} as const;

export type ClaveRuta = keyof typeof RUTAS;
