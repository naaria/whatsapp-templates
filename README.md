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
