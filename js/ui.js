// Interfaz: dibuja el estado y atiende los eventos del usuario
import { guardar, exportar, leerArchivo } from "./storage.js";
import {
  state,
  agregarPlantilla,
  plantillasVisibles,
  contarPorHashtag,
  hashtagMasUsado,
  normalizarHashtag,
  generarMensajeFinal,
  extraerVariables,
  importarPlantillas,
  normalizarTelefono,
  enlaceWhatsApp,
} from "./state.js";

const form = document.getElementById("form-plantilla");
const inputTitulo = document.getElementById("titulo");
const inputHashtag = document.getElementById("hashtag");
const inputMensaje = document.getElementById("mensaje");
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelar = document.getElementById("btn-cancelar");
const lista = document.getElementById("listaPlantillas");
const selector = document.getElementById("selector");
const salida = document.getElementById("mensaje-final");
const modal = document.getElementById("modal");

// ===== Render: estado → pantalla =====

// Seguridad: convierte < > & " ' en texto inofensivo antes de meterlo en innerHTML.
// Sin esto, una plantilla con <img src=x onerror=alert(1)> ejecutaría código (XSS).
function escaparHTML(texto) {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Colores de sistema de iOS para los avatares
const COLORES_AVATAR = ["#FF9500", "#34C759", "#007AFF", "#AF52DE", "#FF2D55", "#5AC8FA", "#FF3B30", "#5856D6"];

// Función pura: el mismo hashtag siempre da el mismo color
function colorDeTexto(texto) {
  let suma = 0;
  for (const letra of texto) suma += letra.codePointAt(0);
  return COLORES_AVATAR[suma % COLORES_AVATAR.length];
}

// Marca (o desmarca) un campo con error: anillo rojo por dentro
function marcarError(input, hayError) {
  input.classList.toggle("ring-2", hayError);
  input.classList.toggle("ring-inset", hayError);
  input.classList.toggle("ring-ios-rojo", hayError);
}

// Pinta cada {variable} de un texto YA escapado con un estilo (no cambia el texto, solo lo envuelve)
function resaltarVariables(htmlEscapado, clases) {
  return htmlEscapado.replace(/\{([^{}\s]+)\}/g, `<span class="${clases}">{$1}</span>`);
}

// Formato de WhatsApp sobre texto YA escapado: *negrita*, _cursiva_, ~tachado~
function formatoWhatsApp(htmlEscapado) {
  return htmlEscapado
    .replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>")
    .replace(/(^|\s)_([^_\n]+)_/g, "$1<em>$2</em>")
    .replace(/~([^~\n]+)~/g, "<s>$1</s>");
}

// Primera LETRA del título para el avatar ("01 · Solicitud" → "S"); \p{L} = cualquier letra, con tildes
function inicial(titulo) {
  return (titulo.match(/\p{L}/u)?.[0] ?? "#").toUpperCase();
}

// Vista de la tarjeta en texto plano (como la lista de chats): sin * ni ~,
// así un recorte con .slice() no deja un asterisco suelto
function sinFormato(texto) {
  return texto.replace(/[*~]/g, "");
}

// Recorta mensajes largos para que la rejilla quede pareja
function recortar(texto, maximo) {
  return texto.length > maximo ? texto.slice(0, maximo) + "…" : texto;
}

export function render() {
  const visibles = plantillasVisibles();
  lista.innerHTML = "";                       // 1. limpia lo anterior

  if (visibles.length === 0) {                // estado vacío amigable
    const vacio = state.plantillas.length === 0
      ? "Aún no tienes plantillas. ¡Crea la primera!"
      : "No se encontraron plantillas con ese filtro.";
    lista.innerHTML = `
      <li class="sm:col-span-2 text-center py-16">
        <div class="mx-auto mb-3 w-14 h-14 rounded-full bg-[#767680]/[0.12] grid place-items-center text-2xl">💬</div>
        <p class="text-[17px] font-semibold">${state.plantillas.length === 0 ? "Sin plantillas" : "Sin resultados"}</p>
        <p class="text-[15px] text-ios-gris mt-1">${vacio}</p>
      </li>`;
  } else {
    visibles.forEach(function (plantilla) {
      const fechaTexto = new Date(plantilla.fecha).toLocaleDateString("es-PE");   // JSON guarda la fecha como texto → la reconstruimos
      const li = document.createElement("li");
      li.className = "bg-ios-celda dark:bg-ios-celdaOscura rounded-xl p-4 flex gap-3";
      li.innerHTML = `
        <div class="w-11 h-11 shrink-0 rounded-full grid place-items-center text-white text-[17px] font-semibold"
             style="background:${colorDeTexto(plantilla.hashtag)}">${escaparHTML(inicial(plantilla.titulo))}</div>
        <div class="flex-1 min-w-0">
          <div class="flex items-baseline justify-between gap-2">
            <strong class="text-[17px] font-semibold truncate">${escaparHTML(plantilla.titulo)}</strong>
            <span class="text-[13px] text-ios-gris shrink-0">${fechaTexto}</span>
          </div>
          <p class="text-[15px] leading-snug text-ios-gris mt-0.5">${resaltarVariables(escaparHTML(recortar(sinFormato(plantilla.mensaje), 80)), "text-wa-verdeOscuro dark:text-wa-verde font-medium")}</p>
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2 text-[12px]">
            <span class="px-2 py-0.5 rounded-full bg-wa-verde/15 text-wa-verdeOscuro dark:text-wa-verde font-medium">${escaparHTML(plantilla.hashtag)}</span>
            ${plantilla.atajo ? `<span class="font-mono text-ios-gris">${escaparHTML(plantilla.atajo)}</span>` : ""}
            <span class="text-ios-gris">${plantilla.mensaje.length} caracteres</span>
            ${plantilla.editadaEl ? `<span class="text-ios-gris">Editada el ${new Date(plantilla.editadaEl).toLocaleDateString("es-PE")}</span>` : ""}
          </div>
          <div class="flex gap-5 mt-3 text-[15px]">
            <button class="btn-editar text-ios-azul dark:text-ios-azulOscuro active:opacity-60" data-id="${plantilla.id}">Editar</button>
            <button class="btn-eliminar text-ios-rojo active:opacity-60" data-id="${plantilla.id}">Eliminar</button>
          </div>
        </div>`;
      lista.appendChild(li);                   // 2. agrega un nodo por dato
    });
  }

  renderSelector();                            // el <select> del generador siempre al día
  renderStats();                               // las estadísticas nunca quedan desactualizadas
  guardar();                                   // el estado ya cambió, persístelo
  document.getElementById("estado").textContent = state.plantillas.length > 0 ? "Guardado ✓" : "Vacío";
  document.getElementById("hora-burbuja").textContent =
    new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });   // hora "de envío" de la burbuja
}

