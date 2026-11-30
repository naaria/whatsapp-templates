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
    return JSON.parse(guardado);          // texto → objeto
  } catch (error) {
    console.warn("Datos corruptos, empiezo de cero:", error);
    return [];                            // si falla, no rompas: lista vacía
  }
}

// Exportar los datos "bonitos" (con sangría de 2 espacios)
export function exportar() {
  console.log(JSON.stringify(state.plantillas, null, 2));
}

// Contador persistente de aperturas (localStorage guarda texto → Number)
export function contarApertura() {
  const veces = Number(localStorage.getItem(CLAVE_APERTURAS) ?? 0) + 1;
  localStorage.setItem(CLAVE_APERTURAS, veces);
  return veces;
}
