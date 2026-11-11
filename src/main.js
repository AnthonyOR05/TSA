// ============================================================
// main.js - Conecta la página con el intérprete
// ============================================================

// ---------- Elementos de la página ----------
const input_archivo = document.getElementById("input-archivo");
const cargartxt = document.getElementById("cargartxt");
const analizar = document.getElementById("analizar");
const texto_session = document.getElementById("texto-session");
const reporteTexto = document.getElementById("reporte-texto");
const panelReporte = document.getElementById("panel-reporte");
const reportePdf = document.getElementById("reporte-pdf");
const hojaImpresion = document.getElementById("hoja-impresion");
const mensaje = document.getElementById("mensaje");
const menuItems = document.querySelectorAll(".nav-item");

const metaPaciente = document.getElementById("meta-paciente");
const metaTerapeuta = document.getElementById("meta-terapeuta");
const metaFecha = document.getElementById("meta-fecha");
const metaSesion = document.getElementById("meta-sesion");

// Vista del historial
const vistaInicio = document.getElementById("vista-inicio");
const vistaHistorial = document.getElementById("vista-historial");
const vistaPacientes = document.getElementById("vista-pacientes");
const filtroPacientes = document.getElementById("filtro-pacientes");
const listaPacientes = document.getElementById("lista-pacientes");
const detallePaciente = document.getElementById("detalle-paciente");
const vistaAyuda = document.getElementById("vista-ayuda");
const mensajeHistorial = document.getElementById("mensaje-historial");
const listaHistorial = document.getElementById("lista-historial");
const filtroPaciente = document.getElementById("filtro-paciente");
const btnExportarHistorial = document.getElementById("exportar-historial");
const btnImportarHistorial = document.getElementById("importar-historial");
const btnVaciarHistorial = document.getElementById("vaciar-historial");
const inputImportar = document.getElementById("input-importar");

// Campos de la información de la sesión (todos son obligatorios)
const campos = [
  { input: metaPaciente, nombre: "Paciente" },
  { input: metaTerapeuta, nombre: "Terapeuta" },
  { input: metaFecha, nombre: "Fecha" },
  { input: metaSesion, nombre: "Sesión #" },
];

// ---------- Estado ----------
let contenido = "";          // texto del archivo cargado
let ultimoReporte = "";      // texto del último reporte generado
let ultimosMetadatos = null; // datos de la sesión del último análisis
let ultimasMetricas = null;  // métricas del último análisis
const tituloOriginal = document.title;

// La fecha empieza en el día de hoy (hora local)
metaFecha.value = new Date().toLocaleDateString("en-CA");

// ---------- Avisos y errores (siempre arriba) ----------

// texto: un mensaje (string) o varios (arreglo de strings)
// tipo: "ok" para un aviso verde; cualquier otro valor es un error rojo
// caja: dónde mostrarlo (por defecto, la vista de Inicio)
function mostrarMensaje(texto, titulo, tipo, caja) {
  const destino = caja || mensaje;
  destino.textContent = "";
  destino.className = "mensaje" + (tipo === "ok" ? " ok" : "");

  if (Array.isArray(texto) && (texto.length > 1 || titulo)) {
    if (titulo) destino.appendChild(document.createTextNode(titulo));
    const lista = document.createElement("ul");
    texto.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      lista.appendChild(li);
    });
    destino.appendChild(lista);
  } else {
    destino.textContent = Array.isArray(texto) ? texto[0] : texto;
  }

  destino.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function ocultarMensaje(caja) {
  const destino = caja || mensaje;
  destino.hidden = true;
  destino.textContent = "";
}

function limpiarResultados() {
  reporteTexto.textContent = "";
  panelReporte.textContent = "";
  panelReporte.hidden = true;
  reportePdf.disabled = true;
  ultimoReporte = "";
  ultimosMetadatos = null;
  ultimasMetricas = null;
}

// ---------- Cambio de vista (menú lateral) ----------

