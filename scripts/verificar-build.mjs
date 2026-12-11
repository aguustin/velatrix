/**
 * Auditoría post-build (defensa en profundidad).
 * Falla el build si en la salida estática aparece:
 *  - una página o referencia (HTML o sitemap) de un producto oculto o en borrador;
 *  - precios o acciones de contratación en la página de un producto en desarrollo;
 *  - una página de un producto oculto/borrador.
 */
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const DIST = process.argv[2] ?? '.vercel/output/static';
const PRODUCTOS = 'src/content/productos';

async function archivos(dir, ext) {
  const salida = [];
  for (const nombre of await readdir(dir)) {
    const ruta = join(dir, nombre);
    if ((await stat(ruta)).isDirectory()) salida.push(...(await archivos(ruta, ext)));
    else if (nombre.endsWith(ext)) salida.push(ruta);
  }
  return salida;
}

/** Lectura mínima del frontmatter: solo `estado` y `borrador`. */
function leerFrontmatter(md) {
  const fm = md.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const valor = (clave) => fm.match(new RegExp(`^${clave}:\\s*["']?([\\w-]+)`, 'm'))?.[1];
  return { estado: valor('estado'), borrador: valor('borrador') === 'true' };
}

const productos = [];
for (const archivo of await archivos(PRODUCTOS, 'index.md')) {
  const slug = relative(PRODUCTOS, archivo).split(sep).slice(-2, -1)[0];
  productos.push({ slug, ...leerFrontmatter(await readFile(archivo, 'utf8')) });
}

const noPublicables = productos.filter((p) => p.estado === 'oculto' || p.borrador);
const enDesarrollo = productos.filter((p) => p.estado === 'en-desarrollo' && !p.borrador);
const errores = [];

const salida = [...(await archivos(DIST, '.html')), ...(await archivos(DIST, '.xml'))];
for (const archivo of salida) {
  const contenido = await readFile(archivo, 'utf8');
  for (const p of noPublicables) {
    if (contenido.includes(`/productos/${p.slug}`) || contenido.includes(`producto=${p.slug}`)) {
      errores.push(`${relative(DIST, archivo)} referencia al producto no publicable "${p.slug}".`);
    }
  }
}

for (const p of noPublicables) {
  const pagina = join(DIST, 'productos', p.slug, 'index.html');
  if (await stat(pagina).catch(() => null)) errores.push(`Existe la página del producto no publicable "${p.slug}".`);
}

for (const p of enDesarrollo) {
  const pagina = join(DIST, 'productos', p.slug, 'index.html');
  const html = await readFile(pagina, 'utf8').catch(() => '');
  if (/data-periodo=|class="tabla-precios"/.test(html)) errores.push(`"${p.slug}" (en desarrollo) muestra precios.`);
  if (/data-accion="(contratar|demo|consulta-comercial|acceso-anticipado)"/.test(html)) {
    errores.push(`"${p.slug}" (en desarrollo) muestra acciones de contratación.`);
  }
}

if (errores.length) {
  console.error('\n✗ Verificación post-build fallida:\n' + errores.map((e) => `  - ${e}`).join('\n') + '\n');
  process.exit(1);
}
console.log(
  `✓ Verificación post-build: ${salida.length} archivos revisados, ${noPublicables.length} producto(s) no publicable(s) ausentes.`,
);