function renderStats() {
  const total = state.plantillas.length;
  const porTag = contarPorHashtag(state.plantillas);
  const etiquetas = Object.entries(porTag)
    .map(([hashtag, cantidad]) =>
      `<span class="text-[13px] px-2.5 py-1 rounded-full bg-[#767680]/[0.12] dark:bg-[#767680]/[0.24]">${escaparHTML(hashtag)} <span class="text-ios-gris">${cantidad}</span></span>`)
    .join("");
  const top = hashtagMasUsado(porTag);
  document.getElementById("panel-stats").innerHTML = `
    <div class="flex items-center gap-2 flex-wrap">
      <span class="text-[15px] font-semibold mr-1">${total} ${total === 1 ? "plantilla" : "plantillas"}</span>
      ${etiquetas}
    </div>
    ${top ? `<p class="text-[13px] text-ios-gris mt-2">Más usado: <strong class="font-semibold text-black dark:text-white">${escaparHTML(top)}</strong></p>` : ""}`;
}

function renderSelector() {
  const elegido = selector.value;                 // recuerda cuál estaba elegido antes de redibujar
  selector.innerHTML = state.plantillas
    .map(plantilla => `<option value="${plantilla.id}">${escaparHTML(plantilla.titulo)}</option>`)   // value = id (no cambia al borrar u ordenar)
    .join("");
  if (plantillaElegida(elegido)) selector.value = elegido;   // si sigue existiendo, mantenla elegida
  renderCamposVariables();                        // la plantilla pudo cambiar (editar/eliminar)
}

