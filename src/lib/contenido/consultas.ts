import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '@/i18n';
import { esVisible, parsearId } from './publicacion';

export type Servicio = CollectionEntry<'servicios'>['data'] & {
  slug: string;
  entrada: CollectionEntry<'servicios'>;
};

export async function getServicios(locale: Locale): Promise<Servicio[]> {
  const entradas = await getCollection('servicios', (e) => esVisible(e.data));
  return entradas
    .map((e) => ({ ...e.data, ...parsearId(e.id), entrada: e }))
    .filter((s) => s.locale === locale)
    .sort((a, b) => a.orden - b.orden);
}

export type Caso = CollectionEntry<'casos'>['data'] & { slug: string; entrada: CollectionEntry<'casos'> };

export async function getCasos(locale: Locale): Promise<Caso[]> {
  const entradas = await getCollection('casos', (e) => esVisible(e.data));
  return entradas
    .map((e) => ({ ...e.data, ...parsearId(e.id), entrada: e }))
    .filter((c) => c.locale === locale)
    .sort((a, b) => a.orden - b.orden);
}