function mostrarVista(nombre) {
  vistaInicio.hidden = nombre !== "inicio";
  vistaHistorial.hidden = nombre !== "historial";
  vistaPacientes.hidden = nombre !== "pacientes";
  vistaAyuda.hidden = nombre !== "ayuda";
  menuItems.forEach((i) => i.classList.toggle("active", i.dataset.vista === nombre));

  if (nombre === "historial") {
    ocultarMensaje(mensajeHistorial);
    renderHistorial();
  }
  if (nombre === "pacientes") {
    renderPacientes();
  }
  window.scrollTo({ top: 0 });
}

menuItems.forEach((item) => {
  if (item.disabled) return; // las opciones "Próximamente" no hacen nada
  item.addEventListener("click", () => mostrarVista(item.dataset.vista));
});

// ---------- Validación de la información de la sesión ----------

// Marca en rojo los campos vacíos y devuelve sus nombres
function camposFaltantes() {
  const faltan = [];
  campos.forEach(({ input, nombre }) => {
    const vacio = input.value.trim() === "";
    input.classList.toggle("invalido", vacio);
    if (vacio) faltan.push(nombre);
  });
  return faltan;
}

// Al escribir en un campo, se le quita la marca roja
campos.forEach(({ input }) => {
  input.addEventListener("input", () => input.classList.remove("invalido"));
});

// ---------- Cargar archivo ----------
cargartxt.addEventListener("click", () => {
  mostrarVista("inicio");
  input_archivo.click(); // dispara el input oculto
});

input_archivo.addEventListener("change", async () => {
  const archivo = input_archivo.files[0];
  if (!archivo) return; // por si cancelaron

  contenido = await archivo.text();
  texto_session.textContent = contenido;
  input_archivo.value = ""; // permite volver a cargar el mismo archivo
  ocultarMensaje();
  limpiarResultados();
});

// ---------- Analizar ----------
analizar.addEventListener("click", () => {
  mostrarVista("inicio");

  // 0. No se analiza sin archivo ni sin los datos de la sesión
  const problemas = [];
  if (contenido === "") problemas.push("Primero carga un archivo.");

  const faltan = camposFaltantes();
  if (faltan.length > 0) {
    problemas.push(`Completa la información de la sesión: ${faltan.join(", ")}.`);
  }

  if (problemas.length > 0) {
    mostrarMensaje(problemas);
    return;
  }

  ocultarMensaje();
  limpiarResultados();

  // 1. Léxico y sintáctico
  const lex = tokenizar(contenido);
  const sint = parsear(lex.tokens);

  // 2. Si hay errores, mostrarlos arriba y no seguir
  const errores = [...lex.errores, ...sint.errores].sort(
    (a, b) => a.linea - b.linea || a.columna - b.columna
  );
  if (errores.length > 0) {
    mostrarMensaje(
      errores.map((e) => `${e.codigo} (línea ${e.linea}, columna ${e.columna}): ${e.mensaje}`),
      `Se encontraron ${errores.length} error(es) en el archivo:`
    );
    return;
  }

  // 3. Semántico
  const sem = interpretar(sint.turnos);
  if (sem.errores.length > 0) {
    mostrarMensaje(sem.errores[0].mensaje);
    return;
  }

  // 4. Métricas y reporte
  const metadatos = {
    paciente: metaPaciente.value.trim(),
    terapeuta: metaTerapeuta.value.trim(),
    fecha: metaFecha.value,
    sesion: metaSesion.value.trim(),
  };
  const metricas = calcularMetricas(sem.turnos, sem.advertencias, metadatos);
  ultimoReporte = generarTextoReporte(metricas);

  // 5. Mostrar: reporte en texto (tarjeta derecha) y gráficas abajo
  reporteTexto.textContent = ultimoReporte;
  renderReporte(panelReporte, metricas);
  panelReporte.hidden = false;
  ultimosMetadatos = metadatos;
  ultimasMetricas = metricas;
  reportePdf.disabled = false;

  // El análisis terminó correctamente: guardar la sesión automáticamente.
  guardarSesionAutomatica();
});

// ---------- Exportar el reporte (PDF) ----------
// Se usa la impresión del navegador con un diseño para papel (ver @media print
// en style.css). En el cuadro de impresión se elige "Guardar como PDF".

