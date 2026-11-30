// Toda la persistencia vive aquí
const CLAVE = "whatsapp-templates";   // la "etiqueta" bajo la que guardas en el navegador

function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(state.plantillas));   // objeto → texto → navegador
}

function cargar() {
  const guardado = localStorage.getItem(CLAVE);     // texto o null
  return guardado ? JSON.parse(guardado) : [];      // si hay → parsea; si no → lista vacía
}
