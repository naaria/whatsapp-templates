// Toda la persistencia vive aquí
const CLAVE = "whatsapp-templates";   // la "etiqueta" bajo la que guardas en el navegador

function guardar() {
  localStorage.setItem(CLAVE, JSON.stringify(state.plantillas));   // objeto → texto → navegador
}