// La plantilla del <select>, buscada por id (o undefined si no hay)
function plantillaElegida(id = selector.value) {
  return state.plantillas.find(plantilla => plantilla.id === id);
}

// ===== Modal de confirmación propio =====
let accionPendiente = null;     // qué ejecutar si el usuario acepta

function pedirConfirmacion(mensaje, accion) {
  document.getElementById("modal-texto").textContent = mensaje;
  accionPendiente = accion;
  modal.classList.remove("hidden");     // mostrar
}

function cerrarModal() {
  modal.classList.add("hidden");
  accionPendiente = null;
}

document.getElementById("modal-cancelar").addEventListener("click", cerrarModal);   // ocultar, sin hacer nada

document.getElementById("modal-confirmar").addEventListener("click", function () {
  if (accionPendiente) accionPendiente();   // ejecuta la acción guardada
  cerrarModal();
});

// Logro 1: cerrar al hacer clic en el fondo oscuro (no en el cuadro blanco)
modal.addEventListener("click", function (evento) {
  if (evento.target === modal) cerrarModal();
});

// ===== Eliminar y editar con delegación de eventos =====
function eliminarPlantilla(id) {
  pedirConfirmacion("¿Eliminar esta plantilla?", function () {
    state.plantillas = state.plantillas.filter(plantilla => plantilla.id !== id);  // sin mutar: filtra
    render();
  });
}

function cargarEnFormulario(id) {
  const plantilla = state.plantillas.find(plantilla => plantilla.id === id);
  inputTitulo.value = plantilla.titulo;
  inputMensaje.value = plantilla.mensaje;
  inputHashtag.value = plantilla.hashtag;
  state.editandoId = id;          // recordamos que estamos editando, no creando
  modoEdicion(true);
}

function modoEdicion(activo) {
  btnGuardar.textContent = activo ? "Guardar cambios" : "Agregar plantilla";
  btnCancelar.classList.toggle("hidden", !activo);
}

lista.addEventListener("click", function (evento) {
  const id = evento.target.dataset.id;                        // lee el data-id
  if (evento.target.classList.contains("btn-eliminar")) eliminarPlantilla(id);
  if (evento.target.classList.contains("btn-editar"))   cargarEnFormulario(id);
});

btnCancelar.addEventListener("click", function () {
  form.reset();
  mostrarErrorForm("");
  state.editandoId = null;
  modoEdicion(false);
});

// ===== Formulario: crear o actualizar =====
const errorForm = document.getElementById("error-form");

function mostrarErrorForm(texto) {
  errorForm.textContent = texto;
  errorForm.classList.toggle("hidden", texto === "");
}

