import { describe, expect, it } from 'vitest';
import { z } from 'astro/zod';
import { crearSchemaProducto } from '@/lib/productos/schema';

const schema = crearSchemaProducto({ image: () => z.string(), categoria: z.string() });

const base = {
  nombre: 'Producto',
  tagline: 'Tagline',
  descripcion: 'Descripción',
  categoria: 'gestion',
  problema: { titulo: 'Problema', texto: 'Texto' },
  funcionalidades: [{ icono: 'workflow', titulo: 'F1', texto: 'Texto' }],
};

const planes = [{ id: 'inicial', nombre: 'Inicial', precio: { mensual: 10 }, incluye: ['A'] }];

const errores = (datos: unknown) => {
  const r = schema.safeParse(datos);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('schema de producto — reglas por estado', () => {
  it('acepta un producto disponible válido con precios', () => {
    expect(errores({ ...base, estado: 'disponible', moneda: 'USD', planes, acciones: [{ tipo: 'demo' }] })).toEqual([]);
  });

  it('acepta "consultar" como precio en un producto disponible', () => {
    const p = [{ id: 'empresa', nombre: 'Empresa', precio: 'consultar', incluye: ['A'] }];
    expect(errores({ ...base, estado: 'disponible', moneda: 'ARS', planes: p, acciones: [{ tipo: 'consulta-comercial' }] })).toEqual([]);
  });

  it('V1 — rechaza precios en un producto en desarrollo', () => {
    const e = errores({ ...base, estado: 'en-desarrollo', moneda: 'USD', planes, acciones: [{ tipo: 'lista-espera' }] });
    expect(e.join()).toMatch(/no puede tener planes/);
  });

  it.each(['contratar', 'demo', 'consulta-comercial', 'acceso-anticipado'])(
    'V2 — rechaza la acción "%s" en un producto en desarrollo',
    (tipo) => {
      const e = errores({ ...base, estado: 'en-desarrollo', acciones: [{ tipo }] });
      expect(e.join()).toMatch(/no está permitida/);
    },
  );

  it('V2 — rechaza "lista-espera" en un producto disponible', () => {
    expect(errores({ ...base, estado: 'disponible', acciones: [{ tipo: 'lista-espera' }] }).join()).toMatch(/no está permitida/);
  });

  it('V3 — un producto público necesita al menos una acción', () => {
    expect(errores({ ...base, estado: 'beta', acciones: [] }).join()).toMatch(/al menos una acción/);
  });

  it('V3 — un producto oculto puede no tener acciones', () => {
    expect(errores({ ...base, estado: 'oculto' })).toEqual([]);
  });

  it('V4 — exige moneda si hay planes', () => {
    expect(errores({ ...base, estado: 'disponible', planes, acciones: [{ tipo: 'demo' }] }).join()).toMatch(/moneda/);
  });

  it('rechaza monedas distintas de ARS y USD', () => {
    expect(errores({ ...base, estado: 'disponible', moneda: 'EUR', planes, acciones: [{ tipo: 'demo' }] })).not.toEqual([]);
  });

  it('V5 — rechaza ids de plan duplicados', () => {
    const dup = [...planes, { ...planes[0], nombre: 'Otro' }];
    expect(errores({ ...base, estado: 'disponible', moneda: 'USD', planes: dup, acciones: [{ tipo: 'demo' }] }).join()).toMatch(/duplicado/);
  });

  it('V6 — beta requiere funcionalidades', () => {
    expect(errores({ ...base, funcionalidades: [], estado: 'beta', acciones: [{ tipo: 'demo' }] }).join()).toMatch(/funcionalidad/);
  });

  it('V7 — un producto oculto no puede estar destacado', () => {
    expect(errores({ ...base, estado: 'oculto', destacado: true }).join()).toMatch(/oculto no puede estar destacado/);
  });

  it('V8 — rechaza acentos con contraste insuficiente', () => {
    expect(errores({ ...base, estado: 'oculto', acento: '#1A1B1E' }).join()).toMatch(/contraste/);
    expect(errores({ ...base, estado: 'oculto', acento: '#1DE9B6' })).toEqual([]);
  });

  it('V9 — en desarrollo no admite destinos externos', () => {
    const e = errores({
      ...base,
      estado: 'en-desarrollo',
      acciones: [{ tipo: 'lista-espera', destino: { modo: 'url', url: 'https://ejemplo.com' } }],
    });
    expect(e.join()).toMatch(/solo puede usar el formulario/);
  });

  it('exige al menos un precio numérico o "consultar"', () => {
    const p = [{ id: 'x', nombre: 'X', precio: {}, incluye: ['A'] }];
    expect(errores({ ...base, estado: 'disponible', moneda: 'USD', planes: p, acciones: [{ tipo: 'demo' }] }).join()).toMatch(/al menos un precio/);
  });
});
