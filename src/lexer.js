// Tipos de token 
const TOKEN = {
  HABLANTE: "HABLANTE",
  DOS_PUNTOS: "DOS_PUNTOS",
  PALABRA: "PALABRA",
  SIGNO: "SIGNO",
  NEWLINE: "NEWLINE",
  EOF: "EOF",
};

const HABLANTES_VALIDOS = ["terapeuta", "paciente"];
const SIGNOS = "¿?¡!,.;-()\"'";
const RE_PALABRA = /^[\p{L}\p{N}]+/u; // letras (con acentos y ñ) y dígitos

// Minúsculas y sin acentos. Se usa para COMPARAR, no para guardar el texto.
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function tokenizar(texto) {
  const tokens = [];
  const errores = [];

  const lineas = texto.replace(/^\uFEFF/, "").split(/\r?\n/);

  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    const nLinea = i + 1;
    const recortada = linea.trim();

    // Líneas en blanco y comentarios (#) se ignoran por completo
    if (recortada === "" || recortada.startsWith("#")) continue;

    let pos = 0;
    let esPrimerToken = true;

    while (pos < linea.length) {
      const c = linea[pos];
      const columna = pos + 1; // las columnas empiezan en 1

      // Espacios y tabuladores entre tokens
      if (c === " " || c === "\t") {
        pos++;
        continue;
      }

      // DOS_PUNTOS
      if (c === ":") {
        tokens.push({ tipo: TOKEN.DOS_PUNTOS, valor: ":", linea: nLinea, columna });
        pos++;
        esPrimerToken = false;
        continue;
      }

      // SIGNO
      if (SIGNOS.includes(c)) {
        tokens.push({ tipo: TOKEN.SIGNO, valor: c, linea: nLinea, columna });
        pos++;
        esPrimerToken = false;
        continue;
      }

      // PALABRA (o HABLANTE si es la primera de la línea y es válida)
      const m = linea.slice(pos).match(RE_PALABRA);
      if (m) {
        const palabra = m[0];
        const esHablante =
          esPrimerToken && HABLANTES_VALIDOS.includes(normalizar(palabra));

        tokens.push({
          tipo: esHablante ? TOKEN.HABLANTE : TOKEN.PALABRA,
          valor: esHablante ? normalizar(palabra).toUpperCase() : palabra,
          linea: nLinea,
          columna,
        });
        pos += palabra.length;
        esPrimerToken = false;
        continue;
      }

      // Cualquier otra cosa: error L01 y se sigue con el resto de la línea
      const caracter = String.fromCodePoint(linea.codePointAt(pos));
      errores.push({
        codigo: "L01",
        mensaje: `Carácter inesperado '${caracter}'`,
        linea: nLinea,
        columna,
      });
      pos += caracter.length; // length 2 para emojis
      esPrimerToken = false;
    }

    tokens.push({
      tipo: TOKEN.NEWLINE,
      valor: "\\n",
      linea: nLinea,
      columna: linea.length + 1,
    });
  }

  tokens.push({ tipo: TOKEN.EOF, valor: "", linea: lineas.length + 1, columna: 1 });

  return { tokens, errores };
}