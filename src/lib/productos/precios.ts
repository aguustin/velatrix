export type Moneda = 'ARS' | 'USD';
export type Precio = 'consultar' | { mensual?: number; anual?: number };

/**
 * Formato explícito con código de moneda ("USD 29", "ARS 25.000") para evitar
 * la ambigüedad del símbolo "$". No hay conversión entre monedas.
 */
export function formatearMonto(monto: number, moneda: Moneda, localeIntl = 'es-AR'): string {
  const decimales = Number.isInteger(monto) ? 0 : 2;
  const numero = new Intl.NumberFormat(localeIntl, {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(monto);
  return `${moneda} ${numero}`;
}

/** Equivalente mensual de un precio anual (total por año / 12), redondeado. */
export const equivalenteMensual = (anual: number) => Math.round((anual / 12) * 100) / 100;

/** ¿Algún plan ofrece ambas modalidades? Define si se muestra el selector. */
export const tieneAmbosPeriodos = (planes: { precio: Precio }[]) =>
  planes.some((p) => p.precio !== 'consultar' && p.precio.mensual != null && p.precio.anual != null);

/** ¿Hay al menos un precio anual? Define el período inicial disponible. */
export const tieneAnual = (planes: { precio: Precio }[]) =>
  planes.some((p) => p.precio !== 'consultar' && p.precio.anual != null);
