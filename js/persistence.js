// Toda la persistencia vive aquí
const CLAVE = "whatsapp-templates";   // la "etiqueta" bajo la que guardas en el navegador

function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(state.plantillas));   // objeto → texto → navegador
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
