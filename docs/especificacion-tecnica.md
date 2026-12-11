# VELATRIX — Especificación técnica del sitio

> Estado: **borrador para aprobación** · Versión 1.0 · Noviembre 2026
> Referencia visual: `docs/design/velatrix-brand-reference.png`

---

## 0. Resumen de decisiones

| Tema | Decisión |
|---|---|
| Framework | Astro (última versión estable al iniciar) + TypeScript estricto |
| Estilos | Tailwind CSS v4 (tokens en `@theme`) |
| Contenido | Astro Content Collections (Content Layer API + Zod) |
| Render | Estático por defecto; **una sola ruta serverless**: `/api/lead` |
| Hosting | Vercel con `@astrojs/vercel`, región `gru1` (São Paulo) |
| Idioma | Español (`es`) inicial; i18n preparado para `en` |
| Monedas | ARS y USD, definida por producto; sin conversión |
| Captación | Un formulario único, 5 tipos de lead, notificación por email (Resend) |
| Anti-spam | Validación server-side, honeypot, Turnstile server-side, tiempo mínimo, chequeo de origen, límites de tamaño/enlaces, rate limit en Vercel Firewall |
| JS en cliente | Mínimo: scripts TypeScript nativos por componente (sin React) |
| Fuera de alcance | Autenticación, pagos, suscripciones, CRM, monorepo, base de datos |

---

## 1. Estructura de carpetas

```
velatrix/
├─ astro.config.mjs            # adapter Vercel, i18n, sitemap, env schema
├─ package.json
├─ tsconfig.json               # strict + alias "@/*" → "src/*"
├─ vercel.json                 # región, headers de seguridad, redirects
├─ .env.example                # variables documentadas (sin valores reales)
├─ .github/workflows/ci.yml    # check + test + build + verificación post-build
│
├─ docs/
│  ├─ design/velatrix-brand-reference.png
│  ├─ especificacion-tecnica.md
│  └─ guias/
│     ├─ agregar-producto.md   # paso a paso para publicar un producto
│     └─ despliegue.md
│
├─ public/
│  ├─ favicon.svg  favicon.ico  apple-touch-icon.png
│  └─ og/default.png           # imagen Open Graph por defecto
│
├─ scripts/
│  └─ verificar-build.ts       # auditoría de dist/ (ver §9.3)
│
├─ tests/
│  ├─ fixtures/productos/      # productos de prueba (válidos e inválidos)
│  ├─ productos.schema.test.ts
│  ├─ productos.acciones.test.ts
│  ├─ productos.consultas.test.ts
│  ├─ precios.test.ts
│  └─ leads.test.ts
│
└─ src/
   ├─ content.config.ts        # definición de colecciones
   ├─ content/
   │  ├─ categorias/categorias.yaml
   │  ├─ servicios/es/<slug>.md
   │  ├─ productos/es/<slug>/
   │  │  ├─ index.md
   │  │  ├─ logo.svg
   │  │  └─ capturas/*.png|webp
   │  └─ casos/es/<slug>.md
   │
   ├─ config/
   │  ├─ site.ts               # nombre, URL, redes, datos de contacto públicos
   │  └─ navegacion.ts         # ítems del menú (por clave de ruta, no por URL)
   │
   ├─ i18n/
   │  ├─ index.ts              # t(), getLocale(), localizarRuta()
   │  ├─ rutas.ts              # mapa clave → segmento por idioma
   │  └─ es.ts                 # textos de interfaz
   │
   ├─ lib/
   │  ├─ contenido/
   │  │  └─ publicacion.ts     # filtro de borradores, parseo de id "es/slug"
   │  ├─ productos/
   │  │  ├─ estados.ts         # reglas por estado (fuente única de verdad)
   │  │  ├─ schema.ts          # schema Zod del producto (factory testeable)
   │  │  ├─ consultas.ts       # getProductosPublicos, getDestacados, agrupar…
   │  │  ├─ acciones.ts        # resolverAcciones(), href de cada acción
   │  │  └─ precios.ts         # formateo ARS/USD, equivalente mensual
   │  ├─ leads/
   │  │  ├─ schema.ts          # schema Zod del lead
   │  │  ├─ antispam.ts        # honeypot, tiempo, origen, enlaces
   │  │  ├─ turnstile.ts       # verificación server-side
   │  │  ├─ coherencia.ts      # lead vs. contenido (producto/servicio/plan)
   │  │  ├─ notificador.ts     # interfaz Notificador
   │  │  ├─ notificador-resend.ts
   │  │  └─ procesar-lead.ts   # orquestación (testeable sin HTTP)
   │  ├─ color/contraste.ts    # contraste WCAG para acentos de producto
   │  └─ seo/jsonld.ts         # Organization, SoftwareApplication, Breadcrumbs
   │
   ├─ layouts/
   │  └─ BaseLayout.astro
   ├─ components/              # ver §6
   ├─ views/                   # plantillas de página reutilizables por idioma
   ├─ pages/                   # rutas finas: obtienen datos y renderizan una view
   ├─ scripts/                 # TS de cliente (islas)
   └─ styles/
      └─ global.css            # Tailwind + @theme (tokens) + base
```

