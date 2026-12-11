import { z } from 'astro/zod';
import { CONTRASTE_MINIMO_ACENTO, FONDO_BASE, contraste } from '../color/contraste';
import { ESTADOS, REGLAS_ESTADO, TIPOS_ACCION } from './estados';

/**
 * Schema del producto como factory: recibe el helper `image()` de Astro y la
 * referencia a categorías, para poder testearlo con stubs fuera de Astro.
 */
export function crearSchemaProducto<TImg extends z.ZodType, TCat extends z.ZodType>(deps: {
  image: () => TImg;
  categoria: TCat;
}) {
  const { image, categoria } = deps;

  const accion = z.object({
    tipo: z.enum(TIPOS_ACCION),
    etiqueta: z.string().min(1).max(40).optional(),
    destino: z
      .discriminatedUnion('modo', [
        z.object({ modo: z.literal('formulario') }),
        z.object({ modo: z.literal('url'), url: z.url() }),
      ])
      .default({ modo: 'formulario' }),
  });

  const precio = z.union([
    z.literal('consultar'),
    z
      .object({
        mensual: z.number().positive().optional(),
        anual: z.number().positive().optional(),
      })
      .refine((p) => p.mensual != null || p.anual != null, {
        message: 'Definí al menos un precio (mensual o anual) o usá "consultar".',
      }),
  ]);

  const plan = z.object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'El id del plan debe usar minúsculas, números y guiones.'),
    nombre: z.string().min(1),
    descripcion: z.string().optional(),
    precio,
    incluye: z.array(z.string().min(1)).min(1),
    destacado: z.boolean().default(false),
  });

  const item = z.object({ titulo: z.string().min(1), texto: z.string().min(1) });

  return z
    .object({
      nombre: z.string().min(1).max(60),
      tagline: z.string().min(1).max(120),
      descripcion: z.string().min(1).max(200),
      estado: z.enum(ESTADOS),
      categoria,
      orden: z.number().int().default(100),
      destacado: z.boolean().default(false),
      logo: image().optional(),
      acento: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, 'El acento debe ser un color hexadecimal #RRGGBB.')
        .optional(),
      problema: z.object({
        titulo: z.string().min(1),
        texto: z.string().min(1),
        puntos: z.array(z.string().min(1)).default([]),
      }),
      funcionalidades: z.array(item.extend({ icono: z.string().min(1) })).default([]),
      capturas: z.array(z.object({ src: image(), alt: z.string().min(1) })).default([]),
      publico: z.array(item).default([]),
      moneda: z.enum(['ARS', 'USD']).optional(),
      planes: z.array(plan).default([]),
      acciones: z.array(accion).default([]),
      faq: z.array(z.object({ pregunta: z.string().min(1), respuesta: z.string().min(1) })).default([]),
      seo: z
        .object({ titulo: z.string().optional(), descripcion: z.string().max(160).optional() })
        .optional(),
      urls: z.object({ app: z.url().nullable().optional() }).optional(),
      borrador: z.boolean().default(false),
    })
    .superRefine((p, ctx) => {
      const regla = REGLAS_ESTADO[p.estado];
      const error = (message: string, path: (string | number)[]) =>
        ctx.addIssue({ code: 'custom', message, path });

      // V1 — en desarrollo nunca muestra precios.
      if (!regla.permitePrecios && p.planes.length > 0) {
        error(`Un producto "${p.estado}" no puede tener planes ni precios.`, ['planes']);
      }

      // V2 — cada acción debe estar permitida por el estado.
      p.acciones.forEach((a, i) => {
        if (!regla.acciones.includes(a.tipo)) {
          error(
            `La acción "${a.tipo}" no está permitida en estado "${p.estado}". Permitidas: ${regla.acciones.join(', ') || 'ninguna'}.`,
            ['acciones', i, 'tipo'],
          );
        }
      });

      // V3 — un producto público necesita al menos una acción.
      if (regla.publico && p.acciones.length === 0) {
        error('Un producto público debe configurar al menos una acción.', ['acciones']);
      }

      // V4 — si hay planes, la moneda es obligatoria.
      if (p.planes.length > 0 && !p.moneda) {
        error('Definí la moneda (ARS o USD) de los planes.', ['moneda']);
      }

      // V5 — ids de planes únicos.
      const ids = new Set<string>();
      p.planes.forEach((plan, i) => {
        if (ids.has(plan.id)) error(`Id de plan duplicado: "${plan.id}".`, ['planes', i, 'id']);
        ids.add(plan.id);
      });

      // V6 — disponible y beta requieren funcionalidades.
      if ((p.estado === 'disponible' || p.estado === 'beta') && p.funcionalidades.length === 0) {
        error(`Un producto "${p.estado}" debe listar al menos una funcionalidad.`, ['funcionalidades']);
      }

      // V7 — un producto oculto no puede ser destacado.
      if (p.estado === 'oculto' && p.destacado) {
        error('Un producto oculto no puede estar destacado.', ['destacado']);
      }

      // V8 — contraste mínimo del acento contra el fondo.
      if (p.acento && contraste(p.acento, FONDO_BASE) < CONTRASTE_MINIMO_ACENTO) {
        error(
          `El acento ${p.acento} no alcanza contraste ${CONTRASTE_MINIMO_ACENTO}:1 sobre ${FONDO_BASE}.`,
          ['acento'],
        );
      }

      // V9 — en desarrollo no puede enlazar a destinos externos.
      if (p.estado === 'en-desarrollo') {
        p.acciones.forEach((a, i) => {
          if (a.destino.modo === 'url') {
            error('Un producto en desarrollo solo puede usar el formulario como destino.', ['acciones', i, 'destino']);
          }
        });
      }
    });
}

export type SchemaProducto = ReturnType<typeof crearSchemaProducto>;
