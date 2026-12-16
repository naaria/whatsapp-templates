# Plantillas comerciales · EnterX

Gestor de plantillas de mensajes para WhatsApp (Bootcamp · Módulo 4). Creas plantillas con variables como `{nombre}`, las ves como tarjetas y generas el mensaje final listo para copiar.

🔗 Sitio: https://naaria.github.io/whatsapp-templates/

## ¿Qué hace la app?

- **Crear** plantillas con título, mensaje y hashtag (los textos se limpian y el hashtag se normaliza a `#minusculas`).
- **Editar** y **eliminar** (con un modal de confirmación propio).
- **Filtrar** por hashtag y **ordenar** por fecha o por título.
- **Estadísticas**: total, conteo por hashtag y el más usado.
- **Generar** el mensaje final reemplazando `{nombre}` y `{producto}`, y **copiarlo**.
- **Persistencia** automática en `localStorage`: al recargar, todo sigue ahí (hasta el filtro).

## Flujo completo (capturas)

La pantalla sigue el flujo de uso: a la izquierda la **biblioteca** de plantillas; a la derecha el panel **1 Elige · 2 Completa · 3 Envía**.

| | |
|---|---|
| **1. App vacía:** mensaje de bienvenida que dice qué hacer.<br>![App vacía](docs/01-vacio.png) | **2. Crear:** «+ Nueva» abre el formulario. El hashtag `  Ventas ` (con espacios y mayúscula) se guardará limpio.<br>![Crear plantilla](docs/02-crear.png) |
| **3. Lista + estadísticas:** los hashtags con su conteo son también filtros; el punto rojo marca el más usado.<br>![Lista y estadísticas](docs/03-lista-stats.png) | **4. Editar:** el formulario se abre con los datos (Guardar cambios / Cancelar).<br>![Editar](docs/04-editar.png) |
| **5. Filtrar y ordenar:** `vent` deja solo las #ventas, de la más antigua a la más reciente.<br>![Filtrar y ordenar](docs/05-filtrar-ordenar.png) | **6. Vista previa en vivo (HU-A):** clic en la fila y queda elegida; con «Ana» escrito, `{producto}` se marca porque falta.<br>![Vista previa](docs/06-vista-previa-incompleta.png) |
| **7. Validación (HU-B):** no deja enviar con variables sin llenar ni con un número inválido.<br>![Error](docs/07-error.png) | **8. Listo para enviar (HU-B):** mensaje completo, número válido y botón de WhatsApp.<br>![Listo para enviar](docs/08-listo-para-enviar.png) |
| **9. Confirmar antes de borrar:** modal propio con Cancelar / Eliminar.<br>![Modal](docs/09-modal.png) | **10. Persistencia:** tras recargar, las plantillas siguen ahí.<br>![Tras recargar](docs/10-tras-recargar.png) |

## Arquitectura modular (ESM)

```
whatsapp-templates/
├── index.html            ← un solo <script type="module" src="js/app.js">
└── js/
    ├── app.js            ← arranque: carga lo guardado y llama render()
    ├── state.js          ← estado + lógica pura (filtrar, ordenar, contar, normalizar)
    ├── storage.js        ← lo único que toca localStorage (guardar / cargar)
    ├── ui.js             ← todo el DOM: render() y los listeners
    └── models/
        └── Template.js   ← class Template
```

| Archivo | Exporta | Responsabilidad |
|---------|---------|-----------------|
| `models/Template.js` | `Template` | Qué es una plantilla |
| `state.js` | `state`, `plantillasVisibles`, `contarPorHashtag`, `normalizarHashtag`, … | Los datos y los cálculos. No toca DOM ni `localStorage` |
| `storage.js` | `CLAVE`, `CLAVE_FILTRO`, `guardar`, `cargar` | Persistir y recuperar |
| `ui.js` | `render` | Dibujar el estado y atender al usuario |
| `app.js` | — | Solo importa y arranca |

Cada archivo dice qué comparte con `export` y trae lo que necesita con `import`. Así no hay variables globales ni importa el orden de los `<script>`: los `import` arman el rompecabezas. (Los módulos necesitan servidor: Live Server o `python3 -m http.server`, no `file://`. En GitHub Pages funcionan directo.)