**Principio:** las páginas en `src/pages` son finas (obtienen datos y llaman a una vista de `src/views`). Así, agregar inglés implica crear rutas `src/pages/en/...` que reutilizan las mismas vistas, sin duplicar maquetación.

---

## 2. Rutas

| Ruta | Tipo | Fuente | Notas |
|---|---|---|---|
| `/` | Estática | servicios, productos, casos | Home |
| `/servicios` | Estática | `servicios` | Índice |
| `/servicios/[slug]` | Estática | `servicios` | 5 páginas |
| `/productos` | Estática | `productos`, `categorias` | Catálogo dinámico |
| `/productos/[slug]` | Estática | `productos` | Solo productos **públicos** (no `oculto`, no borrador) |
| `/como-trabajamos` | Estática | — | |
| `/nosotros` | Estática | — | |
| `/contacto` | Estática | — | Formulario único; contexto por query string |
| `/contacto/gracias` | Estática | — | `noindex`, fuera del sitemap |
| `/casos/[slug]` | Estática | `casos` | Se generan solo si hay casos publicados |
| `/privacidad`, `/terminos` | Estática | — | Textos a proveer por Velatrix |
| `/404` | Estática | — | |
| `/api/lead` | **Serverless** | — | `export const prerender = false` · solo `POST` |
| `/sitemap-index.xml` | Generada | — | `@astrojs/sitemap` con filtro |
| `/robots.txt` | Generada | — | `Disallow: /` fuera de producción |

**Navegación principal** (`config/navegacion.ts`): Inicio · Servicios · Productos · Cómo trabajamos · Nosotros · Contacto, más el botón "Hablemos". "Productos" abre un mega-menú propio, generado desde la colección: destacados primero y luego el resto, con badge de estado. Si no hay productos públicos, el ítem enlaza directo al catálogo, que muestra el estado vacío.

---

## 3. Colecciones de contenido

### 3.1 Convenciones comunes

- **Idioma por carpeta:** `<coleccion>/es/<slug>`. El `id` de la entrada (`es/mi-producto`) se parsea en `lib/contenido/publicacion.ts` como `{ locale, slug }`.
- **`borrador: boolean`** (default `false`) en todas las colecciones: los borradores se muestran en desarrollo con una franja "BORRADOR" y **nunca se publican en producción** (ni páginas, ni listados, ni sitemap).
- **Acceso solo por helpers:** ninguna página llama a `getCollection('productos')` directamente; todas usan `lib/productos/consultas.ts`. Es la única puerta de salida y aplica todas las exclusiones.

### 3.2 `categorias` (archivo YAML)

```yaml
# src/content/categorias/categorias.yaml
- id: gestion
  nombre: { es: "Gestión" }
  descripcion: { es: "…" }
  orden: 10
```

```ts
const categorias = defineCollection({
  loader: file('src/content/categorias/categorias.yaml'),
  schema: z.object({
    nombre: z.object({ es: z.string().min(1), en: z.string().optional() }),
    descripcion: z.object({ es: z.string(), en: z.string().optional() }).optional(),
    orden: z.number().int().default(100),
  }),
});
```

Las categorías se crean cuando exista el primer producto. Una categoría sin productos públicos no se muestra.

### 3.3 `productos`

#### Reglas por estado (`lib/productos/estados.ts`, fuente única de verdad)

```ts
export const ESTADOS = ['disponible', 'beta', 'en-desarrollo', 'oculto'] as const;

export const TIPOS_ACCION = [
  'demo',               // Solicitar demostración
  'contratar',          // Contratar (hoy: formulario comercial; futuro: checkout)
  'consulta-comercial', // Consultar precios / condiciones
  'acceso-anticipado',  // Solicitar acceso a la beta
  'lista-espera',       // Unirme a la lista de espera
] as const;

export const REGLAS_ESTADO = {
  'disponible':    { publico: true,  precios: 'permitidos', etiquetaPrecio: null,          acciones: ['demo', 'contratar', 'consulta-comercial'] },
  'beta':          { publico: true,  precios: 'permitidos', etiquetaPrecio: 'Precio beta', acciones: ['acceso-anticipado', 'demo', 'contratar', 'consulta-comercial'] },
  'en-desarrollo': { publico: true,  precios: 'prohibidos', etiquetaPrecio: null,          acciones: ['lista-espera'] },
  'oculto':        { publico: false, precios: 'permitidos', etiquetaPrecio: null,          acciones: [] },
} as const;
```

