import { ruta } from '@/i18n';
import { ETIQUETA_ACCION, LEAD_POR_ACCION, REGLAS_ESTADO, type Estado, type TipoAccion } from './estados';

export interface AccionConfig {
  tipo: TipoAccion;
  etiqueta?: string;
  destino: { modo: 'formulario' } | { modo: 'url'; url: string };
}

export interface AccionResuelta {
  tipo: TipoAccion;
  etiqueta: string;
  href: string;
  externa: boolean;
}

/**
 * Devuelve las acciones que se pueden mostrar: las configuradas en el producto,
 * filtradas por las que permite su estado y en el orden en que se cargaron.
 * Nunca agrega acciones por defecto.
 */
export function resolverAcciones(
  producto: { slug: string; estado: Estado; acciones: AccionConfig[] },
  opciones: { plan?: string } = {},
): AccionResuelta[] {
  const permitidas = REGLAS_ESTADO[producto.estado].acciones;
  return producto.acciones
    .filter((a) => permitidas.includes(a.tipo))
    .map((a) => {
      const externa = a.destino.modo === 'url';
      const href =
        a.destino.modo === 'url'
          ? a.destino.url
          : ruta('contacto', {}, {
              query: { tipo: LEAD_POR_ACCION[a.tipo], producto: producto.slug, plan: opciones.plan },
            });
      return { tipo: a.tipo, etiqueta: a.etiqueta ?? ETIQUETA_ACCION[a.tipo], href, externa };
    });
}

/** Acciones válidas para los botones de un plan (solo las de contratación o consulta). */
export function accionesDePlan(producto: Parameters<typeof resolverAcciones>[0], plan: string) {
  return resolverAcciones(producto, { plan }).filter((a) =>
    ['contratar', 'consulta-comercial', 'acceso-anticipado', 'demo'].includes(a.tipo),
  );
}
