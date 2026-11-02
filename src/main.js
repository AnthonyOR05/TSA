const input_archivo = document.getElementById("input-archivo");
const cargartxt = document.getElementById("cargartxt");
const analizar = document.getElementById("analizar");
const texto_session = document.getElementById("texto-session");
const resultados = document.getElementById("resultados");
const reporte = document.getElementById("reporte");
const menuItems = document.querySelectorAll(".nav-item");

//variable que guarda lo que se lee del txt
let contenido = "";

cargartxt.addEventListener("click", () => {
  input_archivo.click(); // dispara el input oculto
});

input_archivo.addEventListener("change", async () => {
  const archivo = input_archivo.files[0];
  if (!archivo) return; // por si cancelaron

  contenido = await archivo.text();
  texto_session.textContent = contenido;
  mensaje.hidden = true;
  resultados.textContent = ""; // limpia resultados anteriores
});

function mostrarMensaje(texto) {
  mensaje.textContent = texto;
  mensaje.hidden = false;
}

analizar.addEventListener("click", () => {
  if (contenido === "") {
    mostrarMensaje("Primero carga un archivo.");
    return;
  } 

  // Por ahora solo cuenta líneas, aquí después irán lexer/parser
  const lineas = contenido.split("\n").filter(l => l.trim() !== "");
  resultados.textContent = `Se leyeron ${lineas.length} líneas.`;
});

menuItems.forEach(item => {
  item.addEventListener("click", () => {
    menuItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");
  });
});