#### Frontmatter de ejemplo

```yaml
# src/content/productos/es/<slug>/index.md
nombre: "Nombre del producto"
tagline: "Una línea que explica el valor."
descripcion: "Descripción breve para tarjetas y SEO."
estado: beta
categoria: gestion
orden: 10
destacado: true
logo: ./logo.svg
acento: "#1DE9B6"             # opcional; validado por contraste

problema:
  titulo: "…"
  texto: "…"
  puntos: ["…", "…"]

funcionalidades:
  - { icono: "workflow", titulo: "…", texto: "…" }

capturas:
  - { src: ./capturas/01.png, alt: "Descripción accesible" }

publico:
  - { titulo: "…", texto: "…" }

moneda: USD                    # ARS | USD — obligatoria si hay planes
planes:
  - id: inicial
    nombre: "Inicial"
    precio: { mensual: 29, anual: 290 }   # anual = total por año
    incluye: ["…"]
  - id: empresa
    nombre: "Empresa"
    precio: consultar
    incluye: ["…"]
    destacado: true

acciones:                      # el orden define botón principal y secundario
  - tipo: acceso-anticipado
  - tipo: consulta-comercial
    etiqueta: "Hablar con ventas"   # opcional; si no, texto por defecto del tipo

faq:
  - { pregunta: "…", respuesta: "…" }

seo:
  titulo: "…"
  descripcion: "…"

urls:                          # integraciones futuras, opcionales
  app: null                    # p. ej. https://producto.velatrix.com
borrador: false
```

El cuerpo Markdown (opcional) se usa como sección "La solución".

#### Schema (`lib/productos/schema.ts`)

Se define como *factory* para recibir el helper `image()` de Astro en producción y un stub en los tests.

```ts
export const crearSchemaProducto = (image: ImageFn) => {
  const accion = z.object({
    tipo: z.enum(TIPOS_ACCION),
    etiqueta: z.string().max(40).optional(),
    destino: z.discriminatedUnion('modo', [
      z.object({ modo: z.literal('formulario') }),
      z.object({ modo: z.literal('url'), url: z.string().url() }), // futuro: checkout, agenda
    ]).default({ modo: 'formulario' }),
  });

  const precio = z.union([
    z.literal('consultar'),
    z.object({
      mensual: z.number().positive().optional(),
      anual: z.number().positive().optional(),
    }).refine(p => p.mensual != null || p.anual != null,
      'Definí al menos un precio (mensual o anual) o usá "consultar".'),
  ]);

  const plan = z.object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    nombre: z.string().min(1),
    descripcion: z.string().optional(),
    precio,
    incluye: z.array(z.string().min(1)).min(1),
    destacado: z.boolean().default(false),
  });

  return z.object({
    nombre: z.string().min(1).max(60),
    tagline: z.string().min(1).max(120),
    descripcion: z.string().min(1).max(200),
    estado: z.enum(ESTADOS),
    categoria: reference('categorias'),
    orden: z.number().int().default(100),
    destacado: z.boolean().default(false),
    logo: image().optional(),
    acento: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    problema: z.object({ titulo: z.string(), texto: z.string(), puntos: z.array(z.string()).optional() }),
    funcionalidades: z.array(z.object({ icono: z.string(), titulo: z.string(), texto: z.string() })).default([]),
    capturas: z.array(z.object({ src: image(), alt: z.string().min(1) })).default([]),
    publico: z.array(z.object({ titulo: z.string(), texto: z.string() })).default([]),
    moneda: z.enum(['ARS', 'USD']).optional(),
    planes: z.array(plan).default([]),
    acciones: z.array(accion).default([]),
    faq: z.array(z.object({ pregunta: z.string(), respuesta: z.string() })).default([]),
    seo: z.object({ titulo: z.string().optional(), descripcion: z.string().max(160).optional() }).optional(),
    urls: z.object({ app: z.string().url().nullable().optional() }).optional(),
    borrador: z.boolean().default(false),
  }).superRefine(validarReglasDeEstado);
};
```

#### Validaciones de negocio (`validarReglasDeEstado`)

Todas son **errores de build**: si alguna falla, el sitio no se compila.

