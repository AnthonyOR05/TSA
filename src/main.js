// ============================================================
// main.js - Conecta la página con el intérprete
// ============================================================

// ---------- Elementos de la página ----------
const input_archivo = document.getElementById("input-archivo");
const cargartxt = document.getElementById("cargartxt");
const analizar = document.getElementById("analizar");
const texto_session = document.getElementById("texto-session");
const resultados = document.getElementById("resultados");
const panelReporte = document.getElementById("panel-reporte");
const reporte = document.getElementById("reporte");
const mensaje = document.getElementById("mensaje");
const menuItems = document.querySelectorAll(".nav-item");

const metaPaciente = document.getElementById("meta-paciente");
const metaTerapeuta = document.getElementById("meta-terapeuta");
const metaFecha = document.getElementById("meta-fecha");
const metaSesion = document.getElementById("meta-sesion");

// ---------- Estado ----------
let contenido = "";        // texto del archivo cargado
let ultimoReporte = "";    // texto del último reporte generado (para exportar)

// La fecha empieza en el día de hoy (hora local)
metaFecha.value = new Date().toLocaleDateString("en-CA");

// ---------- Utilidades ----------
function mostrarMensaje(texto) {
  mensaje.textContent = texto;
  mensaje.hidden = false;
}

function limpiarResultados() {
  resultados.textContent = "";
  panelReporte.textContent = "";
  panelReporte.hidden = true;
  reporte.disabled = true;
  ultimoReporte = "";
}

function mostrarErrores(errores) {
  const lista = document.createElement("ul");
  errores.forEach((e) => {
    const li = document.createElement("li");
    li.textContent = `${e.codigo} (línea ${e.linea}, columna ${e.columna}): ${e.mensaje}`;
    lista.appendChild(li);
  });
  resultados.appendChild(lista);
}

// ---------- Cargar archivo ----------
cargartxt.addEventListener("click", () => {
  input_archivo.click(); // dispara el input oculto
});

input_archivo.addEventListener("change", async () => {
  const archivo = input_archivo.files[0];
  if (!archivo) return; // por si cancelaron

  contenido = await archivo.text();
  texto_session.textContent = contenido;
  mensaje.hidden = true;
  limpiarResultados();
});

// ---------- Analizar ----------
analizar.addEventListener("click", () => {
  if (contenido === "") {
    mostrarMensaje("Primero carga un archivo.");
    return;
  }

  mensaje.hidden = true;
  limpiarResultados();

  // 1. Léxico y sintáctico
  const lex = tokenizar(contenido);
  const sint = parsear(lex.tokens);

  // 2. Si hay errores, mostrarlos y no seguir
  const errores = [...lex.errores, ...sint.errores].sort(
    (a, b) => a.linea - b.linea || a.columna - b.columna
  );
  if (errores.length > 0) {
    mostrarErrores(errores);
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

  // 5. Mostrar: reporte visual abajo, detalle por turno en la tarjeta derecha
  renderReporte(panelReporte, metricas, ultimoReporte);
  panelReporte.hidden = false;
  reporte.disabled = false;
});

// ---------- Exportar el reporte (.txt) ----------
reporte.addEventListener("click", () => {
  if (ultimoReporte === "") return;

  const blob = new Blob([ultimoReporte], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  const numero = metaSesion.value.trim() || "sin-numero";
  enlace.href = url;
  enlace.download = `reporte-sesion-${numero}.txt`;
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