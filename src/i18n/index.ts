import { RUTAS, type ClaveRuta } from './rutas';
import { es } from './es';

export const LOCALES = ['es'] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_POR_DEFECTO: Locale = 'es';

/** Locale de Intl para formatos (números, monedas, fechas). */
export const LOCALE_INTL: Record<Locale, string> = { es: 'es-AR' };

const DICCIONARIOS = { es } as const;

export const t = (locale: Locale = LOCALE_POR_DEFECTO) => DICCIONARIOS[locale];

/** Construye la URL de una ruta: `ruta('producto', { slug: 'x' })`. */
export function ruta(
  clave: ClaveRuta,
  params: Record<string, string> = {},
  opciones: { locale?: Locale; query?: Record<string, string | undefined> } = {},
): string {
  const locale = opciones.locale ?? LOCALE_POR_DEFECTO;
  let path: string = RUTAS[clave][locale];
  for (const [k, v] of Object.entries(params)) path = path.replace(`[${k}]`, encodeURIComponent(v));
  if (locale !== LOCALE_POR_DEFECTO) path = `/${locale}${path === '/' ? '' : path}`;
  const query = Object.entries(opciones.query ?? {}).filter((e): e is [string, string] => !!e[1]);
  return query.length ? `${path}?${new URLSearchParams(query).toString()}` : path;
}
