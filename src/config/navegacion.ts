import type { ClaveRuta } from '@/i18n/rutas';
import type { Diccionario } from '@/i18n/es';

export interface ItemNav {
  clave: ClaveRuta;
  etiqueta: keyof Diccionario['nav'];
  megaMenu?: 'productos';
}

export const NAV_PRINCIPAL: ItemNav[] = [
  { clave: 'inicio', etiqueta: 'inicio' },
  { clave: 'servicios', etiqueta: 'servicios' },
  { clave: 'productos', etiqueta: 'productos', megaMenu: 'productos' },
  { clave: 'comoTrabajamos', etiqueta: 'comoTrabajamos' },
  { clave: 'nosotros', etiqueta: 'nosotros' },
  { clave: 'contacto', etiqueta: 'contacto' },
];
