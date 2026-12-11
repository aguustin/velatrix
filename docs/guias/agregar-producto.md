# Cómo agregar un producto al catálogo

El catálogo, la home, el mega-menú, el footer, el sitemap y el formulario de contacto se actualizan solos a partir de los archivos de `src/content/productos/`. No hace falta tocar ninguna página.

## 1. Crear la carpeta

```
src/content/productos/es/<slug>/
  index.md        ← datos y textos
  logo.svg        ← opcional
  capturas/       ← opcional (png, webp, svg…)
```

El `<slug>` es la URL: `/productos/<slug>`. Usá minúsculas, números y guiones.

Como referencia podés usar `producto-de-ejemplo/index.md`, que es un borrador: se ve solo en desarrollo y nunca se publica.

## 2. Elegir el estado

| Estado | Se publica | Precios | Acciones permitidas |
|---|---|---|---|
| `disponible` | Sí | Sí (o `consultar`) | `demo`, `contratar`, `consulta-comercial` |
| `beta` | Sí | Sí, siempre con la etiqueta "Precio beta" | `acceso-anticipado`, `demo`, `contratar`, `consulta-comercial` |
| `en-desarrollo` | Sí, como "Próximamente" | **No** | `lista-espera` |
| `oculto` | **No** (ni página, ni catálogo, ni sitemap) | — | — |

Si un dato contradice el estado, por ejemplo precios en un producto `en-desarrollo`, **el build falla** y muestra el motivo.

## 3. Campos principales

```yaml
nombre: Mi Producto
tagline: Una línea con la propuesta de valor.
descripcion: Resumen para tarjetas y buscadores (máx. 200 caracteres).
estado: beta
categoria: gestion          # id definido en src/content/categorias/categorias.yaml
orden: 10                   # menor = aparece antes
destacado: true             # aparece en la home y en "Destacados"
acento: "#1DE9B6"           # opcional; debe tener contraste ≥ 3:1 sobre el fondo
moneda: USD                 # ARS o USD (obligatoria si hay planes)
acciones:                   # el orden define el botón principal y el secundario
  - tipo: acceso-anticipado
  - tipo: consulta-comercial
```

Los precios se definen por plan con `precio: { mensual: 29, anual: 290 }`, donde `anual` es el total por año, o con `precio: consultar`.

El cuerpo Markdown del archivo se muestra como la sección "La solución".

Para los íconos de funcionalidades se usa cualquier nombre de https://lucide.dev/icons.

## 4. Verificar

```bash
npm run dev     # ver el producto en http://localhost:4321/productos/<slug>
npm test        # reglas de negocio
npm run build   # build + auditoría post-build
```

Mientras estés armando el producto, usá `borrador: true`: lo vas a ver en desarrollo con una franja de aviso y no se va a publicar.