// Antes de imprimir (botón o Ctrl+P): llena el encabezado y pone el nombre del archivo
function prepararImpresion() {
  const hayReporte = ultimoReporte !== "" && ultimosMetadatos !== null;
  hojaImpresion.hidden = !hayReporte;
  if (!hayReporte) return;

  const m = ultimosMetadatos;
  document.getElementById("imp-paciente").textContent = m.paciente;
  document.getElementById("imp-terapeuta").textContent = m.terapeuta;
  document.getElementById("imp-fecha").textContent = m.fecha;
  document.getElementById("imp-sesion").textContent = m.sesion;
  document.getElementById("imp-generado").textContent = new Date().toLocaleString("es-MX");

  // El navegador usa el título de la página como nombre sugerido del PDF
  const limpio = (t) => t.replace(/[^\wáéíóúñÁÉÍÓÚÑ-]+/g, "_");
  document.title = `Reporte_sesion_${limpio(m.sesion)}_${limpio(m.paciente)}`;
}

window.addEventListener("beforeprint", prepararImpresion);
window.addEventListener("afterprint", () => {
  document.title = tituloOriginal;
  hojaImpresion.hidden = true;
});

reportePdf.addEventListener("click", () => {
  if (ultimoReporte === "") return;
  window.print();
});

// ============================================================
// Historial de sesiones (las funciones de datos están en history.js)
// ============================================================

// ---------- Guardar automáticamente la sesión actual ----------
function guardarSesionAutomatica() {
  if (ultimasMetricas === null || ultimosMetadatos === null || ultimoReporte === "") return;

  const registro = crearRegistro(ultimosMetadatos, ultimasMetricas, ultimoReporte);

  // La clave actual identifica una sesión por paciente + número de sesión.
  // Si ya existe, se solicita confirmación antes de reemplazarla.
  if (
    historialExiste(registro) &&
    !confirm(
      `Ya hay guardada la sesión ${registro.metadatos.sesion} del paciente ` +
        `${registro.metadatos.paciente}. ¿Quieres reemplazarla con este análisis?`
    )
  ) {
    mostrarMensaje(
      "El análisis terminó, pero no se modificó el historial porque ya existía esa sesión.",
      undefined,
      "ok"
    );
    return;
  }

  try {
    const que = historialGuardar(registro);

    // Mantener actualizadas las vistas si se visitan después.
    renderPacientes();

    mostrarMensaje(
      que === "reemplazada"
        ? "Análisis completado. La sesión existente se actualizó automáticamente en el historial."
        : "Análisis completado. La sesión se guardó automáticamente en el historial.",
      undefined,
      "ok"
    );
  } catch (e) {
    mostrarMensaje(
      "El análisis terminó, pero no se pudo guardar automáticamente. " +
        "El navegador pudo bloquear el almacenamiento o este pudo estar lleno. " +
        "Exporta un respaldo y libera espacio."
    );
  }
}

// ---------- Mostrar la lista ----------
function renderHistorial() {
  const filtro = filtroPaciente.value.trim().toLowerCase();
  const lista = historialLeer()
    .filter((r) => r.metadatos.paciente.toLowerCase().includes(filtro))
    .sort(
      (a, b) =>
        b.metadatos.fecha.localeCompare(a.metadatos.fecha) ||
        Number(b.metadatos.sesion) - Number(a.metadatos.sesion)
    );

  listaHistorial.textContent = "";

  if (lista.length === 0) {
    listaHistorial.appendChild(
      el("p", "nota", filtro ? "Ninguna sesión coincide con el filtro." : "Aún no hay sesiones guardadas.")
    );
    return;
  }

  const tabla = document.createElement("table");
  const cabecera = tabla.createTHead().insertRow();
  ["Fecha", "Paciente", "Terapeuta", "Sesión", "Alianza", "Intensidad", "Acciones"].forEach((h) =>
    cabecera.appendChild(el("th", null, h))
  );

  const cuerpo = tabla.createTBody();
  lista.forEach((r) => {
    const i = r.metricas.intensidad;
    const fila = cuerpo.insertRow();
    [
      r.metadatos.fecha,
      r.metadatos.paciente,
      r.metadatos.terapeuta,
      "#" + r.metadatos.sesion,
      r.metricas.alianza,
      i.inicial === null
        ? "-"
        : i.serie.length < 2
        ? `${i.inicial} (un solo turno)`
        : `${i.inicial} → ${i.final} (${i.tendencia})`,
    ].forEach((dato) => {
      fila.insertCell().textContent = dato;
    });

    const celda = fila.insertCell();
    const abrir = el("button", "chico", "Abrir");
    abrir.addEventListener("click", () => abrirRegistro(r));
    const borrar = el("button", "chico peligro", "Borrar");
    borrar.addEventListener("click", () => borrarRegistro(r));
    celda.appendChild(abrir);
    celda.appendChild(borrar);
  });
  listaHistorial.appendChild(tabla);
  listaHistorial.appendChild(el("p", "nota", `${lista.length} sesión(es) mostrada(s).`));
}

