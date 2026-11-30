# Plantillas WhatsApp

Gestor de plantillas de mensajes para WhatsApp (Bootcamp · Módulo 4). Creas plantillas con variables como `{nombre}`, las ves como tarjetas y generas el mensaje final listo para copiar.

🔗 Sitio: https://naaria.github.io/whatsapp-templates/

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
