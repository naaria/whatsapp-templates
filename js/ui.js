// Interfaz: dibuja el estado y atiende los eventos del usuario
import { guardar, exportar } from "./storage.js";
import {
  state,
  agregarPlantilla,
  plantillasVisibles,
  contarPorHashtag,
  hashtagMasUsado,
  normalizarHashtag,
  generarMensajeFinal,
  extraerVariables,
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
      <li class="sm:col-span-2 text-center text-slate-400 py-10">
        <div class="text-4xl mb-2">📭</div>
        ${vacio}
      </li>`;
  } else {
    visibles.forEach(function (plantilla) {
      const fechaTexto = new Date(plantilla.fecha).toLocaleDateString("es-PE");   // JSON guarda la fecha como texto → la reconstruimos
      const li = document.createElement("li");
      li.className = "bg-white p-4 rounded-lg shadow";
      li.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <strong class="text-slate-800">${escaparHTML(plantilla.titulo)}</strong>
          <span class="text-xs text-slate-400 shrink-0">${fechaTexto}</span>
        </div>
        <p class="text-sm text-slate-600 mt-1">${escaparHTML(recortar(plantilla.mensaje, 60))}</p>
        <div class="flex items-center justify-between mt-2">
          <span class="inline-block text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">${escaparHTML(plantilla.hashtag)}</span>
          <span class="text-xs text-slate-400">${plantilla.mensaje.length} caracteres</span>
        </div>
        ${plantilla.editadaEl ? `<p class="text-xs text-slate-400 mt-1">✏️ Editada el ${new Date(plantilla.editadaEl).toLocaleDateString("es-PE")}</p>` : ""}
        <div class="flex gap-2 mt-3 pt-2 border-t border-slate-100">
          <button class="btn-editar text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 transition" data-id="${plantilla.id}">Editar</button>
          <button class="btn-eliminar text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-600 hover:bg-red-100 transition" data-id="${plantilla.id}">Eliminar</button>
        </div>`;
      lista.appendChild(li);                   // 2. agrega un nodo por dato
    });
  }

  renderSelector();                            // el <select> del generador siempre al día
  renderStats();                               // las estadísticas nunca quedan desactualizadas
  guardar();                                   // el estado ya cambió, persístelo
  document.getElementById("estado").textContent = state.plantillas.length > 0 ? "Guardado ✓" : "Vacío";
}

function renderStats() {
  const total = state.plantillas.length;
  const porTag = contarPorHashtag(state.plantillas);
  const etiquetas = Object.entries(porTag)
    .map(([hashtag, cantidad]) =>
      `<span class="text-xs bg-white border border-slate-200 px-2 py-0.5 rounded-full">${escaparHTML(hashtag)} · ${cantidad}</span>`)
    .join("");
  const top = hashtagMasUsado(porTag);
  document.getElementById("panel-stats").innerHTML = `
    <div class="flex items-center gap-2 flex-wrap">
      <span class="text-sm font-semibold text-slate-700">${total} plantilla(s)</span>
      ${etiquetas}
    </div>
    ${top ? `<p class="text-xs text-slate-500 mt-2">🏆 Más usado: <strong>${escaparHTML(top)}</strong></p>` : ""}`;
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
  input.classList.remove("border-red-400");
  if (inputTitulo.value.trim() && inputMensaje.value.trim()) mostrarErrorForm("");
}));
form.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const tituloTexto = inputTitulo.value.trim();
  const mensajeTexto = inputMensaje.value.trim();

  // Validación: error en rojo bajo el formulario y borde rojo en cada campo vacío
  const faltaTitulo = tituloTexto.length === 0;
  const faltaMensaje = mensajeTexto.length === 0;
  inputTitulo.classList.toggle("border-red-400", faltaTitulo);
  inputMensaje.classList.toggle("border-red-400", faltaMensaje);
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

// "nombre" → "Nombre"
function etiqueta(variable) {
  return variable.charAt(0).toUpperCase() + variable.slice(1);
}

// Crea un input por cada {variable} de la plantilla elegida
function renderCamposVariables() {
  const plantilla = plantillaElegida();
  const variables = plantilla ? extraerVariables(plantilla.mensaje) : [];

  camposVariables.innerHTML = variables.length === 0
    ? `<p class="text-xs text-slate-400">${plantilla ? "Esta plantilla no tiene variables." : ""}</p>`
    : variables.map(variable => `
        <label class="grid gap-1 text-xs text-slate-500">
          ${escaparHTML(etiqueta(variable))}
          <input type="text" data-variable="${escaparHTML(variable)}" value="${escaparHTML(state.valores[variable] ?? "")}"
                 placeholder="{${escaparHTML(variable)}}" class="p-2 border border-slate-300 rounded text-slate-800">
        </label>`).join("");

  actualizarVistaPrevia();
}

function actualizarVistaPrevia() {
  const plantilla = plantillaElegida();                         // la elegida en el select
  const contador = document.getElementById("contador-final");
  if (!plantilla) {                                             // aún no hay plantillas
    salida.textContent = "Primero crea una plantilla.";
    contador.textContent = "";
    return;
  }
  salida.textContent = generarMensajeFinal(plantilla, state.valores);
  contador.textContent = `${salida.textContent.length} caracteres`;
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
    await navigator.clipboard.writeText(salida.textContent);   // writeText devuelve una promesa
    btnCopiar.textContent = "✓ ¡Copiado!";
  } catch {
    btnCopiar.textContent = "No se pudo copiar";              // ej. permiso denegado del navegador
  }
  setTimeout(() => (btnCopiar.textContent = "📋 Copiar"), 1500);   // vuelve al texto original
});

// ===== HU-B: enviar por WhatsApp =====
const inputTelefono = document.getElementById("telefono");
const errorEnvio = document.getElementById("error-envio");

function mostrarErrorEnvio(texto) {
  errorEnvio.textContent = texto;
  errorEnvio.classList.toggle("hidden", texto === "");
  inputTelefono.classList.toggle("border-red-400", texto.startsWith("Número"));
}

document.getElementById("btn-whatsapp").addEventListener("click", function () {
  const plantilla = plantillaElegida();
  if (!plantilla) return mostrarErrorEnvio("Primero crea una plantilla.");

  const mensajeFinal = salida.textContent;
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