// Al escribir en un campo, su borde rojo se va; si ya no falta nada, el mensaje también
[inputTitulo, inputMensaje].forEach(input => input.addEventListener("input", function () {
  marcarError(input, false);
  if (inputTitulo.value.trim() && inputMensaje.value.trim()) mostrarErrorForm("");
}));
form.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const tituloTexto = inputTitulo.value.trim();
  const mensajeTexto = inputMensaje.value.trim();

  // Validación: error en rojo bajo el formulario y borde rojo en cada campo vacío
  const faltaTitulo = tituloTexto.length === 0;
  const faltaMensaje = mensajeTexto.length === 0;
  marcarError(inputTitulo, faltaTitulo);
  marcarError(inputMensaje, faltaMensaje);
  if (faltaTitulo || faltaMensaje) {
    const faltan = [faltaTitulo && "el título", faltaMensaje && "el mensaje"].filter(Boolean);
    mostrarErrorForm(`Falta ${faltan.join(" y ")}.`);
    (faltaTitulo ? inputTitulo : inputMensaje).focus();     // lleva al usuario al primer campo vacío
    return;
  }
  mostrarErrorForm("");

  if (state.editandoId) {
    state.plantillas = state.plantillas.map(plantilla =>     // actualiza solo esa, sin mutar
      plantilla.id === state.editandoId ? { ...plantilla, titulo: tituloTexto, mensaje: mensajeTexto, hashtag: normalizarHashtag(inputHashtag.value), editadaEl: new Date() } : plantilla
    );
    state.editandoId = null;
    modoEdicion(false);
  } else {
    agregarPlantilla(tituloTexto, mensajeTexto, normalizarHashtag(inputHashtag.value));
  }
  render();
  form.reset();
});

// ===== Buscador =====
document.getElementById("buscador").addEventListener("input", function (evento) {
  state.filtro = evento.target.value;   // el filtro vive en el estado
  render();                             // mismo render, datos distintos
});

// Logro 3: ✕ limpia el filtro y vuelven todas
document.getElementById("btn-limpiar-filtro").addEventListener("click", function () {
  state.filtro = "";
  document.getElementById("buscador").value = "";
  render();
});

// ===== Ordenar =====
document.getElementById("orden").addEventListener("change", function (evento) {
  state.orden = evento.target.value;   // el orden vive en el estado
  render();
});

// ===== Generador de mensaje (HU-A vista previa + HU variables dinámicas) =====
const camposVariables = document.getElementById("campos-variables");