**El flujo siempre es el mismo:** el usuario hace algo → cambia `state` → se llama `render()` → `render()` redibuja y llama `guardar()`.

## Lab 13 · Modelado de datos y manipulación de texto

### La clase `Template`

Está en `js/models/Template.js`. Cada plantilla es un objeto con:

| Propiedad | Qué guarda |
|-----------|-----------|
| `titulo`  | Nombre corto de la plantilla |
| `mensaje` | El texto, con variables como `{nombre}` |
| `hashtag` | Categoría, siempre en minúsculas y con `#` |
| `fecha`   | `new Date()`: el momento exacto en que se creó |

Todas las plantillas viven en una sola lista: `state.plantillas` (la única fuente de verdad). Cada cambio en el estado termina en `render()`, que limpia la lista y la vuelve a dibujar.

### Métodos de String que usé

| Método | Para qué |
|--------|----------|
| `.trim()` | Quitar espacios sobrantes al inicio y al final de cada campo |
| `.toLowerCase()` | Que el hashtag siempre quede en minúsculas (`Ventas` → `ventas`) |
| `.startsWith("#")` | Ver si el hashtag ya trae `#` para no ponerlo dos veces |
| `.length` | Validar que título y mensaje no estén vacíos, y contar caracteres en cada tarjeta |
| `.replaceAll()` | Sustituir `{nombre}` y `{producto}` por los valores reales |
| `.slice(0, 60)` | Recortar mensajes largos en la tarjeta (con `…`) |

Además, `fecha.toLocaleDateString("es-PE")` convierte la fecha en texto legible (ej. `30/11/2026`).

### Logros
- ✅ Contador de caracteres en cada tarjeta.
- ✅ Mensajes largos recortados con `.slice()`.
- ✅ Variables `{nombre}` y `{producto}` encadenando `.replaceAll()`.

> **Cambio posterior:** los campos fijos `#valorNombre` y `#valorProducto` de este lab se reemplazaron en la **HU-C (variables dinámicas)**: ahora la app crea un campo por cada `{variable}` que tenga la plantilla. La idea del lab sigue igual: sustituir cada variable por su valor real.

## Lab 14 · Interacción y datos derivados

### Delegación de eventos

Las tarjetas se borran y se vuelven a crear en cada `render()`, así que no pongo un listener por botón. Pongo **uno solo** en la lista (`#listaPlantillas`). Cuando haces clic en cualquier parte, el evento "sube" hasta la lista y ahí reviso en qué se hizo clic:

```js
lista.addEventListener("click", function (evento) {
  const id = evento.target.dataset.id;                        // data-id del botón
  if (evento.target.classList.contains("btn-eliminar")) eliminarPlantilla(id);
  if (evento.target.classList.contains("btn-editar"))   cargarEnFormulario(id);
});
```

Cada botón lleva `data-id="${plantilla.id}"` (un id único hecho con `crypto.randomUUID()` en la clase `Template`), así sé sobre qué plantilla actuar. Funciona siempre, haya 1 o 100 tarjetas.

- **Eliminar:** `filter` crea una lista nueva sin esa plantilla (no muta el estado).
- **Editar:** carga los datos en el formulario y guarda `state.editandoId`. Al enviar, `map` + `{ ...plantilla, ... }` reemplaza solo esa plantilla en su lugar.

### `contarPorHashtag`

Es una **función pura**: recibe la lista de plantillas y devuelve un objeto con cuántas hay por hashtag, sin tocar nada más.

```js
contarPorHashtag(state.plantillas)  // → { "#ventas": 2, "#soporte": 1 }
```

`renderStats()` la usa para dibujar el panel `#panel-stats` (total + una etiqueta por hashtag). Como `renderStats()` se llama dentro de `render()`, los números se actualizan solos al agregar, editar o eliminar.

El buscador guarda el texto en `state.filtro` y `plantillasVisibles()` devuelve solo las que coinciden. La lista muestra las filtradas, pero las estadísticas siempre cuentan el total real.

