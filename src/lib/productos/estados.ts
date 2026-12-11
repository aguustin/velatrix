/**
 * Reglas de negocio por estado de producto.
 * Fuente única de verdad: el schema, las consultas, los componentes y el endpoint
 * de leads se basan en estas constantes.
 */

export const ESTADOS = ['disponible', 'beta', 'en-desarrollo', 'oculto'] as const;
export type Estado = (typeof ESTADOS)[number];

export const TIPOS_ACCION = [
  'demo',
  'contratar',
  'consulta-comercial',
  'acceso-anticipado',
  'lista-espera',
] as const;
export type TipoAccion = (typeof TIPOS_ACCION)[number];

export const TIPOS_LEAD = ['general', 'servicio', 'demo', 'lista-espera', 'comercial'] as const;
export type TipoLead = (typeof TIPOS_LEAD)[number];

interface ReglaEstado {
  /** Se muestra en catálogo, tiene página y figura en el sitemap. */
  publico: boolean;
  /** Puede definir y mostrar planes con precios. */
  permitePrecios: boolean;
  /** Etiqueta obligatoria junto a cada precio (no desactivable). */
  etiquetaPrecio: string | null;
  /** Acciones que pueden configurarse en este estado. */
  acciones: readonly TipoAccion[];
  /** Tipos de lead que se aceptan para un producto en este estado. */
  leads: readonly TipoLead[];
}

export const REGLAS_ESTADO: Record<Estado, ReglaEstado> = {
  disponible: {
    publico: true,
    permitePrecios: true,
    etiquetaPrecio: null,
    acciones: ['demo', 'contratar', 'consulta-comercial'],
    leads: ['demo', 'comercial'],
  },
  beta: {
    publico: true,
    permitePrecios: true,
    etiquetaPrecio: 'Precio beta',
    acciones: ['acceso-anticipado', 'demo', 'contratar', 'consulta-comercial'],
    leads: ['demo', 'lista-espera', 'comercial'],
  },
  'en-desarrollo': {
    publico: true,
    permitePrecios: false,
    etiquetaPrecio: null,
    acciones: ['lista-espera'],
    leads: ['lista-espera'],
  },
  oculto: {
    publico: false,
    permitePrecios: true,
    etiquetaPrecio: null,
    acciones: [],
    leads: [],
  },
};

/** Tipo de lead que genera cada acción cuando su destino es el formulario. */
export const LEAD_POR_ACCION: Record<TipoAccion, TipoLead> = {
  demo: 'demo',
  contratar: 'comercial',
  'consulta-comercial': 'comercial',
  'acceso-anticipado': 'lista-espera',
  'lista-espera': 'lista-espera',
};

export const ETIQUETA_ACCION: Record<TipoAccion, string> = {
  demo: 'Solicitar demostración',
  contratar: 'Contratar',
  'consulta-comercial': 'Consultar condiciones',
  'acceso-anticipado': 'Solicitar acceso anticipado',
  'lista-espera': 'Unirme a la lista de espera',
};

export const ETIQUETA_ESTADO: Record<Exclude<Estado, 'oculto'>, string> = {
  disponible: 'Disponible',
  beta: 'Beta',
  'en-desarrollo': 'Próximamente',
};

export const esPublico = (estado: Estado) => REGLAS_ESTADO[estado].publico;
