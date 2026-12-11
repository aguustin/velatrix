import { z } from 'astro/zod';
import { TIPOS_LEAD } from '@/lib/productos/estados';

const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80);
const opcional = <T extends z.ZodType>(s: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() === '' ? undefined : v), s.optional());

export const LIMITES = {
  nombre: 100,
  email: 200,
  empresa: 120,
  telefono: 30,
  mensaje: 2000,
  urlsEnMensaje: 2,
} as const;

/** Mensaje obligatorio según el tipo de lead. */
const MENSAJE_OBLIGATORIO = new Set(['general', 'servicio', 'comercial']);

export const schemaLead = z
  .object({
    tipo: z.enum(TIPOS_LEAD, { error: 'Elegí el motivo de la consulta.' }),
    nombre: z
      .string({ error: 'Ingresá tu nombre.' })
      .trim()
      .min(2, 'Ingresá tu nombre.')
      .max(LIMITES.nombre, 'El nombre es demasiado largo.'),
    email: z
      .string({ error: 'Ingresá tu email.' })
      .trim()
      .toLowerCase()
      .max(LIMITES.email)
      .pipe(z.email('Ingresá un email válido.')),
    empresa: opcional(z.string().trim().max(LIMITES.empresa, 'El nombre de la empresa es demasiado largo.')),
    telefono: opcional(
      z
        .string()
        .trim()
        .max(LIMITES.telefono, 'El teléfono es demasiado largo.')
        .regex(/^[+\d\s().-]{6,}$/, 'Ingresá un teléfono válido.'),
    ),
    mensaje: opcional(z.string().trim().max(LIMITES.mensaje, `El mensaje admite hasta ${LIMITES.mensaje} caracteres.`)),
    servicio: opcional(slug),
    producto: opcional(slug),
    plan: opcional(slug),
    consentimiento: z.union([z.literal('on'), z.literal('true'), z.literal(true)], {
      error: 'Necesitamos tu consentimiento para responder la consulta.',
    }),
  })
  .superRefine((d, ctx) => {
    const err = (path: string, message: string) => ctx.addIssue({ code: 'custom', path: [path], message });

    if (MENSAJE_OBLIGATORIO.has(d.tipo) && (!d.mensaje || d.mensaje.length < 10)) {
      err('mensaje', 'Contanos brevemente tu consulta (mínimo 10 caracteres).');
    }
    if (d.tipo === 'servicio' && !d.servicio) err('servicio', 'Elegí el servicio.');
    if ((d.tipo === 'demo' || d.tipo === 'comercial') && !d.producto) err('producto', 'Elegí el producto.');
    if (d.plan && !d.producto) err('plan', 'El plan requiere un producto.');
    if (d.tipo !== 'servicio' && d.servicio) err('servicio', 'El servicio no corresponde a este tipo de consulta.');
    if ((d.tipo === 'general' || d.tipo === 'servicio') && d.producto) {
      err('producto', 'El producto no corresponde a este tipo de consulta.');
    }
  });

export type LeadValidado = z.infer<typeof schemaLead>;

/** Convierte los issues de Zod en { campo: mensaje } (primer error por campo). */
export function erroresPorCampo(error: z.ZodError): Record<string, string> {
  const errores: Record<string, string> = {};
  for (const issue of error.issues) {
    const campo = String(issue.path[0] ?? 'general');
    errores[campo] ??= issue.message;
  }
  return errores;
}
