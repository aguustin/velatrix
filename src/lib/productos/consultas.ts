import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import type { Locale } from '@/i18n';
import { esVisible, parsearId } from '@/lib/contenido/publicacion';
import { REGLAS_ESTADO } from './estados';

/**
 * ÚNICA puerta de acceso a la colección de productos.
 * Excluye productos ocultos y borradores (estos últimos solo se ven en desarrollo).
 */

export type ProductoEntrada = CollectionEntry<'productos'>;
export type Producto = ProductoEntrada['data'] & {
  id: string;
  slug: string;
  locale: Locale;
  entrada: ProductoEntrada;
};

export const esProductoPublico = (data: ProductoEntrada['data']) =>
  REGLAS_ESTADO[data.estado].publico && esVisible(data);

const comparar = (a: Producto, b: Producto) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es');

export async function getProductosPublicos(locale: Locale): Promise<Producto[]> {
  const entradas = await getCollection('productos', (e) => esProductoPublico(e.data));
  return entradas
    .map((e) => ({ ...e.data, id: e.id, ...parsearId(e.id), entrada: e }))
    .filter((p) => p.locale === locale)
    .sort(comparar);
}

export async function getProductoPublico(locale: Locale, slug: string) {
  return (await getProductosPublicos(locale)).find((p) => p.slug === slug);
}

/** Destacados; si no hay ninguno marcado, los primeros por orden (sin incluir los "próximamente"). */
export async function getProductosParaHome(locale: Locale, max = 3) {
  const todos = await getProductosPublicos(locale);
  const destacados = todos.filter((p) => p.destacado);
  const base = destacados.length ? destacados : todos.filter((p) => p.estado !== 'en-desarrollo');
  return { productos: base.slice(0, max), total: todos.length };
}

export function agruparPorEstado(productos: Producto[]) {
  return {
    activos: productos.filter((p) => p.estado === 'disponible' || p.estado === 'beta'),
    proximamente: productos.filter((p) => p.estado === 'en-desarrollo'),
  };
}

/** Agrupa por categoría (solo categorías con productos), ordenadas por su `orden`. */
export async function agruparPorCategoria(productos: Producto[], locale: Locale) {
  const ids = [...new Set(productos.map((p) => p.categoria.id))];
  const categorias = (await Promise.all(ids.map((id) => getEntry('categorias', id)))).filter(
    (c): c is CollectionEntry<'categorias'> => !!c,
  );
  return categorias
    .sort((a, b) => a.data.orden - b.data.orden)
    .map((c) => ({
      id: c.id,
      nombre: c.data.nombre[locale] ?? c.data.nombre.es,
      descripcion: c.data.descripcion?.[locale] ?? c.data.descripcion?.es,
      productos: productos.filter((p) => p.categoria.id === c.id),
    }));
}
