// ===== HU1: Estado central =====
const state = { plantillas: [] };          // ← la única fuente de verdad

function agregarPlantilla(titulo, mensaje, hashtag) {
  const nueva = new Template(titulo, mensaje, hashtag);
  state.plantillas.push(nueva);   // agrega la nueva plantilla al estado
}

// ===== HU2: estado → render =====
const lista = document.getElementById("listaPlantillas");

// Lab 14 · HU4: qué plantillas mostrar según el filtro (dato derivado)
function plantillasVisibles() {
  const filtroTexto = (state.filtro ?? "").toLowerCase();
  if (filtroTexto === "") return state.plantillas;
  return state.plantillas.filter(plantilla => plantilla.hashtag.toLowerCase().includes(filtroTexto));
}

// Logro 2: recorta mensajes largos para que la rejilla quede pareja
function recortar(texto, maximo) {
  return texto.length > maximo ? texto.slice(0, maximo) + "…" : texto;
}

function render() {
  const visibles = plantillasVisibles();
  lista.innerHTML = "";                       // 1. limpia lo anterior

  if (visibles.length === 0) {                // Lab 16 · HU2: estado vacío amigable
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
          <strong class="text-slate-800">${plantilla.titulo}</strong>
          <span class="text-xs text-slate-400 shrink-0">${fechaTexto}</span>
        </div>
        <p class="text-sm text-slate-600 mt-1">${recortar(plantilla.mensaje, 60)}</p>
        <div class="flex items-center justify-between mt-2">
          <span class="inline-block text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">${plantilla.hashtag}</span>
          <span class="text-xs text-slate-400">${plantilla.mensaje.length} caracteres</span>
        </div>
        ${plantilla.editadaEl ? `<p class="text-xs text-slate-400 mt-1">✏️ Editada el ${new Date(plantilla.editadaEl).toLocaleDateString("es-PE")}</p>` : ""}
        <div class="flex gap-2 mt-3 pt-2 border-t border-slate-100">
          <button class="btn-editar text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-600 hover:bg-blue-100 transition" data-id="${plantilla.id}">Editar</button>
          <button class="btn-eliminar text-xs px-2.5 py-1 rounded-md bg-red-50 text-red-600 hover:bg-red-100 transition" data-id="${plantilla.id}">Eliminar</button>
        </div>`;
      lista.appendChild(li);                     // 2. agrega un nodo por dato
    });
  }

  renderSelector();                            // el <select> del generador siempre al día
  renderStats();                               // las estadísticas nunca quedan desactualizadas
  guardar();                                   // ← el estado ya cambió, persístelo
}

// ===== Lab 14 · HU1: eliminar con delegación de eventos =====
// ===== Lab 16 · HU1: modal de confirmación propio =====
const modal = document.getElementById("modal");
let accionPendiente = null;     // qué ejecutar si el usuario acepta

function pedirConfirmacion(mensaje, accion) {
  document.getElementById("modal-texto").textContent = mensaje;
  accionPendiente = accion;
  modal.classList.remove("hidden");     // mostrar
}

document.getElementById("modal-cancelar").addEventListener("click", function () {
  modal.classList.add("hidden");        // ocultar, sin hacer nada
  accionPendiente = null;
});

document.getElementById("modal-confirmar").addEventListener("click", function () {
  if (accionPendiente) accionPendiente();   // ejecuta la acción guardada
  modal.classList.add("hidden");
  accionPendiente = null;
});

function eliminarPlantilla(id) {
  pedirConfirmacion("¿Eliminar esta plantilla?", function () {
    state.plantillas = state.plantillas.filter(plantilla => plantilla.id !== id);  // sin mutar: filtra
    render();
  });
}

// ===== Lab 14 · HU2: editar (mismo listener de la lista) =====
lista.addEventListener("click", function (evento) {
  const id = evento.target.dataset.id;                        // lee el data-id
  if (evento.target.classList.contains("btn-eliminar")) eliminarPlantilla(id);
  if (evento.target.classList.contains("btn-editar"))   cargarEnFormulario(id);
});

function cargarEnFormulario(id) {
  const plantilla = state.plantillas.find(plantilla => plantilla.id === id);
  titulo.value = plantilla.titulo;
  mensaje.value = plantilla.mensaje;
  hashtag.value = plantilla.hashtag;
  state.editandoId = id;          // recordamos que estamos editando, no creando
  modoEdicion(true);
}

// Logro 1: cancelar edición
const btnGuardar = document.getElementById("btn-guardar");
const btnCancelar = document.getElementById("btn-cancelar");

function modoEdicion(activo) {
  btnGuardar.textContent = activo ? "Guardar cambios" : "Agregar plantilla";
  btnCancelar.classList.toggle("hidden", !activo);
}

btnCancelar.addEventListener("click", function () {
  form.reset();
  state.editandoId = null;
  modoEdicion(false);
});

// ===== Lab 14 · HU3: estadísticas con una función pura =====
function contarPorHashtag(plantillas) {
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

// Logro 2: el hashtag con más plantillas (usa el resultado de contarPorHashtag)
function hashtagMasUsado(conteo) {
  let ganador = null;
  for (const [hashtag, cantidad] of Object.entries(conteo)) {
    if (ganador === null || cantidad > conteo[ganador]) ganador = hashtag;
  }
  return ganador;
}

function renderStats() {
  const total = state.plantillas.length;
  const porTag = contarPorHashtag(state.plantillas);
  const etiquetas = Object.entries(porTag)
    .map(([hashtag, cantidad]) =>
      `<span class="text-xs bg-white border border-slate-200 px-2 py-0.5 rounded-full">${hashtag} · ${cantidad}</span>`)
    .join("");
  const top = hashtagMasUsado(porTag);
  document.getElementById("panel-stats").innerHTML = `
    <div class="flex items-center gap-2 flex-wrap">
      <span class="text-sm font-semibold text-slate-700">${total} plantilla(s)</span>
      ${etiquetas}
    </div>
    ${top ? `<p class="text-xs text-slate-500 mt-2">🏆 Más usado: <strong>${top}</strong></p>` : ""}`;
}

// ===== Lab 14 · HU4: filtrar por hashtag =====
document.getElementById("buscador").addEventListener("input", function (evento) {
  state.filtro = evento.target.value;   // el filtro vive en el estado
  render();                             // mismo render, datos distintos
});

// ===== HU3: limpiar y normalizar texto =====
function normalizarHashtag(texto) {
  const limpio = texto.trim().toLowerCase();           // sin espacios, en minúscula
  return limpio.startsWith("#") ? limpio : "#" + limpio; // asegura el #
}

const form = document.getElementById("form-plantilla");

form.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const tituloTexto = titulo.value.trim();
  const mensajeTexto = mensaje.value.trim();

  if (tituloTexto.length === 0 || mensajeTexto.length === 0) {              // validación
    alert("Título y mensaje son obligatorios");
    return;
  }
  if (state.editandoId) {
    state.plantillas = state.plantillas.map(plantilla =>     // actualiza solo esa, sin mutar
      plantilla.id === state.editandoId ? { ...plantilla, titulo: tituloTexto, mensaje: mensajeTexto, hashtag: normalizarHashtag(hashtag.value), editadaEl: new Date() } : plantilla
    );
    state.editandoId = null;
    modoEdicion(false);
  } else {
    agregarPlantilla(tituloTexto, mensajeTexto, normalizarHashtag(hashtag.value));
  }
  render();
  form.reset();
});

// ===== HU4: generador de mensaje =====
function generarMensajeFinal(plantilla, valorNombre, valorProducto = "") {
  return plantilla.mensaje
    .replaceAll("{nombre}", valorNombre)
    .replaceAll("{producto}", valorProducto);   // Logro 3: más variables encadenando replaceAll
}

const selector = document.getElementById("selector");

function renderSelector() {
  selector.innerHTML = state.plantillas
    .map((plantilla, indice) => `<option value="${indice}">${plantilla.titulo}</option>`)   // value = posición en el array
    .join("");
}

const salida = document.getElementById("mensaje-final");

document.getElementById("btn-generar").addEventListener("click", function () {
  const plantilla = state.plantillas[Number(selector.value)];   // la elegida en el select
  if (!plantilla) {                                             // aún no hay plantillas
    salida.textContent = "Primero crea una plantilla.";
    return;
  }
  const nombre = document.getElementById("valorNombre").value.trim();
  const producto = document.getElementById("valorProducto").value.trim();
  salida.textContent = generarMensajeFinal(plantilla, nombre, producto);
});

document.getElementById("btn-copiar").addEventListener("click", function () {
  navigator.clipboard.writeText(salida.textContent);
});

// ===== Lab 15 · HU4: vaciar la colección =====
const btnVaciar = document.getElementById("btn-vaciar");
btnVaciar.addEventListener("click", function () {
  pedirConfirmacion("Esto borrará TODAS tus plantillas. ¿Continuar?", function () {
    state.plantillas = [];
    render();     // render → guardar(); como queda vacío, guardar() borra la clave
  });
});

// Logro 1: exportar a la consola
document.getElementById("btn-exportar").addEventListener("click", exportar);

// ===== Lab 15 · HU2: al arrancar, recupera lo guardado =====
state.plantillas = cargar();
state.filtro = localStorage.getItem(CLAVE_FILTRO) ?? "";     // Lab 15 · HU5: recupera el filtro (o vacío)
document.getElementById("buscador").value = state.filtro;    // muéstralo en el input
document.getElementById("aperturas").textContent = `Abriste la app ${contarApertura()} vez/veces`;   // Logro 2
render();