| # | Regla | Estado |
|---|---|---|
| V1 | `en-desarrollo` → `planes` debe estar vacío | en-desarrollo |
| V2 | Cada `acciones[].tipo` debe estar permitido por `REGLAS_ESTADO[estado].acciones` (en `en-desarrollo` solo `lista-espera`: nunca `contratar`, `demo` ni `consulta-comercial`) | todos |
| V3 | Estados públicos → al menos **una acción** configurada | disponible, beta, en-desarrollo |
| V4 | Si hay `planes` → `moneda` obligatoria | disponible, beta |
| V5 | `id` de planes únicos dentro del producto | todos |
| V6 | `disponible` y `beta` → al menos 1 funcionalidad | disponible, beta |
| V7 | `oculto` + `destacado: true` → error (contradicción) | oculto |
| V8 | `acento` con contraste ≥ 3:1 contra el fondo `#0B0C0E` (WCAG para elementos gráficos) | todos |
| V9 | Acción con `destino.modo: url` no permitida en `en-desarrollo` | en-desarrollo |
| V10 | `slug` (carpeta) en minúsculas y con guiones | todos |

**Reglas de presentación** (garantizadas por los componentes, no configurables por contenido):

- **Beta:** cada precio numérico se muestra con la etiqueta **"Precio beta"** y una nota fija ("Los precios pueden cambiar al finalizar la beta"). No existe forma de desactivarla.
- **Disponible:** muestra el precio numérico o **"Consultar"** cuando `precio: consultar`.
- **En desarrollo:** el componente de precios no se renderiza aunque existieran datos (doble protección junto con V1).
- **Botones:** `resolverAcciones(producto)` devuelve `{ principal, secundaria }` filtrando las acciones configuradas por las permitidas en el estado y respetando el **orden del frontmatter**. Si un estado no tiene acciones válidas, no se renderiza ningún botón: nunca hay un botón por defecto inventado.

#### Consultas (`lib/productos/consultas.ts`)

```ts
getProductosPublicos(locale)        // excluye oculto y borradores; ordena por (orden, nombre)
getProductoPublico(locale, slug)    // undefined si no es público
getProductosDestacados(locale, max) // destacado: true, mismo orden
agruparPorEstado(productos)         // { disponibles, beta, proximamente }
agruparPorCategoria(productos)      // solo categorías con productos
```

### 3.4 `servicios`

```ts
z.object({
  titulo: z.string(),
  resumen: z.string().max(200),
  icono: z.string(),                  // nombre de ícono Lucide
  orden: z.number().int(),
  problemas: z.array(z.string()).min(1),  // qué resuelve
  enfoque: z.array(z.object({ titulo: z.string(), texto: z.string() })),
  entregables: z.array(z.string()),
  seo: z.object({ titulo: z.string().optional(), descripcion: z.string().max(160).optional() }).optional(),
  borrador: z.boolean().default(false),
})
```

Servicios iniciales: `automatizacion`, `inteligencia-artificial`, `desarrollo-de-software`, `integraciones`, `consultoria`. Los textos los propone el equipo de desarrollo y se publican con `borrador: true` hasta que Velatrix los apruebe.

### 3.5 `casos`

```ts
z.object({
  titulo: z.string(),
  cliente: z.string(),
  autorizacionPublicacion: z.literal(true),  // sin autorización explícita, no compila
  sector: z.string().optional(),
  servicios: z.array(reference('servicios')).min(1),
  problema: z.string(),
  solucion: z.string(),
  resultado: z.string(),
  borrador: z.boolean().default(false),
})
```

Los casos son de **servicios**; no se relacionan con productos SaaS. Si no hay casos publicados, la sección de la home y las rutas `/casos/*` no existen.

---

## 4. Página principal

| # | Sección | Componente | Datos |
|---|---|---|---|
| 1 | Header | `Header` | navegación + mega-menú Productos |
| 2 | Hero | `Hero` | Botones: "Hablemos de tu proyecto" → `/contacto?tipo=general` · "Ver productos" → `/productos` |
| 3 | Dos líneas de negocio | `LineasNegocio` | estático |
| 4 | Servicios | `ServiciosGrid` | `servicios` |
| 5 | Productos digitales | `ProductosShowcase` | destacados; si no hay, los primeros por `orden`; si no hay públicos → `CatalogoVacio` |
| 6 | Cómo trabajamos | `Proceso` | estático |
| 7 | Por qué Velatrix | `Diferenciales` | estático, **sin métricas** |
| 8 | Casos de éxito | `CasosGrid` | **condicional** |
| 9 | CTA final | `CtaFinal` | estático |
| 10 | Footer | `Footer` | columnas Servicios / Productos / Empresa / Legal |

## 5. Catálogo y página de producto

### `/productos`

1. Encabezado del catálogo.
2. **Destacados** (si los hay): tarjetas grandes con captura.
3. **Disponibles y beta**: grilla ordenada por `orden`, con badge de estado. Si hay más de una categoría con productos, se agrupa por categoría; si no, grilla simple.
4. **Próximamente**: bloque aparte, visualmente más sobrio, con los productos `en-desarrollo` y su botón de lista de espera.
5. **Vacío** (`CatalogoVacio`): si no hay productos públicos, se muestra el texto "Estamos construyendo nuestros primeros productos" y un botón a la lista de espera general (`/contacto?tipo=lista-espera`).

