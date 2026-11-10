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
const reporte = document.getElementById("reporte"); // botón exportar
const mensaje = document.getElementById("mensaje");
const menuItems = document.querySelectorAll(".nav-item");

const metaPaciente = document.getElementById("meta-paciente");
const metaTerapeuta = document.getElementById("meta-terapeuta");
const metaFecha = document.getElementById("meta-fecha");
const metaSesion = document.getElementById("meta-sesion");

// Campos de la información de la sesión (todos son obligatorios)
const campos = [
  { input: metaPaciente, nombre: "Paciente" },
  { input: metaTerapeuta, nombre: "Terapeuta" },
  { input: metaFecha, nombre: "Fecha" },
  { input: metaSesion, nombre: "Sesión #" },
];

// ---------- Estado ----------
let contenido = "";      // texto del archivo cargado
let ultimoReporte = "";  // texto del último reporte (para exportar)

// La fecha empieza en el día de hoy (hora local)
metaFecha.value = new Date().toLocaleDateString("en-CA");

// ---------- Avisos y errores (siempre arriba) ----------

// texto: un mensaje (string) o varios (arreglo de strings)
function mostrarMensaje(texto, titulo) {
  mensaje.textContent = "";

  if (Array.isArray(texto) && (texto.length > 1 || titulo)) {
    if (titulo) mensaje.appendChild(document.createTextNode(titulo));
    const lista = document.createElement("ul");
    texto.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      lista.appendChild(li);
    });
    mensaje.appendChild(lista);
  } else {
    mensaje.textContent = Array.isArray(texto) ? texto[0] : texto;
  }

  mensaje.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function ocultarMensaje() {
  mensaje.hidden = true;
  mensaje.textContent = "";
}

function limpiarResultados() {
  reporteTexto.textContent = "";
  panelReporte.textContent = "";
  panelReporte.hidden = true;
  reporte.disabled = true;
  ultimoReporte = "";
}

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

  // 5. Mostrar: reporte en texto (tarjeta derecha) y tablas abajo
  reporteTexto.textContent = ultimoReporte;
  renderReporte(panelReporte, metricas);
  panelReporte.hidden = false;
  reporte.disabled = false;
});

// ---------- Exportar el reporte (.txt) ----------
reporte.addEventListener("click", () => {
  if (ultimoReporte === "") return;

  const blob = new Blob([ultimoReporte], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `reporte-sesion-${metaSesion.value.trim()}.txt`;
  enlace.click();
  URL.revokeObjectURL(url);
});

// ---------- Menú lateral ----------
menuItems.forEach((item) => {
  item.addEventListener("click", () => {
    menuItems.forEach((i) => i.classList.remove("active"));
    item.classList.add("active");
  });
});