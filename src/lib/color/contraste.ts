/** Contraste WCAG 2.x entre dos colores hexadecimales (#RRGGBB). */

const canal = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

export function luminancia(hex: string): number {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

export function contraste(a: string, b: string): number {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Fondo base del sitio, contra el que se valida el acento de cada producto. */
export const FONDO_BASE = '#0B0C0E';
/** Mínimo WCAG para elementos gráficos y texto grande. */
export const CONTRASTE_MINIMO_ACENTO = 3;
