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

  // 1. Análisis léxico y sintáctico
  const lex = tokenizar(contenido);
  const sint = parsear(lex.tokens);

  // 2. Unir errores de ambas fases y ordenarlos por posición
  const errores = [...lex.errores, ...sint.errores].sort(
    (a, b) => a.linea - b.linea || a.columna - b.columna
  );

  resultados.textContent = "";

  // 3. Si hay errores, mostrarlos y no seguir
  if (errores.length > 0) {
    const lista = document.createElement("ul");
    errores.forEach(e => {
      const li = document.createElement("li");
      li.textContent = `${e.codigo} (línea ${e.linea}, columna ${e.columna}): ${e.mensaje}`;
      lista.appendChild(li);
    });
    resultados.appendChild(lista);
    return;
  }

  // 4. Análisis semántico
  const sem = interpretar(sint.turnos);

  if (sem.errores.length > 0) {
    mostrarMensaje(sem.errores[0].mensaje);
    return;
  }

  // 5. Tabla de turnos interpretados
  const tabla = document.createElement("table");
  tabla.innerHTML =
    "<tr><th>#</th><th>Hablante</th><th>Categoría</th><th>Intensidad</th><th>Evidencia</th></tr>";
  sem.turnos.forEach(t => {
    const fila = tabla.insertRow();
    [t.numero, t.hablante, t.categoria, t.intensidad ?? "-", t.evidencia.join(", ")]
      .forEach(dato => { fila.insertCell().textContent = dato; });
  });
  resultados.appendChild(tabla);

  // 6. Advertencias (turnos sin clasificar)
  if (sem.advertencias.length > 0) {
    const aviso = document.createElement("p");
    aviso.textContent = `${sem.advertencias.length} turno(s) sin clasificar.`;
    resultados.appendChild(aviso);
  }
});

menuItems.forEach(item => {
  item.addEventListener("click", () => {
    menuItems.forEach(i => i.classList.remove("active"));
    item.classList.add("active");
  });
});