Sin filtros interactivos en esta etapa.

### `/productos/[slug]`

`ProductoHero` → `ProductoProblema` → solución (cuerpo MD) → `ProductoFuncionalidades` → `ProductoCapturas` → `ProductoPublico` → `TablaPrecios` (según reglas) → `ProductoFaq` → `ProductoCta`.

Las secciones sin datos no se renderizan. El acento del producto se inyecta como variable CSS `--acento-producto` en el contenedor de la página y solo se usa en el logo, el subrayado del título, el glow de las capturas y los íconos de funcionalidades. Botones, tipografía y fondos siguen siendo de Velatrix. Todas las páginas de producto muestran "por VELATRIX".

---

## 6. Componentes reutilizables

```
components/
├─ brand/      Logo · Isotipo · Wordmark · CurvaLuz · OndaParticulas
├─ ui/         Boton · Badge · Icono · Eyebrow · Resaltado · Divisor · Tarjeta
│              Contenedor · Seccion · Lightbox · Acordeon
├─ layout/     Header · MegaMenuProductos · NavMovil · Footer · FranjaBorrador
├─ secciones/  Hero · LineasNegocio · ServiciosGrid · ProductosShowcase · Proceso
│              Diferenciales · CasosGrid · CtaFinal
├─ productos/  ProductoCard · ProductoGrid · EstadoBadge · CatalogoVacio
│              ProductoHero · ProductoProblema · ProductoFuncionalidades
│              ProductoCapturas · ProductoPublico · TablaPrecios · PrecioPlan
│              SelectorPeriodo · ProductoFaq · ProductoCta · AccionesProducto
├─ servicios/  ServicioCard · ServicioDetalle
├─ forms/      LeadForm · CampoTexto · CampoArea · CampoSelect · Turnstile · EstadoEnvio
└─ seo/        Seo · JsonLd · Breadcrumbs
```

Contratos clave:

| Componente | Props | Comportamiento |
|---|---|---|
| `Boton` | `variante: 'primario' \| 'secundario' \| 'texto'`, `href?`, `icono?`, `tamano?` | Renderiza `<a>` o `<button>`; foco visible verde |
| `Logo` | `variante: 'horizontal' \| 'isotipo' \| 'wordmark'`, `tono: 'color' \| 'blanco'`, `titulo?` | SVG inline accesible (`role="img"`, `<title>`) |
| `Icono` | `nombre`, `tamano?` | Lucide (`@lucide/astro`), trazo 1.75, color de acento por defecto |
| `Resaltado` | slot | Palabra en verde + subrayado corto (recurso de la marca) |
| `EstadoBadge` | `estado` | Disponible (verde) · Beta (teal) · Próximamente (gris) |
| `AccionesProducto` | `producto` | Usa `resolverAcciones()`; construye `/contacto?tipo=…&producto=…` o URL externa |
| `TablaPrecios` | `producto` | Aplica reglas de estado; selector mensual/anual solo si algún plan tiene ambos |
| `PrecioPlan` | `precio`, `moneda`, `periodo`, `esBeta` | Formato explícito: `USD 29 / mes`, `ARS 25.000 / mes`; anual muestra el total y el equivalente mensual |
| `LeadForm` | `tipoInicial?` | Lee el contexto de la URL; campos condicionales por tipo |
| `OndaParticulas` | `densidad?` | Canvas; se pausa fuera de viewport; estática si `prefers-reduced-motion` |

**JavaScript de cliente** (`src/scripts`, TS nativo, cargado solo donde se usa): `nav.ts` (menú móvil y mega-menú), `onda-particulas.ts`, `selector-periodo.ts`, `lightbox.ts`, `lead-form.ts`. Turnstile se carga **solo** en `/contacto`.

---

## 7. Sistema visual (implementación)

### 7.1 Tokens (`styles/global.css`, Tailwind v4)

```css
@theme {
  --color-bg-base: #0B0C0E;
  --color-bg-surface: #1A1B1E;     /* oficial */
  --color-bg-elevated: #222327;
  --color-text: #F8FAFC;           /* oficial */
  --color-text-muted: #9CA3AF;
  --color-text-subtle: #4B5563;    /* oficial; no usar para texto de lectura */
  --color-accent: #00E676;         /* oficial */
  --color-accent-2: #1DE9B6;
  --color-border: rgb(248 250 252 / 0.08);

  --font-display: "Space Grotesk Variable", system-ui, sans-serif;
  --font-sans: "Inter Variable", system-ui, sans-serif;

  --radius-sm: 8px;  --radius-md: 12px;  --radius-icon: 24%;
  --ease-out-soft: cubic-bezier(.22, 1, .36, 1);
}
```

