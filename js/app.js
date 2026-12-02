// Arranque: solo importa y arranca
import { state } from "./state.js";
import { cargar, contarApertura, CLAVE_FILTRO } from "./storage.js";
import { render } from "./ui.js";

state.plantillas = cargar();
state.filtro = localStorage.getItem(CLAVE_FILTRO) ?? "";      // recupera el filtro (o vacío)
document.getElementById("buscador").value = state.filtro;     // muéstralo en el input
document.getElementById("aperturas").textContent = `Abriste la app ${contarApertura()} vez/veces`;
render();
window.appLista = true;   // avisa al script de index.html que todo cargó bien
