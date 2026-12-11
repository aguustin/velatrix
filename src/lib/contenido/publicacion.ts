import type { Locale } from '@/i18n';

/**
 * Los borradores se ven en desarrollo (con una franja de aviso) y nunca se
 * publican en un build de producción.
 */
export const MOSTRAR_BORRADORES = import.meta.env.DEV;

export const esVisible = (data: { borrador?: boolean }) => !data.borrador || MOSTRAR_BORRADORES;

const SLUG_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Las entradas se organizan como `<locale>/<slug>`. */
export function parsearId(id: string): { locale: Locale; slug: string } {
  const [locale, ...resto] = id.split('/');
  const slug = resto.join('/');
  if (!locale || !slug) {
    throw new Error(`Entrada "${id}": se espera la estructura <idioma>/<slug>.`);
  }
  if (!SLUG_VALIDO.test(slug)) {
    throw new Error(`Entrada "${id}": el slug "${slug}" debe usar minúsculas, números y guiones.`);
  }
  return { locale: locale as Locale, slug };
}

export const ordenarPor = <T extends { data: { orden: number; nombre?: string; titulo?: string } }>(
  a: T,
  b: T,
) =>
  a.data.orden - b.data.orden ||
  (a.data.nombre ?? a.data.titulo ?? '').localeCompare(b.data.nombre ?? b.data.titulo ?? '', 'es');