- Fuentes **autoalojadas** con `@fontsource-variable/space-grotesk` y `@fontsource-variable/inter` (sin llamadas a Google Fonts), con `font-display: swap` y precarga de la fuente del H1.
- Sitio **solo oscuro** (`color-scheme: dark`).
- Animaciones: entradas con opacidad y desplazamiento de 8–16px, de 300–600ms, mediante `IntersectionObserver`. Todas se desactivan con `prefers-reduced-motion`.

### 7.2 Logo en SVG

Se redibuja a partir del PNG de referencia:

1. **Isotipo:** dos paralelogramos. El izquierdo es verde sólido `#00E676`. El derecho lleva un degradé `#00E676 → #1DE9B6` y una sombra interna oscura que genera el volumen. Se reconstruye la geometría (ángulos, grosores, separación) midiendo sobre la referencia ampliada.
2. **Wordmark:** "VELATRIX" como **trazados** (no texto con fuente), geométrico y ancho, con la **"A" sin barra (Λ) en verde**. Se respeta el espaciado entre letras de la referencia.
3. **Lockup horizontal:** isotipo, divisor vertical fino y wordmark, con la proporción de la referencia. Claim opcional debajo.
4. **Variantes:** color / blanco monocromo / ícono de app (fondo `#1A1B1E`, radio 24%, borde sutil).
5. **Control de fidelidad:** comparación por superposición SVG vs. PNG a la misma escala antes de aprobar. Se entrega una lámina de verificación para revisión.

Salidas: componentes `Isotipo`/`Wordmark`/`Logo`, `public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png` y la imagen OG por defecto.

---

## 8. Captación de leads

### 8.1 Tipos y origen

| Tipo de lead | Origen | Campos adicionales obligatorios |
|---|---|---|
| `general` | Hero, footer, contacto directo | `mensaje` |
| `servicio` | Páginas de servicio | `servicio`, `mensaje` |
| `demo` | Acción `demo` | `producto` |
| `lista-espera` | Acciones `lista-espera` y `acceso-anticipado`, catálogo vacío | `producto` (opcional: sin producto = lista general) |
| `comercial` | Acciones `contratar` y `consulta-comercial` | `producto`; `plan` opcional |

Campos comunes: `nombre`, `email`, `empresa?`, `telefono?`, `mensaje?` y `consentimiento` (obligatorio, con enlace a `/privacidad`).

Flujo: cada botón enlaza a `/contacto?tipo=demo&producto=<slug>&plan=<id>`. El formulario lee el contexto, ajusta el título ("Solicitar demostración de *X*") y los campos visibles, y envía el contexto como campos ocultos. **El servidor no confía en ese contexto y lo vuelve a validar.**

### 8.2 Endpoint `POST /api/lead`

`procesar-lead.ts` aplica esta secuencia; cada paso puede cortar el proceso:

1. **Método y formato:** solo `POST` con `application/x-www-form-urlencoded`, `multipart/form-data` o JSON. Cuerpo de 10 KB como máximo.
2. **Origen:** `Origin`/`Referer` debe coincidir con el dominio del sitio (y con los dominios de preview en Vercel).
3. **Honeypot:** si el campo oculto `website` tiene valor, se responde `200 { ok: true }` **sin procesar**, para no darle información al bot.
4. **Tiempo mínimo:** se rechaza el envío si pasan menos de 3 s entre la carga del formulario (`ts`) y el envío. Es una señal complementaria, no una barrera fuerte.
5. **Validación Zod** (`lib/leads/schema.ts`): longitudes, formato de email y teléfono, `trim`, enums cerrados y campos condicionales por tipo.
6. **Contenido:** como máximo 2 URLs en `mensaje`; se rechazan caracteres de control.
7. **Turnstile server-side:** `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` con `secret`, `response` y `remoteip`. Se verifica `success`, el `hostname` esperado y la `action` (`lead`). Timeout de 5 s; si falla, se rechaza el envío.
8. **Coherencia con el contenido** (`coherencia.ts`):
   - `servicio` existe y está publicado;
   - `producto` existe y es **público**, y el tipo de lead está permitido por su estado (p. ej. un lead `comercial` o `demo` sobre un producto `en-desarrollo` se rechaza);
   - `plan` pertenece al producto.
9. **Notificación:** se llama a `Notificador.enviar(lead)`.
10. **Respuesta:** `200 { ok: true }` · `400 { ok: false, errores: { campo: mensaje } }` · `403` (origen/Turnstile) · `500` genérico, sin detalles internos.

