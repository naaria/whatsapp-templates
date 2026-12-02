// Persistencia: lo único que habla con localStorage
import { state } from "./state.js";

export const CLAVE = "whatsapp-templates";
export const CLAVE_FILTRO = "whatsapp-templates-filtro";
const CLAVE_APERTURAS = "whatsapp-templates-aperturas";

export function guardar() {
  state.plantillas.length === 0
    ? localStorage.removeItem(CLAVE)                                   // vacío → borra la clave
    : localStorage.setItem(CLAVE, JSON.stringify(state.plantillas));   // objeto → texto
  localStorage.setItem(CLAVE_FILTRO, state.filtro ?? "");             // el filtro ya es texto
}

export function cargar() {
  const guardado = localStorage.getItem(CLAVE);
  if (!guardado) return [];
  try {
    const datos = JSON.parse(guardado);   // texto → objeto
    if (!Array.isArray(datos)) return []; // algo que no es una lista: no sirve
    // Repara plantillas guardadas por versiones anteriores (sin id, sin hashtag…)
    return datos
      .filter(p => p && typeof p.titulo === "string" && typeof p.mensaje === "string")
      .map(p => ({
        ...p,
        id: p.id ?? crypto.randomUUID(),
        hashtag: typeof p.hashtag === "string" ? p.hashtag : "#general",
        fecha: p.fecha ?? new Date(),
      }));
  } catch (error) {
    console.warn("Datos corruptos, empiezo de cero:", error);
    return [];                            // si falla, no rompas: lista vacía
  }
}

// Exportar: descarga las plantillas como archivo .json (sirve de respaldo o para llevarlas a otro navegador)
export function exportar() {
  const texto = JSON.stringify(state.plantillas, null, 2);            // con sangría, legible
  const archivo = new Blob([texto], { type: "application/json" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `plantillas-${new Date().toISOString().slice(0, 10)}.json`;
  enlace.click();                                                     // dispara la descarga
  URL.revokeObjectURL(enlace.href);
}

// Importar: lee un archivo .json elegido por el usuario y lo convierte en datos
export async function leerArchivo(archivo) {
  const texto = await archivo.text();
  try {
    return JSON.parse(texto);
  } catch {
    throw new Error("El archivo no es un JSON válido.");
  }
}

// Contador persistente de aperturas (localStorage guarda texto → Number)
export function contarApertura() {
  const veces = Number(localStorage.getItem(CLAVE_APERTURAS) ?? 0) + 1;
  localStorage.setItem(CLAVE_APERTURAS, veces);
  return veces;
}