filtroPaciente.addEventListener("input", renderHistorial);


// ============================================================
// Pacientes: vista agrupada derivada del mismo historial
// ============================================================

function renderPacientes() {
  const filtro = filtroPacientes.value.trim().toLocaleLowerCase("es-MX");
  const pacientes = historialAgruparPorPaciente().filter((p) =>
    p.paciente.toLocaleLowerCase("es-MX").includes(filtro)
  );

  listaPacientes.textContent = "";
  detallePaciente.textContent = "";

  if (pacientes.length === 0) {
    listaPacientes.appendChild(
      el("p", "nota", filtro
        ? "Ningún paciente coincide con la búsqueda."
        : "Aún no hay pacientes. Guarda una sesión para que aparezca aquí.")
    );
    return;
  }

  const tabla = document.createElement("table");
  const cabecera = tabla.createTHead().insertRow();
  ["Paciente", "Sesiones", "Última sesión", "Acciones"].forEach((h) =>
    cabecera.appendChild(el("th", null, h))
  );

  const cuerpo = tabla.createTBody();
  pacientes.forEach((p) => {
    const fila = cuerpo.insertRow();
    fila.insertCell().textContent = p.paciente;
    fila.insertCell().textContent = String(p.sesiones.length);
    fila.insertCell().textContent = p.ultimaFecha || "-";
    const celda = fila.insertCell();
    const ver = el("button", "chico", "Ver sesiones");
    ver.addEventListener("click", () => renderDetallePaciente(p));
    celda.appendChild(ver);
  });

  listaPacientes.appendChild(tabla);
  listaPacientes.appendChild(
    el("p", "nota", `${pacientes.length} paciente(s) encontrado(s).`)
  );
}

function renderDetallePaciente(paciente) {
  detallePaciente.textContent = "";

  const encabezado = document.createElement("div");
  encabezado.className = "encabezado-paciente";
  encabezado.appendChild(el("h3", null, `Paciente: ${paciente.paciente}`));
  encabezado.appendChild(
    el("p", "nota", `${paciente.sesiones.length} sesión(es) guardada(s).`)
  );
  detallePaciente.appendChild(encabezado);

  const tabla = document.createElement("table");
  const cabecera = tabla.createTHead().insertRow();
  ["Fecha", "Terapeuta", "Sesión", "Alianza", "Intensidad", "Acción"].forEach((h) =>
    cabecera.appendChild(el("th", null, h))
  );

  const cuerpo = tabla.createTBody();
  paciente.sesiones
    .slice()
    .sort((a, b) =>
      b.metadatos.fecha.localeCompare(a.metadatos.fecha) ||
      Number(b.metadatos.sesion) - Number(a.metadatos.sesion)
    )
    .forEach((r) => {
      const i = r.metricas.intensidad;
      const fila = cuerpo.insertRow();
      [
        r.metadatos.fecha,
        r.metadatos.terapeuta,
        "#" + r.metadatos.sesion,
        r.metricas.alianza,
        i.inicial === null
          ? "-"
          : i.serie.length < 2
            ? `${i.inicial} (un solo turno)`
            : `${i.inicial} → ${i.final} (${i.tendencia})`,
      ].forEach((dato) => (fila.insertCell().textContent = dato));

      const celda = fila.insertCell();
      const abrir = el("button", "chico", "Abrir reporte");
      abrir.addEventListener("click", () => abrirRegistro(r));
      celda.appendChild(abrir);
    });

  detallePaciente.appendChild(tabla);
  const cerrar = el("button", "chico", "Cerrar detalle");
  cerrar.addEventListener("click", () => (detallePaciente.textContent = ""));
  detallePaciente.appendChild(cerrar);
}

