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
  
  const { tokens, errores } = tokenizar(contenido);
  resultados.textContent = "";

  if (errores.length > 0) {
    const lista = document.createElement("ul");
    errores.forEach(e => {
      const li = document.createElement("li");
      li.textContent = `${e.codigo} (línea ${e.linea}, columna ${e.columna}): ${e.mensaje}`;
      lista.appendChild(li);
    });
    resultados.appendChild(lista);
  }

  const tabla = document.createElement("table");
  tabla.innerHTML = "<tr><th>Tipo</th><th>Valor</th><th>Línea</th><th>Col</th></tr>";
  tokens.forEach(t => {
    const fila = tabla.insertRow();
    [t.tipo, t.valor, t.linea, t.columna].forEach(dato => {
      fila.insertCell().textContent = dato;
    });
  });
  resultados.appendChild(tabla);
});

menuItems.forEach(item => {
  item.addEventListener("click", () => {
    menuItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");
  });
});