### Logros
- ✅ Botón "Cancelar edición" (y el botón principal cambia a "Guardar cambios" mientras editas).
- ✅ Hashtag más usado (🏆) calculado a partir de `contarPorHashtag`.
- ✅ `confirm()` antes de eliminar.

## Lab 15 · JSON y LocalStorage

Toda la persistencia vivía en `js/persistence.js` (en el Lab 16 pasó a `js/storage.js`).

### Cómo guardo

`localStorage` solo guarda **texto**, y mi estado es un array de objetos. Por eso `guardar()` lo convierte con `JSON.stringify` (serializar) y lo guarda bajo la clave `whatsapp-templates`:

```js
state.plantillas.length === 0
  ? localStorage.removeItem(CLAVE)                                   // vacío → borro la clave
  : localStorage.setItem(CLAVE, JSON.stringify(state.plantillas));   // objeto → texto
```

`guardar()` se llama al final de `render()`. Como todo cambio (agregar, editar, eliminar, vaciar, filtrar) termina en `render()`, el guardado es automático, sin botón. El filtro (`state.filtro`) se guarda en otra clave, `whatsapp-templates-filtro`, y como ya es texto no necesita `stringify`.

### Cómo cargo

Al abrir la app, `cargar()` lee el texto y lo reconstruye con `JSON.parse` (deserializar). Si no hay nada guardado, devuelve `[]`. Después recupero el filtro, lo pongo en el buscador y llamo `render()`.

**Ojo con las fechas:** JSON no guarda objetos `Date`, los convierte en texto. Por eso en `render()` uso `new Date(plantilla.fecha).toLocaleDateString("es-PE")`.

### ¿Por qué `try/catch` al parsear?

`JSON.parse` **lanza un error** si el texto no es JSON válido (por ejemplo, si alguien lo editó a mano en DevTools y quedó `[{titulo`). Sin `try/catch`, ese error detendría todo `app.js` y la pantalla quedaría rota. Con `try/catch`, si falla muestro un aviso en consola y arranco con la lista vacía: la app sigue usable.

### Logros
- ✅ Botón "Exportar (consola)": `JSON.stringify(state.plantillas, null, 2)` con sangría.
- ✅ Contador persistente de aperturas en la clave `whatsapp-templates-aperturas`.
- ✅ Al editar se guarda `editadaEl: new Date()` y la tarjeta muestra "✏️ Editada el …".

## Lab 16 · Módulos ESM y cierre

