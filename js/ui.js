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

// Marca (o desmarca) un campo con error: anillo rojo por dentro
function marcarError(input, hayError) {
  input.classList.toggle("ring-2", hayError);
  input.classList.toggle("ring-inset", hayError);
  input.classList.toggle("ring-accent", hayError);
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
      ? "Aún no tienes plantillas. Pulsa «+ Nueva» para crear la primera."
      : "No se encontraron plantillas con ese filtro.";
    lista.innerHTML = `
      <li class="px-6 py-14 text-center">
        <img src="assets/iso-enterx.png" alt="" class="mx-auto mb-3 w-10 h-10 object-contain">
        <p class="text-[15px] text-muted">${vacio}</p>
      </li>`;
  } else {
    // La que está en el panel "Usar" (si aún no hay ninguna, el <select> tomará la primera)
    const idElegida = plantillaElegida()?.id ?? state.plantillas[0]?.id;
    visibles.forEach(function (plantilla) {
      const elegida = plantilla.id === idElegida;
      const fechaTexto = new Date(plantilla.fecha).toLocaleDateString("es-PE");   // JSON guarda la fecha como texto → la reconstruimos
      const li = document.createElement("li");
      li.dataset.id = plantilla.id;                       // clic en la fila → usar esta plantilla
      li.className = `group relative px-4 py-3.5 cursor-pointer transition ${elegida ? "bg-surface-50" : "hover:bg-surface-50"}`;
      li.innerHTML = `
        ${elegida ? `<span class="absolute left-0 top-3 bottom-3 w-[3px] rounded-r bg-accent" aria-hidden="true"></span>` : ""}
        <div class="flex items-baseline gap-3">
          <strong class="text-[15px] font-semibold tracking-[-0.01em] truncate">${escaparHTML(plantilla.titulo)}</strong>
          ${plantilla.atajo ? `<span class="font-mono text-[11px] text-label shrink-0">${escaparHTML(plantilla.atajo)}</span>` : ""}
          <span class="ml-auto flex gap-3 shrink-0 text-[12px] lg:opacity-0 lg:group-hover:opacity-100 transition">
            <button class="btn-editar text-muted hover:text-ink" data-id="${plantilla.id}">Editar</button>
            <button class="btn-eliminar text-muted hover:text-accent" data-id="${plantilla.id}">Eliminar</button>
          </span>
        </div>
        <p class="mt-1 text-[13px] leading-snug text-muted truncate">${resaltarVariables(escaparHTML(recortar(sinFormato(plantilla.mensaje), 120)), "text-ink")}</p>
        <p class="mt-1.5 font-mono text-[11px] text-label">${escaparHTML(plantilla.hashtag)} · ${fechaTexto} · ${plantilla.mensaje.length} car.</p>`;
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

// Estadísticas = filtros: total + un chip por hashtag con su conteo (clic = filtrar por ese hashtag)
function renderStats() {
  const total = state.plantillas.length;
  const porTag = contarPorHashtag(state.plantillas);       // función pura: { "#ventas": 2, ... }
  const top = hashtagMasUsado(porTag);
  const filtro = (state.filtro ?? "").toLowerCase();
  const chip = (activo) => `px-3 py-1 rounded-full text-[12px] border transition ${activo ? "bg-ink text-white border-ink" : "bg-surface text-ink border-line hover:border-ink"}`;
  document.getElementById("panel-stats").innerHTML = total === 0 ? "" : `
    <div class="flex flex-wrap items-center gap-2">
      <button class="${chip(filtro === "")}" data-hashtag="">Todas <span class="opacity-60">${total}</span></button>
      ${Object.entries(porTag).map(([hashtag, cantidad]) => `
        <button class="${chip(filtro === hashtag.toLowerCase())}" data-hashtag="${escaparHTML(hashtag)}" ${hashtag === top ? 'title="El más usado"' : ""}>
          ${escaparHTML(hashtag)} <span class="opacity-60">${cantidad}</span>${hashtag === top ? ' <span class="text-accent">•</span>' : ""}
        </button>`).join("")}
    </div>`;
}

// Clic en un chip → ese hashtag pasa a ser el filtro (delegación: un solo listener para todos)
document.getElementById("panel-stats").addEventListener("click", function (evento) {
  const chip = evento.target.closest("[data-hashtag]");
  if (!chip) return;
  state.filtro = chip.dataset.hashtag;
  document.getElementById("buscador").value = state.filtro;
  render();
});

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

// El formulario vive plegado: se abre con "+ Nueva" o "Editar" y se cierra al guardar o cancelar
const panelForm = document.getElementById("panel-form");

function abrirFormulario() {
  panelForm.classList.remove("hidden");
  inputTitulo.focus();
}

function cerrarFormulario() {
  form.reset();
  mostrarErrorForm("");
  [inputTitulo, inputMensaje].forEach(input => marcarError(input, false));
  state.editandoId = null;
  modoEdicion(false);
  panelForm.classList.add("hidden");
}

document.getElementById("btn-nueva").addEventListener("click", function () {
  cerrarFormulario();          // por si estaba editando otra
  abrirFormulario();
});

function cargarEnFormulario(id) {
  const plantilla = state.plantillas.find(plantilla => plantilla.id === id);
  inputTitulo.value = plantilla.titulo;
  inputMensaje.value = plantilla.mensaje;
  inputHashtag.value = plantilla.hashtag;
  state.editandoId = id;          // recordamos que estamos editando, no creando
  modoEdicion(true);
  abrirFormulario();
  panelForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function modoEdicion(activo) {
  btnGuardar.textContent = activo ? "Guardar cambios" : "Agregar plantilla";
  document.getElementById("titulo-form").textContent = activo ? "Editar plantilla" : "Nueva plantilla";
}

lista.addEventListener("click", function (evento) {
  const id = evento.target.dataset.id;                        // lee el data-id
  if (evento.target.classList.contains("btn-eliminar")) return eliminarPlantilla(id);
  if (evento.target.classList.contains("btn-editar"))   return cargarEnFormulario(id);
  const fila = evento.target.closest("li[data-id]");          // clic en cualquier otra parte de la fila
  if (fila) elegirPlantilla(fila.dataset.id, true);
});

// Pone una plantilla en el panel "Usar" y redibuja para marcarla en la lista
function elegirPlantilla(id, llevarAlPanel = false) {
  selector.value = id;
  render();
  if (llevarAlPanel && innerWidth < 1024) {                   // en celular el panel está abajo: baja hasta él
    document.getElementById("generador").scrollIntoView({ behavior: "smooth" });
  }
}

btnCancelar.addEventListener("click", cerrarFormulario);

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

  let idGuardada = state.editandoId;
  if (state.editandoId) {
    state.plantillas = state.plantillas.map(plantilla =>     // actualiza solo esa, sin mutar
      plantilla.id === state.editandoId ? { ...plantilla, titulo: tituloTexto, mensaje: mensajeTexto, hashtag: normalizarHashtag(inputHashtag.value), editadaEl: new Date() } : plantilla
    );
  } else {
    agregarPlantilla(tituloTexto, mensajeTexto, normalizarHashtag(inputHashtag.value));
    idGuardada = state.plantillas.at(-1).id;                 // la recién creada es la última del array
  }
  cerrarFormulario();
  render();
  elegirPlantilla(idGuardada);                                // queda lista en el panel "Usar"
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
    ? `<p class="text-[13px] text-muted">${plantilla ? "Esta plantilla no tiene datos por completar." : "Crea o elige una plantilla."}</p>`
    : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${variables.map(variable => `
          <label class="grid gap-1 min-w-0">
            <span class="text-[12px] text-muted">${escaparHTML(etiqueta(variable))}</span>
            <input type="text" data-variable="${escaparHTML(variable)}" value="${escaparHTML(state.valores[variable] ?? "")}"
                   placeholder="${escaparHTML(etiqueta(variable))}" autocomplete="off"
                   class="w-full min-w-0 px-3 py-2 rounded-lg border border-line text-[14px] placeholder:text-label outline-none focus:border-ink transition">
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
    salida.textContent = "Aquí verás el mensaje listo para enviar.";
    contador.textContent = "";
    return;
  }
  mensajeActual = generarMensajeFinal(plantilla, state.valores);
  // innerHTML para mostrar *negritas* y resaltar en ámbar lo que falta
  salida.innerHTML = resaltarVariables(
    formatoWhatsApp(escaparHTML(mensajeActual)),
    "font-mono text-[13px] text-accent underline decoration-dotted underline-offset-2"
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

selector.addEventListener("change", () => render());   // redibuja para marcar la elegida en la lista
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
