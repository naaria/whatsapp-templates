// Estado y lógica pura: aquí no se toca el DOM ni localStorage
import { Template } from "./models/Template.js";

export const state = { plantillas: [], filtro: "", editandoId: null, orden: "recientes", valores: {} };   // valores = lo escrito en cada {variable}   // ← la única fuente de verdad

export function agregarPlantilla(titulo, mensaje, hashtag, atajo = "") {
  const nueva = new Template(titulo, mensaje, hashtag, atajo);
  state.plantillas.push(nueva);   // agrega la nueva plantilla al estado
}

// Ordena una copia: .sort() muta el array original
function ordenar(plantillas) {
  const copia = [...plantillas];
  if (state.orden === "titulo") {                                   // Logro 2: alfabético
    return copia.sort((a, b) => a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" }));
  }
  return state.orden === "antiguas"
    ? copia.sort((a, b) => new Date(a.fecha) - new Date(b.fecha))   // más antiguas primero
    : copia.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));  // más recientes primero
}

// Qué plantillas mostrar: primero filtra, luego ordena (dato derivado)
export function plantillasVisibles() {
  const filtroTexto = (state.filtro ?? "").toLowerCase();
  const filtradas = filtroTexto === ""
    ? state.plantillas
    : state.plantillas.filter(plantilla =>             // busca en hashtag, título o atajo
        [plantilla.hashtag, plantilla.titulo, plantilla.atajo ?? ""].some(texto => texto.toLowerCase().includes(filtroTexto)));
  return ordenar(filtradas);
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

// HU variables dinámicas: {loQueSea} → cualquier texto entre llaves sin espacios
const PATRON_VARIABLE = /\{([^{}\s]+)\}/g;

// "Hola {nombre}, tu {producto} llegó, {nombre}" → ["nombre", "producto"] (sin repetidos, en orden)
export function extraerVariables(texto) {
  const nombres = [...texto.matchAll(PATRON_VARIABLE)].map(coincidencia => coincidencia[1]);
  return [...new Set(nombres)];
}

// Reemplaza cada {variable} por su valor; si está vacío, la deja visible para que se note qué falta
export function generarMensajeFinal(plantilla, valores = {}) {
  return plantilla.mensaje.replace(PATRON_VARIABLE, (completo, nombre) =>
    (valores[nombre] ?? "").trim() || completo
  );
}

// HU-B: limpia un número peruano → "51987654321", o null si no es válido
export function normalizarTelefono(texto) {
  const digitos = texto.replace(/\D/g, "");                       // quita espacios, guiones y "+"
  if (digitos.length === 9 && digitos.startsWith("9")) return "51" + digitos;
  if (digitos.length === 11 && digitos.startsWith("519")) return digitos;
  return null;
}

// HU-B: arma el enlace de WhatsApp (sin número → WhatsApp te deja elegir el contacto)
export function enlaceWhatsApp(telefono, mensaje) {
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
}

// Importar: agrega las plantillas válidas de un array; omite las inválidas y las repetidas
export function importarPlantillas(datos) {
  if (!Array.isArray(datos)) throw new Error("El archivo debe contener una lista de plantillas.");
  let agregadas = 0;
  let omitidas = 0;
  datos.forEach(function (dato) {
    const titulo = String(dato?.titulo ?? "").trim();
    const mensaje = String(dato?.mensaje ?? "").trim();
    const repetida = state.plantillas.some(p => p.titulo === titulo && p.mensaje === mensaje);
    if (titulo === "" || mensaje === "" || repetida) {
      omitidas++;
      return;
    }
    agregarPlantilla(titulo, mensaje, normalizarHashtag(String(dato.hashtag ?? "")), String(dato.atajo ?? "").trim());
    agregadas++;
  });
  return { agregadas, omitidas };
}