// "nombre" → "Nombre", "día_y_fecha" → "Día y fecha" (las variables no llevan espacios: se usan guiones bajos)
function etiqueta(variable) {
  const texto = variable.replaceAll("_", " ");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Crea un input por cada {variable} de la plantilla elegida
function renderCamposVariables() {
  const plantilla = plantillaElegida();
  const variables = plantilla ? extraerVariables(plantilla.mensaje) : [];

  camposVariables.innerHTML = variables.length === 0
    ? `<p class="px-4 text-[13px] text-ios-gris">${plantilla ? "Esta plantilla no tiene variables." : ""}</p>`
    : `<div class="bg-ios-celda dark:bg-ios-celdaOscura rounded-xl divide-y divide-ios-separador/60 dark:divide-ios-separadorOscuro">
        ${variables.map(variable => `
          <label class="flex items-center gap-3 px-4 py-3">
            <span class="text-[17px] w-24 shrink-0 truncate">${escaparHTML(etiqueta(variable))}</span>
            <input type="text" data-variable="${escaparHTML(variable)}" value="${escaparHTML(state.valores[variable] ?? "")}"
                   placeholder="{${escaparHTML(variable)}}" autocomplete="off"
                   class="celda-input flex-1 min-w-0 text-[17px] text-right placeholder:text-ios-gris">
          </label>`).join("")}
      </div>`;

  actualizarVistaPrevia();
}

// El texto final TAL CUAL (con *asteriscos*): es lo que se copia y se envía.
// La burbuja muestra una versión con formato, pero su textContent ya no trae los asteriscos.
let mensajeActual = "";

function actualizarVistaPrevia() {
  const plantilla = plantillaElegida();                         // la elegida en el select
  const contador = document.getElementById("contador-final");
  if (!plantilla) {                                             // aún no hay plantillas
    mensajeActual = "";
    salida.textContent = "Primero crea una plantilla.";
    contador.textContent = "";
    return;
  }
  mensajeActual = generarMensajeFinal(plantilla, state.valores);
  // innerHTML para mostrar *negritas* y resaltar en ámbar lo que falta
  salida.innerHTML = resaltarVariables(
    formatoWhatsApp(escaparHTML(mensajeActual)),
    "px-1 rounded bg-amber-200/80 text-amber-900 dark:bg-amber-400/30 dark:text-amber-100"
  );
  contador.textContent = `${mensajeActual.length} caracteres`;
}

// Delegación de eventos (como en la lista): UN listener atiende todos los inputs creados
camposVariables.addEventListener("input", function (evento) {
  const variable = evento.target.dataset.variable;
  if (!variable) return;
  state.valores[variable] = evento.target.value;   // lo escrito se recuerda aunque cambies de plantilla
  actualizarVistaPrevia();
});

selector.addEventListener("change", renderCamposVariables);
document.getElementById("btn-generar").addEventListener("click", actualizarVistaPrevia);

const btnCopiar = document.getElementById("btn-copiar");

btnCopiar.addEventListener("click", async function () {
  try {
    await navigator.clipboard.writeText(mensajeActual);   // writeText devuelve una promesa
    btnCopiar.textContent = "¡Copiado!";
  } catch {
    btnCopiar.textContent = "No se pudo copiar";              // ej. permiso denegado del navegador
  }
  setTimeout(() => (btnCopiar.textContent = "Copiar"), 1500);   // vuelve al texto original
});

// ===== HU-B: enviar por WhatsApp =====
const inputTelefono = document.getElementById("telefono");
const errorEnvio = document.getElementById("error-envio");

function mostrarErrorEnvio(texto) {
  errorEnvio.textContent = texto;
  errorEnvio.classList.toggle("hidden", texto === "");
  marcarError(inputTelefono, texto.startsWith("Número"));
}

document.getElementById("btn-whatsapp").addEventListener("click", function () {
  const plantilla = plantillaElegida();
  if (!plantilla) return mostrarErrorEnvio("Primero crea una plantilla.");

  const mensajeFinal = mensajeActual;
  const faltantes = extraerVariables(mensajeFinal);                // ¿quedó alguna {variable} sin llenar?
  if (faltantes.length > 0) return mostrarErrorEnvio(`Completa: ${faltantes.map(v => `{${v}}`).join(", ")}`);

  const textoTelefono = inputTelefono.value.trim();
  let telefono = "";                                                  // vacío → WhatsApp te deja elegir el contacto
  if (textoTelefono !== "") {
    telefono = normalizarTelefono(textoTelefono);
    if (!telefono) return mostrarErrorEnvio("Número inválido: escribe 9 dígitos que empiecen con 9 (ej. 987 654 321).");
  }

  mostrarErrorEnvio("");
  window.open(enlaceWhatsApp(telefono, mensajeFinal), "_blank");
});

inputTelefono.addEventListener("input", () => mostrarErrorEnvio(""));   // al corregir, el error se va

// ===== Barra de acciones: vaciar y exportar =====
document.getElementById("btn-vaciar").addEventListener("click", function () {
  pedirConfirmacion("Esto borrará TODAS tus plantillas. ¿Continuar?", function () {
    state.plantillas = [];
    render();     // render → guardar(); como queda vacío, guardar() borra la clave
  });
});

document.getElementById("btn-exportar").addEventListener("click", exportar);

// Importar: el botón abre el selector de archivos (el <input type="file"> está oculto)
const inputArchivo = document.getElementById("archivo-importar");
document.getElementById("btn-importar").addEventListener("click", () => inputArchivo.click());

inputArchivo.addEventListener("change", async function () {
  const archivo = inputArchivo.files[0];
  if (!archivo) return;
  const estado = document.getElementById("estado");
  try {
    const { agregadas, omitidas } = importarPlantillas(await leerArchivo(archivo));
    render();                                                  // render → guardar(): quedan en localStorage
    estado.textContent = `${agregadas} importada(s)` + (omitidas ? `, ${omitidas} omitida(s)` : "");
  } catch (error) {
    estado.textContent = error.message;                        // JSON roto o formato incorrecto
  }
  inputArchivo.value = "";                                     // permite volver a elegir el mismo archivo
});
