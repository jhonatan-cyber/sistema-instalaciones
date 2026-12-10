---
name: SENTRIX Tienda
description: Catálogo claro de seguridad electrónica para instaladores.
colors:
  page: "#ffffff"
  surface: "#ffffff"
  ink: "#0b0b0c"
  volt: "#c6ff24"
  action: "#466300"
  action-ink: "#ffffff"
  quiet-surface: "#f4f4f4"
  quiet-ink: "#59595b"
  line: "#dedede"
  selected: "#c6ff24"
  night-page: "#0b0b0c"
  night-surface: "#141517"
  night-ink: "#ffffff"
  night-action: "#c6ff24"
  night-action-ink: "#0b0b0c"
  night-line: "#353638"
typography:
  display:
    fontFamily: "Barlow Condensed"
    fontSize: "2.25rem–4rem"
    fontWeight: 700
    lineHeight: 1.0
    letterSpacing: "-0.02em"
    usage: "Hero h1, section headings, page titles — carácter industrial, condensado"
  title:
    fontFamily: "Inter"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    usage: "Nombres de producto, títulos de tarjeta"
  body:
    fontFamily: "Inter"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    usage: "Descripciones, navegación, UI general"
  label:
    fontFamily: "Inter"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.25
    usage: "Inventario, estado, categoría, navegación compacta"
  mono:
    fontFamily: "Geist Mono"
    usage: "Modelos técnicos, códigos de pedido, specs"
rounded:
  control: "8px"
  card: "12px"
  popover: "16px"
  search: "18.4px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.card}"
    height: "2rem"
    padding: "0.5rem 0.75rem"
  button-catalog:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.control}"
    height: "2.5rem"
    padding: "0 1rem"
  button-shared:
    backgroundColor: "{colors.action}"
    textColor: "{colors.action-ink}"
    rounded: "{rounded.pill}"
    height: "2.25rem"
    padding: "0 1rem"
  input-search:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.search}"
    height: "2.75rem"
    padding: "0 1rem"
  chip-category:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "0.625rem 0.875rem"
  card-product:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "0"
  navigation-mobile:
    backgroundColor: "{colors.page}"
    textColor: "{colors.quiet-ink}"
    height: "4rem"
---

# Design System: SENTRIX Tienda

## Overview

**Creative North Star: “Catálogo primero”**

SENTRIX es una tienda convencional de seguridad electrónica para instaladores. La interfaz pone la búsqueda, las categorías reales y la primera vitrina de productos antes que las promociones. Fotostar y Alibaba son referencias de calidad para descubrir productos y orientarse; no se copian sus marcas, textos ni recursos.

El tema claro es el punto de entrada, y se conserva la opción oscura. Los nombres, precios, disponibilidad y fotografías provienen del ERP; si falta una foto, se muestra el recurso predeterminado de SENTRIX. Las promociones y la asesoría siguen disponibles después de la primera vitrina.

**Key Characteristics:**
- Encontrar equipos es el propósito principal de la primera pantalla.
- Lenguaje claro y directo con controles familiares de tienda.
- El verde voltio es el acento de marca; el verde oscuro derivado mantiene legibles acciones y enlaces sobre blanco.
- El catálogo real y el contacto configurado siguen siendo la fuente de verdad.

## Colors

La identidad combina negro, blanco y verde voltio (`#c6ff24`). El gris solo estructura superficies y separadores. En el tema claro, el verde oscuro derivado (`#466300`) mantiene legibles acciones, enlaces e iconos; el voltio se usa en superficies de énfasis con texto negro. En el tema oscuro, el voltio es la acción principal con texto negro. Los colores de error conservan su significado semántico.

### Primary
- **Acción clara** (`{colors.action}`): verde oscuro derivado del voltio para acciones y texto interactivo con contraste sobre blanco.
- **Acción nocturna** (`{colors.night-action}`): verde voltio con tinta negra en tema oscuro.
- **Verde voltio** (`{colors.volt}`): rellenos de énfasis en tema claro, siempre con tinta negra.

### Neutral
- **Blanco** (`{colors.page}`): fondo predeterminado de la página.
- **Superficie blanca** (`{colors.surface}`): fichas de productos y menús emergentes.
- **Tinta negra** (`{colors.ink}`): texto de productos e interfaz.
- **Gris neutro** (`{colors.quiet-surface}`): superficies secundarias y agrupaciones discretas.
- **Línea neutra** (`{colors.line}`): separadores y bordes de fichas.

### Named Rules
**The Volt Rule.** Reserva el verde voltio para superficies de énfasis; úsalo como relleno sólido con texto negro, nunca como texto sobre blanco. En tema claro, el verde oscuro derivado cubre las acciones y los enlaces.

## Typography

**Display Font:** Barlow Condensed  
**Body Font:** Inter  
**Label/Mono Font:** Inter para etiquetas; Geist Mono está disponible para códigos técnicos cuando el componente lo necesita.

