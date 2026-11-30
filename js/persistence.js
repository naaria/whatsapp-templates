// Toda la persistencia vive aquí
const CLAVE = "whatsapp-templates";   // la "etiqueta" bajo la que guardas en el navegador
const CLAVE_FILTRO = "whatsapp-templates-filtro";
const CLAVE_APERTURAS = "whatsapp-templates-aperturas";

function guardar() {
  // si no hay plantillas, borra la clave; si hay, guárdalas (objeto → texto → navegador)
  state.plantillas.length === 0
    ? localStorage.removeItem(CLAVE)
    : localStorage.setItem(CLAVE, JSON.stringify(state.plantillas));
  localStorage.setItem(CLAVE_FILTRO, state.filtro ?? "");   // el filtro es texto: sin stringify

  document.getElementById("estado").textContent = state.plantillas.length > 0 ? "Guardado ✓" : "Vacío";
}

function cargar() {
  const guardado = localStorage.getItem(CLAVE);
  if (!guardado) return [];
  try {
    return JSON.parse(guardado);          // intenta reconstruir
  } catch (error) {
    console.warn("Datos corruptos, empiezo de cero:", error);
    return [];                            // si falla, no rompas: lista vacía
  }
}

// Logro 1: exportar los datos "bonitos" (con sangría de 2 espacios)
function exportar() {
  console.log(JSON.stringify(state.plantillas, null, 2));
}

// Logro 2: contador persistente de aperturas (localStorage guarda texto → Number)
function contarApertura() {
  const veces = Number(localStorage.getItem(CLAVE_APERTURAS) ?? 0) + 1;
  localStorage.setItem(CLAVE_APERTURAS, veces);
  return veces;
}