**Rate limiting:** en serverless no existe memoria compartida y no hay base de datos, así que no se implementa un contador en código. Se configura una **regla de rate limit en Vercel Firewall** para `/api/lead` (p. ej. 5 solicitudes por minuto por IP). Es configuración del proyecto, documentada en `docs/guias/despliegue.md`.

### 8.3 Notificación (punto de extensión)

```ts
export interface Notificador {
  enviar(lead: LeadValidado): Promise<void>;
}
```

- Implementación inicial: `NotificadorResend`. Envía al correo de `LEAD_TO_EMAIL` con `Reply-To` igual al email del lead y asunto `[Velatrix] <tipo> · <producto/servicio>`. Cuerpo en texto plano y HTML simple con **todo el contenido escapado**.
- Futuro: un `NotificadorCRM` u otro destino se agrega como nueva implementación, sin cambiar el formulario ni el endpoint.
- Sin persistencia. Si el envío del email falla, el endpoint devuelve 500 y el formulario ofrece el contacto alternativo.

### 8.4 Formulario en cliente

- Envío por `fetch` con estados de carga, éxito y error accesibles (`aria-live`). Tras el éxito redirige a `/contacto/gracias`.
- Errores por campo devueltos por el servidor y asociados con `aria-describedby`.
- Como Turnstile requiere JavaScript, `<noscript>` muestra el contacto alternativo (email público y, cuando exista, WhatsApp).
- **WhatsApp:** el botón (en contacto, footer y opcionalmente flotante) se renderiza **solo si** `PUBLIC_WHATSAPP_NUMBER` está definido. Enlace `https://wa.me/<numero>?text=<mensaje contextual>`.

---

## 9. Configuración, SEO y calidad

### 9.1 Variables de entorno (`astro:env`, validadas al iniciar)

| Variable | Contexto | Obligatoria | Uso |
|---|---|---|---|
| `SITE_URL` | server | sí | URL canónica (sitemap, OG, chequeo de origen) |
| `TURNSTILE_SECRET_KEY` | server, secreta | sí | Verificación server-side |
| `PUBLIC_TURNSTILE_SITE_KEY` | client | sí | Widget |
| `RESEND_API_KEY` | server, secreta | sí | Envío de emails |
| `LEAD_TO_EMAIL` | server | sí | Destinatario de leads (admite varios, separados por coma) |
| `LEAD_FROM_EMAIL` | server | sí | Remitente (dominio verificado en Resend) |
| `PUBLIC_CONTACT_EMAIL` | client | no | Email público mostrado en el sitio |
| `PUBLIC_WHATSAPP_NUMBER` | client | no | Si falta, no hay botón de WhatsApp |

`.env.example` documenta todas sin valores reales. En Preview se usan las **claves de prueba de Turnstile** y una casilla de prueba.

### 9.2 SEO

- `Seo.astro`: `title`, `description`, canonical, Open Graph y Twitter. `noindex` en `/contacto/gracias` y en **todo despliegue que no sea de producción** (`VERCEL_ENV !== 'production'`).
- JSON-LD: `Organization` en todo el sitio; `BreadcrumbList` en páginas internas; `SoftwareApplication` en productos, con `offers` **solo** si el estado es `disponible` y el precio es numérico. Nunca se emiten ofertas para `beta`, `en-desarrollo` ni "Consultar".
- Sitemap: incluye solo páginas generadas, que por construcción excluyen productos `oculto` y borradores. Además se aplica un filtro explícito para `/contacto/gracias` y `/404`.

### 9.3 Defensa en profundidad para contenido no publicable

| Capa | Mecanismo |
|---|---|
| 1. Schema | Las validaciones V1–V10 hacen fallar el build |
| 2. Acceso | Las páginas obtienen productos solo vía `consultas.ts` (con exclusiones) |
| 3. Rutas | `getStaticPaths` usa `getProductosPublicos` → los productos `oculto` no tienen URL (404) |
| 4. Componentes | `TablaPrecios` y `AccionesProducto` vuelven a aplicar `REGLAS_ESTADO` |
| 5. Post-build | `scripts/verificar-build.ts` recorre `dist/`: ningún slug oculto o borrador en HTML ni sitemap, y ninguna página de producto `en-desarrollo` contiene precios ni acciones de contratación |
| 6. Servidor | `/api/lead` rechaza leads incoherentes con el estado del producto |

### 9.4 Calidad

- `astro check` (tipos) + **Vitest**: reglas del schema con fixtures válidos e inválidos, `resolverAcciones`, formateo de precios, validación y coherencia de leads, y antispam con `fetch` simulado para Turnstile.
- Accesibilidad: objetivo WCAG 2.2 AA, navegación completa por teclado, foco visible, contraste verificado y textos alternativos obligatorios en capturas (por schema).
- Presupuesto de rendimiento: Lighthouse ≥ 95 en las cuatro categorías; JS de la home < 30 KB comprimido; imágenes con `astro:assets` (AVIF/WebP, `srcset`, dimensiones explícitas).