filtroPacientes.addEventListener("input", renderPacientes);

// ---------- Abrir una sesión guardada ----------
function abrirRegistro(r) {
  mostrarVista("inicio");
  limpiarResultados();
  try {
    metaPaciente.value = r.metadatos.paciente;
    metaTerapeuta.value = r.metadatos.terapeuta;
    metaFecha.value = r.metadatos.fecha;
    metaSesion.value = r.metadatos.sesion;
    campos.forEach(({ input }) => input.classList.remove("invalido"));

    // La conversación no se guarda: se explica en la tarjeta de la izquierda
    contenido = "";
    texto_session.textContent =
      "Esta sesión viene del historial. La conversación no se guarda; " +
      "aquí se muestra solo el reporte.";

    reporteTexto.textContent = r.textoReporte;
    renderReporte(panelReporte, r.metricas);
    panelReporte.hidden = false;

    ultimoReporte = r.textoReporte;
    ultimosMetadatos = { ...r.metadatos };
    ultimasMetricas = r.metricas;
    reportePdf.disabled = false; // se puede volver a exportar a PDF

    mostrarMensaje(
      `Mostrando la sesión ${r.metadatos.sesion} de ${r.metadatos.paciente}, guardada en el historial.`,
      undefined,
      "ok"
    );
  } catch (e) {
    limpiarResultados();
    mostrarMensaje("No se pudo mostrar la sesión: el registro guardado está dañado.");
  }
}

// ---------- Borrar ----------
function borrarRegistro(r) {
  if (!confirm(`¿Borrar la sesión ${r.metadatos.sesion} del paciente ${r.metadatos.paciente}?`)) return;
  try {
    historialBorrar(r.id);
    renderHistorial();
    renderPacientes();
    mostrarMensaje("Sesión borrada del historial.", undefined, "ok", mensajeHistorial);
  } catch (e) {
    mostrarMensaje("No se pudo borrar.", undefined, "error", mensajeHistorial);
  }
}

btnVaciarHistorial.addEventListener("click", () => {
  if (historialLeer().length === 0) {
    mostrarMensaje("No hay nada que borrar.", undefined, "error", mensajeHistorial);
    return;
  }
  if (!confirm("¿Borrar TODO el historial? Esta acción no se puede deshacer.")) return;
  historialVaciar();
  renderHistorial();
  renderPacientes();
  mostrarMensaje("Historial borrado.", undefined, "ok", mensajeHistorial);
});

// ---------- Respaldo: exportar e importar ----------
btnExportarHistorial.addEventListener("click", () => {
  if (historialLeer().length === 0) {
    mostrarMensaje("No hay sesiones para exportar.", undefined, "error", mensajeHistorial);
    return;
  }
  const blob = new Blob([historialExportarJSON()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `tsa-historial-${new Date().toLocaleDateString("en-CA")}.json`;
  enlace.click();
  URL.revokeObjectURL(url);
});

btnImportarHistorial.addEventListener("click", () => inputImportar.click());

inputImportar.addEventListener("change", async () => {
  const archivo = inputImportar.files[0];
  if (!archivo) return;

  try {
    const r = historialImportarJSON(await archivo.text());
    renderHistorial();
    renderPacientes();
    mostrarMensaje(
      `Importación terminada: ${r.nuevas} nueva(s), ${r.actualizadas} actualizada(s), ${r.omitidas} omitida(s).`,
      undefined,
      "ok",
      mensajeHistorial
    );
  } catch (e) {
    mostrarMensaje("No se pudo importar: " + e.message, undefined, "error", mensajeHistorial);
  }
  inputImportar.value = "";
});