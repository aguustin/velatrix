/**
 * Genera los archivos de marca estáticos a partir de la geometría del logo:
 *   public/favicon.svg · public/favicon.ico (PNG 48px) · public/apple-touch-icon.png
 *   public/og/default.png · docs/design/verificacion-logo.png (comparación con la referencia)
 *
 * Uso: node scripts/generar-marca.mjs
 * Mantener la geometría sincronizada con src/components/brand/{Isotipo,Wordmark}.astro
 */
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const ISOTIPO = (id = 'i') => `
  <defs>
    <linearGradient id="${id}-izq" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#5CF07E"/><stop offset="1" stop-color="#00E676"/></linearGradient>
    <linearGradient id="${id}-der" x1="0.85" y1="0" x2="0.25" y2="1"><stop offset="0" stop-color="#3FE0B4"/><stop offset="0.55" stop-color="#14E08E"/><stop offset="1" stop-color="#00E676"/></linearGradient>
    <linearGradient id="${id}-pli" x1="1" y1="0" x2="0.2" y2="1"><stop offset="0" stop-color="#05110D" stop-opacity="0.95"/><stop offset="0.6" stop-color="#0A2A20" stop-opacity="0.85"/><stop offset="1" stop-color="#0E6B48" stop-opacity="0.75"/></linearGradient>
  </defs>
  <path d="M0 0 H70 L112.6 65.6 L79 121.6 Z" fill="url(#${id}-izq)" stroke="url(#${id}-izq)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M172 0 H239 L152 145 H97 L90.4 136 Z" fill="url(#${id}-der)" stroke="url(#${id}-der)" stroke-width="3" stroke-linejoin="round"/>
  <path d="M121.6 145 L182.8 43 Q187 36 194 36 H217.4 L152 145 Z" fill="url(#${id}-pli)"/>
  <path d="M217.4 36 L152 145" stroke="#1DE9B6" stroke-opacity="0.55" stroke-width="1.5" fill="none"/>`;

const WORDMARK = `
  <g fill="#F8FAFC">
    <path d="M0 0 H20 L82.5 86.2 L145 0 H165 L92.5 100 H72.5 Z"/>
    <path d="M200 0 H313 V17 H217 V41.5 H305 V58.5 H217 V83 H313 V100 H200 Z"/>
    <path d="M339 0 H356 V83 H439 V100 H339 Z"/>
    <path d="M474 100 H494 L556.5 13.8 L619 100 H639 L566.5 0 H546.5 Z" fill="#00E676"/>
    <path d="M648 0 H774 V17 H719.5 V100 H702.5 V17 H648 Z"/>
    <path fill-rule="evenodd" d="M809 0 H895 C921 0 935 13 935 29.25 C935 45.5 921 58.5 895 58.5 H884 L935 100 H909 L860 58.5 H826 V100 H809 Z M826 17 V41.5 H895 C910 41.5 918 36 918 29.25 C918 22.5 910 17 895 17 Z"/>
    <path d="M966 0 H983 V100 H966 Z"/>
    <path d="M1018 0 H1038 L1083 40.9 L1128 0 H1148 L1093 50 L1148 100 H1128 L1083 59.1 L1038 100 H1018 L1073 50 Z"/>
  </g>`;

/** Ícono de app: isotipo sobre fondo grafito con radio 24%. */
const iconoApp = (tam) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${tam}" height="${tam}">
  <rect width="512" height="512" rx="123" fill="#1A1B1E"/>
  <rect x="3" y="3" width="506" height="506" rx="120" fill="none" stroke="#F8FAFC" stroke-opacity="0.08" stroke-width="6"/>
  <g transform="translate(96 150) scale(1.34)">${ISOTIPO('app')}</g>
</svg>`;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -50 243 245">${ISOTIPO('fav')}</svg>`;

const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    <linearGradient id="curva" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#00E676" stop-opacity="0"/><stop offset="0.5" stop-color="#00E676" stop-opacity="0.8"/><stop offset="1" stop-color="#1DE9B6" stop-opacity="0"/></linearGradient>
    <radialGradient id="glow" cx="0.85" cy="1" r="0.6"><stop offset="0" stop-color="#00E676" stop-opacity="0.18"/><stop offset="1" stop-color="#00E676" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#0B0C0E"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <path d="M-40 520 C 120 260, 320 80, 640 -40" stroke="url(#curva)" stroke-width="2" fill="none"/>
  <path d="M1240 220 C 1080 420, 900 560, 640 680" stroke="url(#curva)" stroke-width="2" fill="none"/>
  <g transform="translate(150 215)">
    <g transform="scale(0.95)">${ISOTIPO('og')}</g>
    <rect x="270" y="-10" width="1.5" height="160" fill="#F8FAFC" fill-opacity="0.25"/>
    <g transform="translate(305 18) scale(0.56)">${WORDMARK}</g>
    <text x="307" y="125" font-family="Arial, sans-serif" font-size="20" letter-spacing="5" fill="#9CA3AF">TRANSFORMAMOS PROCESOS EN SOLUCIONES INTELIGENTES</text>
  </g>
</svg>`;

await mkdir('public/og', { recursive: true });
await writeFile('public/favicon.svg', faviconSvg);
await sharp(Buffer.from(iconoApp(180))).png().toFile('public/apple-touch-icon.png');
await sharp(Buffer.from(iconoApp(512))).png().toFile('public/icon-512.png');
await sharp(Buffer.from(iconoApp(48))).png().toFile('public/favicon.ico');
await sharp(Buffer.from(og)).png().toFile('public/og/default.png');

// Lámina de verificación: referencia original arriba, versión SVG abajo, a la misma escala.
const ref = 'docs/design/velatrix-brand-reference.png';
const recorte = await sharp(ref).extract({ left: 200, top: 140, width: 1272, height: 210 }).toBuffer();
const svgLockup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1272 210" width="1272" height="210">
  <rect width="1272" height="210" fill="#0B0C0E"/>
  <g transform="translate(28 28)">${ISOTIPO('ver')}</g>
  <rect x="319" y="10" width="2" height="180" fill="#F8FAFC" fill-opacity="0.35"/>
  <g transform="translate(370 49) scale(0.768)">${WORDMARK}</g>
</svg>`;
const rotulo = (texto) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1272" height="44"><rect width="1272" height="44" fill="#1A1B1E"/><text x="20" y="29" font-family="Arial" font-size="18" fill="#9CA3AF">${texto}</text></svg>`);
await sharp({ create: { width: 1272, height: 508, channels: 4, background: '#0B0C0E' } })
  .composite([
    { input: rotulo('REFERENCIA (PNG original)'), top: 0, left: 0 },
    { input: recorte, top: 44, left: 0 },
    { input: rotulo('VERSIÓN SVG (redibujada)'), top: 254, left: 0 },
    { input: await sharp(Buffer.from(svgLockup)).png().toBuffer(), top: 298, left: 0 },
  ])
  .png()
  .toFile('docs/design/verificacion-logo.png');

console.log('Archivos de marca generados.');
