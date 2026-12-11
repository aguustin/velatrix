import type { Producto } from '@/lib/productos/consultas';

/**
 * JSON-LD de un producto. Solo se emiten ofertas (`offers`) para productos
 * `disponible` con precio numérico: nunca para beta, en desarrollo ni "Consultar".
 */
export function jsonldProducto(p: Producto, url: string): Record<string, unknown> {
  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: p.nombre,
    description: p.descripcion,
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    url,
    publisher: { '@type': 'Organization', name: 'VELATRIX' },
  };

  if (p.estado !== 'disponible' || !p.moneda) return base;

  const offers = p.planes.flatMap((plan) => {
    if (plan.precio === 'consultar') return [];
    const precio = plan.precio.mensual ?? plan.precio.anual;
    if (precio == null) return [];
    return [
      {
        '@type': 'Offer',
        name: plan.nombre,
        price: precio,
        priceCurrency: p.moneda,
        ...(plan.precio.mensual == null ? { description: 'Precio anual' } : {}),
      },
    ];
  });

  return offers.length ? { ...base, offers } : base;
}