**Character:** Barlow Condensed en títulos y heroes da carácter industrial y técnico —evoca racks, paneles, equipos— sin perder legibilidad. Inter en el cuerpo garantiza números perfectamente legibles en tamaños pequeños y densidad de catálogo excelente. Los títulos usan tracking negativo moderado; las etiquetas permanecen subordinadas al nombre del producto.

### Hierarchy
- **Display** (Barlow Condensed 700, 36–64px, 1.0, −0.02em): hero h1 y títulos de página principales.
- **Headline** (Barlow Condensed 600, 20–30px): títulos de sección (h2 de vitrina).
- **Title** (Inter 600, 13–14px, interlineado compacto): nombres de productos en la cuadrícula.
- **Body** (Inter 400, 14–16px, 1.5): datos de producto, ayuda y navegación.
- **Label** (Inter 500, 10–12px): inventario, estado, categoría y navegación compacta.
- **Mono** (Geist Mono): modelos técnicos, códigos de pedido, specs numéricas.

### Named Rules
**The Product-Name Rule.** Mantén el nombre y el precio más visibles que la categoría y el inventario.

## Layout

El contenido usa un contenedor centrado con márgenes horizontales de 16px y una base de espaciado de 4px. El catálogo móvil muestra dos columnas; los anchos mayores usan cuatro columnas y, desde `xl`, una columna lateral de categorías de 260px. En móvil, las categorías raíz se desplazan horizontalmente; promociones, novedades, marcas y asesoría aparecen después de la primera vitrina. La navegación móvil fija mide 64px más el área segura del dispositivo.

## Elevation & Depth

Las fichas y la mayor parte de la navegación son planas: se separan con bordes completos y espacio, no con sombras permanentes. La elevación suave se reserva para los resultados flotantes de búsqueda y el aviso de instalación diferido. Los botones responden con color; no aumentan de escala ni se elevan al pasar el cursor.

### Shadow Vocabulary
- **Search results:** sombra suave y amplia solo para las sugerencias flotantes.
- **Install prompt:** sombra discreta para el aviso que aparece después de desplazar la primera pantalla.

### Named Rules
**The Flat-By-Default Rule.** Las fichas permanecen planas; las sombras pertenecen solo a capas flotantes.

## Shapes

Las fichas usan esquinas suaves (12px), los controles compactos 8px, los menús emergentes 16px y la búsqueda del encabezado un radio amplio de 18.4px. Los botones compartidos de compra son cápsulas; los enlaces de sección y las categorías usan el radio compacto. Mantén cada forma vinculada con su función.

## Components

### Buttons
- **Primary purchase action:** el botón propio de ficha usa el verde de acción accesible, texto blanco, 32px de alto y radio de 12px en tema claro; en tema oscuro usa verde voltio con texto negro. Sin stock queda deshabilitado y al agregarse muestra el estado de éxito.
- **Shared button:** el primitive global usa forma de cápsula para acciones compactas; el foco conserva un anillo visible y el hover cambia el color sin escalar.
- **Catalog action:** relleno verde de acción y radio de 8px cuando aparece junto al título de una sección.
- **Secondary / Ghost:** usa las variantes compartidas; evita añadir sombras o movimiento.

### Chips
- **Category:** chip blanco con borde y radio de 8px; la categoría seleccionada usa la variante de acción con texto de alto contraste.

### Cards / Containers
- **Product card:** superficie blanca, borde de 1px, esquinas de 12px y sin sombra en reposo.
- **Media:** usa la imagen real del catálogo con `object-contain`; si falta, muestra el fallback compartido y no una foto de otro artículo.
- **Home intro:** título y descripción en Barlow Condensed e Inter antes de las categorías raíz y la primera vitrina; las imágenes locales de videovigilancia aparecen después, sin texto superpuesto, con control de reproducción y respeto a `prefers-reduced-motion`.

### Inputs / Fields
- **Search:** control horizontal con icono, campo de texto y acción de envío verde; el autocompletado es una capa blanca con estados de carga y vacío claros.

### Navigation
- **Desktop:** encabezado fijo con marca SENTRIX, búsqueda, ofertas, categorías, marcas y carrito.
- **Mobile:** navegación inferior fija con cinco enlaces, estado activo verde de acción y espacio para el área segura.
- **Page transition:** una capa del color de fondo sube durante 600 ms al cambiar de ruta o búsqueda y revela la página siguiente; se omite con `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** mantener nombres, precios, inventario y estado de promoción vinculados al catálogo activo.
- **Do** mostrar búsqueda y categorías antes de las promociones.
- **Do** conservar contacto configurado, carrito, checkout y seguimiento de pedidos.
- **Do** usar el fallback compartido cuando falla la ruta de una imagen.

### Don't:
- **Don't** inventar cantidades de productos, especificaciones, precios ni reclamos promocionales.
- **Don't** reemplazar una foto faltante por la imagen de otro artículo.
- **Don't** usar gradientes decorativos ni escalar controles de compra al pasar el cursor.
- **Don't** copiar recursos de marca, textos ni identidad de competidores.