---

## 10. Internacionalización (preparada, no activa)

```js
// astro.config.mjs
i18n: { defaultLocale: 'es', locales: ['es'], routing: { prefixDefaultLocale: false } }
```

- Textos de interfaz en `src/i18n/es.ts` con tipo `Diccionario`; `t(locale, clave)`.
- Rutas por clave (`rutas.ts`): `{ productos: { es: 'productos', en: 'products' } }`; `localizarRuta('producto', locale, { slug })`. Ningún componente escribe URLs a mano.
- Contenido por carpeta de idioma (`productos/es/…`, futuro `productos/en/…`).
- Formato con `Intl` según locale (`es-AR`).

**Para activar inglés:** agregar `'en'` a `locales`, crear `src/i18n/en.ts`, crear las rutas finas en `src/pages/en/` que reutilizan `src/views`, cargar el contenido en `*/en/`, y sumar `hreflang` y el selector de idioma.

---

## 11. Despliegue

| Aspecto | Configuración |
|---|---|
| Repositorio | GitHub; `main` = producción |
| Vercel | Proyecto Astro, adapter `@astrojs/vercel`, runtime Node (LTS) para `/api/lead`, región `gru1` |
| Entornos | **Production** (`main`) · **Preview** (cada PR, `noindex`, claves de prueba) · Local (`.env`) |
| CI (GitHub Actions) | `npm ci` → `astro check` → `vitest run` → `astro build` → `verificar-build`; obligatorio para mergear |
| Dominio | Apex canónico con redirect `www → apex` (dominio a confirmar) |
| Email | Dominio remitente verificado en Resend (SPF, DKIM, DMARC) |
| Seguridad (`vercel.json` / middleware) | HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictiva, `frame-ancestors 'none'`; CSP con `script-src 'self' https://challenges.cloudflare.com` y `frame-src https://challenges.cloudflare.com` (con hashes para scripts inline si la versión de Astro lo soporta) |
| Firewall | Regla de rate limit en `/api/lead` |
| Caché | Assets con hash: `immutable`; HTML gestionado por Vercel |

---

## 12. Preparación para integraciones futuras (sin implementar)

| Integración | Punto de extensión ya previsto | Qué se agregaría |
|---|---|---|
| Checkout / pagos | `acciones[].destino.modo: 'url'` en `contratar` | URL del checkout del proveedor por producto/plan |
| Suscripciones | `planes[].id` estable | Mapear `id` ↔ precio del proveedor de billing |
| Acceso a la app | `urls.app` | Enlace "Ingresar" en la página del producto |
| Identidad central | La web no tiene sesión | Servicio de identidad externo (p. ej. `cuenta.velatrix.com`) |
| CRM | Interfaz `Notificador` | Nueva implementación de `Notificador` |
| UI compartida con SaaS | Tokens centralizados en `@theme` | Extraer a un paquete cuando exista el primer SaaS |
| Inglés | §10 | Activación sin reestructurar |

---

## 13. Plan de implementación (tras la aprobación)

1. **Base:** proyecto Astro + Tailwind + TS, tokens, fuentes, `BaseLayout`, CI y deploy de preview en Vercel.
2. **Marca:** logo SVG redibujado y lámina de verificación **para aprobación**.
3. **Estructura:** Header, mega-menú, Footer, componentes `ui`.
4. **Home:** secciones 2–10 (Productos con estado vacío).
5. **Servicios:** colección, índice y detalle (textos en borrador para revisión).
6. **Sistema de productos:** schema, reglas, consultas, catálogo y plantilla de producto, validados con **fixtures de test** (no se publica ningún producto).
7. **Captación:** formulario, `/api/lead`, Turnstile, Resend y reglas antispam.
8. **Resto:** Cómo trabajamos, Nosotros, legales, 404, SEO, sitemap y verificación post-build.
9. **QA y publicación:** accesibilidad, rendimiento, revisión de contenido y salida a producción.

---

## 14. Pendientes de Velatrix

- [ ] Dominio definitivo.
- [ ] Correo de destino de leads y dominio remitente (para verificar en Resend).
- [ ] Confirmar **Resend** como proveedor de envío de emails.
- [ ] Email público de contacto (opcional) y número de WhatsApp (cuando exista).
- [ ] Textos legales: política de privacidad (Ley 25.326) y términos.
- [ ] Acceso o creación de la organización en GitHub y del equipo en Vercel.
- [ ] Revisión y aprobación de los textos institucionales que se propongan.
