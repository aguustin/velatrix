import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { crearSchemaProducto } from '@/lib/productos/schema';

const textoLocalizado = z.object({ es: z.string().min(1), en: z.string().optional() });

const categorias = defineCollection({
  loader: file('src/content/categorias/categorias.yaml'),
  schema: z.object({
    nombre: textoLocalizado,
    descripcion: textoLocalizado.optional(),
    orden: z.number().int().default(100),
  }),
});

const productos = defineCollection({
  // Cada producto es una carpeta: productos/<idioma>/<slug>/index.md
  loader: glob({
    pattern: '**/index.md',
    base: './src/content/productos',
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\/index\.md$/, ''),
  }),
  schema: ({ image }) => crearSchemaProducto({ image, categoria: reference('categorias') }),
});

const servicios = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/servicios' }),
  schema: z.object({
    titulo: z.string().min(1),
    tituloCorto: z.string().min(1),
    resumen: z.string().min(1).max(220),
    icono: z.string().min(1),
    orden: z.number().int(),
    problemas: z.array(z.string().min(1)).min(1),
    enfoque: z.array(z.object({ titulo: z.string().min(1), texto: z.string().min(1) })).min(1),
    entregables: z.array(z.string().min(1)).min(1),
    seo: z.object({ titulo: z.string().optional(), descripcion: z.string().max(160).optional() }).optional(),
    borrador: z.boolean().default(false),
  }),
});

const casos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/casos' }),
  schema: z.object({
    titulo: z.string().min(1),
    cliente: z.string().min(1),
    // Sin autorización explícita del cliente, el caso no compila.
    autorizacionPublicacion: z.literal(true),
    sector: z.string().optional(),
    servicios: z.array(reference('servicios')).min(1),
    problema: z.string().min(1),
    solucion: z.string().min(1),
    resultado: z.string().min(1),
    orden: z.number().int().default(100),
    borrador: z.boolean().default(false),
  }),
});

export const collections = { categorias, productos, servicios, casos };
