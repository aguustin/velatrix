import { REGLAS_ESTADO, type Estado } from '@/lib/productos/estados';
import type { LeadValidado } from './schema';

/** Vista mínima del contenido publicado, para validar un lead sin depender de Astro. */
export interface Catalogo {
  servicios: { slug: string; titulo: string }[];
  productos: { slug: string; nombre: string; estado: Estado; planes: { id: string; nombre: string }[] }[];
}

/**
 * Verifica que el lead sea coherente con el contenido publicado:
 * servicio existente, producto público, tipo permitido por su estado y plan válido.
 * Devuelve errores por campo (vacío si es coherente).
 */
export function verificarCoherencia(lead: LeadValidado, catalogo: Catalogo): Record<string, string> {
  const errores: Record<string, string> = {};

  if (lead.servicio && !catalogo.servicios.some((s) => s.slug === lead.servicio)) {
    errores.servicio = 'El servicio seleccionado no existe.';
  }

  if (lead.producto) {
    const producto = catalogo.productos.find((p) => p.slug === lead.producto);
    if (!producto || !REGLAS_ESTADO[producto.estado].publico) {
      errores.producto = 'El producto seleccionado no existe.';
    } else if (!REGLAS_ESTADO[producto.estado].leads.includes(lead.tipo)) {
      errores.tipo = 'Este tipo de consulta no está disponible para el producto seleccionado.';
    } else if (lead.plan && !producto.planes.some((pl) => pl.id === lead.plan)) {
      errores.plan = 'El plan seleccionado no existe.';
    }
  }

  return errores;
}