- **HU1 · Modal de confirmación propio:** `pedirConfirmacion(mensaje, accion)` guarda la función a ejecutar en `accionPendiente` y muestra el modal quitando la clase `hidden`. El mismo modal sirve para eliminar una plantilla o vaciar todo. "Cancelar" lo cierra sin hacer nada.
- **HU2 · Estado vacío:** `render()` distingue "no hay plantillas" (📭 *¡Crea la primera!*) de "el filtro no encontró nada".
- **HU3 · Módulos ESM:** ver [Arquitectura modular](#arquitectura-modular-esm). El indicador "Guardado ✓" pasó de `guardar()` a `render()`: `storage.js` solo persiste y la interfaz la toca `ui.js`.
- **HU4 · Ordenar:** `ordenar()` en `state.js` copia la lista con `[...plantillas]` (porque `.sort()` muta) y la ordena con un comparador por fecha. `plantillasVisibles()` primero filtra y luego ordena, así el orden se mantiene al filtrar, agregar o editar.

### Logros
- ✅ El modal se cierra al hacer clic en el fondo oscuro (`evento.target === modal`).
- ✅ Orden alfabético con `.localeCompare("es")` (respeta tildes: *Álamo* va antes que *bravo*).
- ✅ Botón ✕ que limpia el buscador.

## Proyecto M4 · Historias de usuario propias

Cada HU se hizo en su propia rama y se integró a `main` con un Pull Request.

### HU-A: Vista previa del mensaje en tiempo real
*Rama `feature/hu-vista-previa`*

**Como** vendedor que usa WhatsApp, **quiero** ver el mensaje final mientras escribo el nombre y el producto, **para** revisarlo antes de copiarlo sin tener que pulsar "Generar" cada vez.

**Criterios de aceptación:**
- Al escribir el nombre o el producto, o al cambiar de plantilla, el mensaje final se actualiza al instante.
- Si un valor está vacío, la variable se queda visible (`{nombre}`) para que se note qué falta.
- Se muestra cuántos caracteres tiene el mensaje final.
- La plantilla elegida no se pierde al agregar o editar otra (y si la editas, la vista previa muestra el cambio).

**Implementación:** `actualizarVistaPrevia()` en `ui.js` escucha el evento `input` de los campos y `change` del `<select>`. `renderSelector()` recuerda la opción elegida antes de redibujar y vuelve a llamar a la vista previa, así siempre refleja el estado. `generarMensajeFinal()` (en `state.js`) usa `valor || "{nombre}"` para no borrar la variable cuando el campo está vacío.

### HU-B: Enviar el mensaje por WhatsApp
*Rama `feature/hu-enviar-whatsapp`*

**Como** vendedor, **quiero** enviar el mensaje generado directo a WhatsApp, con o sin número, **para** no tener que copiar, abrir WhatsApp, buscar el chat y pegar.

**Criterios de aceptación:**
- Un botón "💬 Enviar por WhatsApp" abre WhatsApp (web o app) con el mensaje ya escrito.
- Si escribo un celular peruano (9 dígitos que empiezan con 9, con o sin espacios, guiones o `+51`), se abre el chat de ese número. Si lo dejo vacío, WhatsApp me deja elegir el contacto.
- Si el número es inválido, o si el mensaje aún tiene variables sin llenar (`{nombre}`), se muestra un error en rojo debajo del campo y no se envía nada. El error desaparece al corregir.
- Los caracteres especiales (`#`, `&`, tildes, saltos de línea) llegan bien a WhatsApp.

**Implementación:** dos funciones puras en `state.js`. `normalizarTelefono()` limpia el texto con `.replace(/\D/g, "")` y devuelve `"51987654321"` o `null`. `enlaceWhatsApp()` arma `https://wa.me/<número>?text=<mensaje>` usando `encodeURIComponent` para que los caracteres especiales no rompan el enlace. En `ui.js`, el botón valida (variables pendientes con `.match(/\{\w+\}/g)`, número válido) y solo entonces llama a `window.open`.

### HU-C: Variables dinámicas
*Rama `feature/hu-variables-dinamicas`*

**Como** vendedor, **quiero** usar cualquier variable en mis plantillas (`{monto}`, `{fecha}`, `{tienda}`…), **para** no estar limitado a `{nombre}` y `{producto}`.

**Criterios de aceptación:**
- Al elegir una plantilla, aparece un campo por cada `{variable}` distinta de su mensaje (si se repite, un solo campo).
- La vista previa se actualiza al escribir en cualquiera de esos campos.
- Lo que escribo se recuerda al cambiar de plantilla (si otra plantilla también usa `{nombre}`, ya aparece lleno).
- Si la plantilla no tiene variables, se indica; y no se puede enviar por WhatsApp con alguna variable vacía.

**Implementación:**
- `extraerVariables(texto)` en `state.js` usa la regex `/\{([^{}\s]+)\}/g` con `matchAll` y quita repetidos con `new Set`.
- `generarMensajeFinal(plantilla, valores)` usa `.replace(regex, callback)`: por cada coincidencia, el callback recibe el nombre de la variable y devuelve su valor (o la deja `{así}` si está vacío).
- Los valores viven en `state.valores` (un objeto `{ nombre: "Ana", monto: "120" }`).
- En `ui.js`, `renderCamposVariables()` crea los inputs con `data-variable` y **un solo listener** en el contenedor los atiende a todos (la misma delegación de eventos del Lab 14).

### Mejoras de calidad
*Rama `fix/calidad`*

- **Seguridad (XSS):** el título, el mensaje y el hashtag se pintan con `innerHTML`. Antes, una plantilla con `<img src=x onerror=...>` ejecutaba código. Ahora `escaparHTML()` convierte `< > & " '` en entidades (`&lt;`…) y el texto se muestra tal cual, sin ejecutarse.
- **Selector por id:** el `<select>` del generador usaba la posición en el array (`value="0"`). Al borrar una plantilla, las posiciones se corrían y la elegida cambiaba a otra. Ahora usa `plantilla.id` y `plantillaElegida()` la busca con `find`.
- **Errores en línea:** en vez de `alert()`, el formulario muestra "Falta el título / el mensaje" en rojo, marca el borde de cada campo vacío y pone el cursor en el primero. El error se va al escribir.
- **Copiar con aviso:** `navigator.clipboard.writeText` devuelve una promesa; con `async/await` + `try/catch` el botón muestra "✓ ¡Copiado!" (o "No se pudo copiar") y vuelve a su texto a los 1,5 s.

### Importar y exportar plantillas
*Rama `feature/importar-exportar`*

- **Exportar** descarga todas las plantillas como `plantillas-AAAA-MM-DD.json` (`Blob` + `URL.createObjectURL` + un `<a download>`). Sirve de respaldo o para llevarlas a otro navegador.
- **Importar** abre un `<input type="file">` oculto. `leerArchivo()` (en `storage.js`) lee el archivo con `await archivo.text()` y lo pasa por `JSON.parse` dentro de `try/catch`. `importarPlantillas()` (en `state.js`) valida cada elemento y omite las plantillas sin título, sin mensaje o repetidas. Al final, el indicador dice cuántas se importaron.
- Formato esperado: `[{ "titulo": "...", "mensaje": "Hola {nombre}", "hashtag": "#ventas", "atajo": "/saludo" }]`. El `atajo` (respuesta rápida, como en Kommo) es opcional y se muestra en la tarjeta.
- El buscador ahora encuentra por hashtag, título **o** atajo (`/medios`).
- **Formato de WhatsApp:** la burbuja muestra `*negrita*`, `_cursiva_` y `~tachado~` como en WhatsApp. Lo que se copia y se envía es el texto original (`mensajeActual`), con sus asteriscos, para que WhatsApp aplique el formato.
- Las plantillas importadas viven solo en el `localStorage` del navegador: no se suben al repositorio.

### Línea gráfica de EnterX
*Rama `feature/marca-enterx`*

La app se usa en el área comercial de EnterX, así que sigue su manual de marca (reemplaza la paleta del rediseño iOS):
- **Paleta:** negro `#0D0D0D`, blancos y grises (`#F7F7F7`, `#EDEDED`, `#E6E6E6`) y **un solo acento rojo `#D9281A`**, usado con moderación: el botón principal (Enviar por WhatsApp), el punto del título, los ✓✓ y los avisos. Sin degradados ni colores extra.
- **Tipografía:** Geist para textos y Geist Mono en mayúsculas espaciadas para etiquetas (`01 · Nueva plantilla`), como en el manual.
- **Logo:** el logo completo va en la cabecera negra (el manual pide fondo oscuro); el isotipo se usa en el chat, el estado vacío y como ícono de la pestaña.
- **Chat de vista previa:** fondo negro con puntos (la "X" de la marca es un conjunto de puntos) y burbuja blanca. Las variables por llenar se marcan en rojo punteado.
- Avatares de las tarjetas en negro: los colores por hashtag se quitaron porque el manual no permite colores adicionales.
- Las columnas usan `grid-cols-1` (`minmax(0, 1fr)`) para que un título largo en el `<select>` no desborde la pantalla en el celular.

### Diseño minimalista y flujo en 3 pasos
*Rama `feature/minimalista`*

Para que la app sea fácil de usar (y de presentar) sin saturar la pantalla:
- **Flujo visible:** el panel de la derecha está numerado **1 Elige · 2 Completa · 3 Envía**.
- **Clic en la fila = usar la plantilla:** la fila elegida se marca con una barra roja. Usa la misma delegación de eventos de la lista (`closest("li[data-id]")`); en celular baja solo hasta el panel.
- **Formulario plegado:** «+ Nueva» lo abre; al guardar se cierra y la plantilla nueva queda elegida. «Editar» lo abre con los datos.
- **Estadísticas = filtros:** cada hashtag muestra su conteo (`contarPorHashtag`) y un clic lo pone como filtro; el punto rojo marca el más usado (`hashtagMasUsado`).
- **Filas limpias:** título, atajo, una línea del mensaje y el hashtag. Editar/Eliminar aparecen al pasar el mouse (en celular siempre visibles).

### Rediseño estilo iOS (reemplazado)
*Rama `feature/rediseno-ios`*

> **Reemplazado** por la [línea gráfica de EnterX](#línea-gráfica-de-enterx): se mantuvieron la estructura (listas agrupadas, chat de vista previa, control segmentado) y la lógica, pero los colores de iOS y el verde de WhatsApp se cambiaron por la paleta de la marca. Se deja esta sección como historial.

Inspirado en las apps de iPhone (no usa logos ni marcas):
- **Tipografía del sistema** (`-apple-system`, SF Pro en Apple) y la paleta de iOS (`#F2F2F7`, azul `#007AFF`, rojo `#FF3B30`) definida en `tailwind.config`.
- **Barra superior translúcida** con título grande (`sticky` + `backdrop-blur`).
- **Listas agrupadas** (*inset grouped*): campos dentro de celdas blancas separadas por líneas finas (`divide-y`), sin bordes.
- **Vista previa como chat:** fondo con puntitos, burbuja verde con colita (`::after` en CSS), hora y ✓✓. Las variables sin llenar se resaltan en ámbar.
- **Tarjetas tipo lista de chats:** avatar redondo con la inicial y un color por hashtag (`colorDeTexto()`, función pura), variables resaltadas en verde.
- **Control segmentado** para ordenar: son radios dentro de `#orden`. El evento `change` de cada radio **burbujea** hasta el contenedor, así que el listener del Lab 16 funciona sin cambios.
- **Alerta iOS** para confirmar (dos botones separados por líneas) y **modo oscuro automático** con `dark:` (sigue la configuración del sistema).
- Los errores se marcan con un anillo rojo (`marcarError()`), porque las celdas ya no tienen borde.

Todos los `id` y las clases que usa el JS (`btn-editar`, `btn-eliminar`, `data-id`…) se mantienen: el rediseño solo cambia HTML y clases de Tailwind.

## Decisiones técnicas clave

1. **Una sola fuente de verdad + `render()`.** Todo vive en `state`. Ningún listener toca el DOM directamente: cambia el estado y llama a `render()`, que redibuja todo y guarda. Así la pantalla, las estadísticas, el selector y `localStorage` nunca se desincronizan.
2. **Guardar dentro de `render()`.** Como todo cambio pasa por `render()`, poner `guardar()` ahí hace imposible olvidarse de persistir. Cuando la lista queda vacía uso `removeItem` en vez de guardar `[]`, para que el almacenamiento quede realmente limpio.
3. **Delegación de eventos.** Un solo listener en `#listaPlantillas` con `data-id` en cada botón. Las tarjetas se recrean en cada `render()`, así que un listener por botón se perdería; el del padre funciona siempre.
4. **Inmutabilidad.** Eliminar usa `filter`, editar usa `map` + spread (`{ ...plantilla }`) y ordenar copia con `[...]` antes de `.sort()`. Nunca modifico el array original "a escondidas".
5. **Datos derivados con funciones puras.** `plantillasVisibles()`, `contarPorHashtag()`, `normalizarTelefono()`… reciben datos y devuelven un resultado, sin tocar el DOM. Son fáciles de probar y de explicar.
6. **`try/catch` en `cargar()`.** Si `localStorage` tiene texto dañado, la app arranca vacía en vez de quedarse en blanco.
7. **Módulos ESM con responsabilidades separadas.** `state.js` (datos y lógica) no sabe nada del DOM; `storage.js` es lo único que toca `localStorage`; `ui.js` es lo único que toca el DOM. Si mañana cambio `localStorage` por una API, solo toco `storage.js`.
