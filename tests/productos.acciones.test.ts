import { describe, expect, it } from 'vitest';
import { resolverAcciones } from '@/lib/productos/acciones';
import { equivalenteMensual, formatearMonto, tieneAmbosPeriodos } from '@/lib/productos/precios';
import { jsonldProducto } from '@/lib/seo/jsonld';

const formulario = { modo: 'formulario' as const };

describe('resolverAcciones', () => {
  it('respeta el orden configurado y genera el enlace al formulario con contexto', () => {
    const r = resolverAcciones({
      slug: 'mi-producto',
      estado: 'disponible',
      acciones: [
        { tipo: 'consulta-comercial', destino: formulario },
        { tipo: 'demo', destino: formulario },
      ],
    });
    expect(r.map((a) => a.tipo)).toEqual(['consulta-comercial', 'demo']);
    expect(r[0].href).toBe('/contacto?tipo=comercial&producto=mi-producto');
    expect(r[1].href).toBe('/contacto?tipo=demo&producto=mi-producto');
  });

  it('descarta acciones no permitidas por el estado (defensa en profundidad)', () => {
    const r = resolverAcciones({
      slug: 'x',
      estado: 'en-desarrollo',
      acciones: [
        { tipo: 'contratar', destino: formulario },
        { tipo: 'lista-espera', destino: formulario },
      ],
    });
    expect(r.map((a) => a.tipo)).toEqual(['lista-espera']);
  });

  it('no inventa acciones si no hay ninguna configurada', () => {
    expect(resolverAcciones({ slug: 'x', estado: 'disponible', acciones: [] })).toEqual([]);
  });

  it('usa la URL externa cuando el destino es "url"', () => {
    const r = resolverAcciones({
      slug: 'x',
      estado: 'disponible',
      acciones: [{ tipo: 'contratar', destino: { modo: 'url', url: 'https://checkout.ejemplo.com' } }],
    });
    expect(r[0]).toMatchObject({ href: 'https://checkout.ejemplo.com', externa: true });
  });

  it('incluye el plan en el enlace cuando se indica', () => {
    const [a] = resolverAcciones({ slug: 'x', estado: 'beta', acciones: [{ tipo: 'contratar', destino: formulario }] }, { plan: 'pro' });
    expect(a.href).toBe('/contacto?tipo=comercial&producto=x&plan=pro');
  });
});

describe('precios', () => {
  it('formatea con código de moneda explícito, sin conversión', () => {
    expect(formatearMonto(25000, 'ARS')).toBe('ARS 25.000');
    expect(formatearMonto(29, 'USD')).toBe('USD 29');
    expect(formatearMonto(29.5, 'USD')).toBe('USD 29,50');
  });

  it('calcula el equivalente mensual del precio anual', () => {
    expect(equivalenteMensual(120)).toBe(10);
    expect(equivalenteMensual(100)).toBe(8.33);
  });

  it('detecta si corresponde mostrar el selector de período', () => {
    expect(tieneAmbosPeriodos([{ precio: { mensual: 1, anual: 10 } }])).toBe(true);
    expect(tieneAmbosPeriodos([{ precio: { mensual: 1 } }, { precio: 'consultar' }])).toBe(false);
  });
});

describe('JSON-LD de producto', () => {
  const producto = {
    nombre: 'X',
    descripcion: 'D',
    moneda: 'USD',
    planes: [
      { id: 'a', nombre: 'A', precio: { mensual: 10 }, incluye: ['x'], destacado: false },
      { id: 'b', nombre: 'B', precio: 'consultar', incluye: ['x'], destacado: false },
    ],
  } as any;

  it('emite ofertas solo para productos disponibles con precio numérico', () => {
    const r = jsonldProducto({ ...producto, estado: 'disponible' }, 'https://x');
    expect(r.offers).toHaveLength(1);
  });

  it.each(['beta', 'en-desarrollo'])('no emite ofertas en estado %s', (estado) => {
    expect(jsonldProducto({ ...producto, estado }, 'https://x').offers).toBeUndefined();
  });
});
