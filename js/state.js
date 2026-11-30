// Estado y lógica pura: aquí no se toca el DOM ni localStorage
import { Template } from "./models/Template.js";

export const state = { plantillas: [], filtro: "", editandoId: null };   // ← la única fuente de verdad

export function agregarPlantilla(titulo, mensaje, hashtag) {
  const nueva = new Template(titulo, mensaje, hashtag);
  state.plantillas.push(nueva);   // agrega la nueva plantilla al estado
}

// Qué plantillas mostrar según el filtro (dato derivado)
export function plantillasVisibles() {
  const filtroTexto = (state.filtro ?? "").toLowerCase();
  if (filtroTexto === "") return state.plantillas;
  return state.plantillas.filter(plantilla => plantilla.hashtag.toLowerCase().includes(filtroTexto));
}

// Función pura: (plantillas) → { "#ventas": 2, "#soporte": 1 }
export function contarPorHashtag(plantillas) {
  const conteo = {};                              // "caja" vacía
  plantillas.forEach(function (plantilla) {
    const elHashtag = plantilla.hashtag;
    if (conteo[elHashtag]) {
      conteo[elHashtag] = conteo[elHashtag] + 1;  // si ya existe, suma 1
    } else {
      conteo[elHashtag] = 1;                      // si es nuevo, empieza en 1
    }
  });
  return conteo;
}

// El hashtag con más plantillas (usa el resultado de contarPorHashtag)
export function hashtagMasUsado(conteo) {
  let ganador = null;
  for (const [hashtag, cantidad] of Object.entries(conteo)) {
    if (ganador === null || cantidad > conteo[ganador]) ganador = hashtag;
  }
  return ganador;
}

export function normalizarHashtag(texto) {
  const limpio = texto.trim().toLowerCase();           // sin espacios, en minúscula
  return limpio.startsWith("#") ? limpio : "#" + limpio; // asegura el #
}

export function generarMensajeFinal(plantilla, valorNombre, valorProducto = "") {
  return plantilla.mensaje
    .replaceAll("{nombre}", valorNombre)
    .replaceAll("{producto}", valorProducto);
}
