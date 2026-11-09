// Une los tokens de texto respetando los espacios del original,
// usando la columna de cada token.
function reconstruirTexto(elementos) {
  let texto = "";
  let finAnterior = null;
  for (const t of elementos) {
    if (finAnterior !== null && t.columna > finAnterior) texto += " ";
    texto += t.valor;
    finAnterior = t.columna + t.valor.length;
  }
  return texto;
}

function parsear(tokens) {
  const turnos = [];
  const errores = [];

  // 1. Agrupar los tokens por línea (cada línea termina en NEWLINE)
  const lineas = [];
  let actual = [];
  for (const t of tokens) {
    if (t.tipo === TOKEN.EOF) break;
    if (t.tipo === TOKEN.NEWLINE) {
      lineas.push({ tokens: actual, fin: t });
      actual = [];
    } else {
      actual.push(t);
    }
  }

  // 2. Validar cada línea. Si hay error, se reporta y se pasa a la siguiente,
  //    así salen todos los errores en una sola pasada.
  for (const { tokens: lt, fin } of lineas) {
    // Línea sin tokens: solo tenía caracteres inválidos (el lexer ya los reportó)
    if (lt.length === 0) continue;

    // P01: debe empezar con un hablante válido
    const primero = lt[0];
    if (primero.tipo !== TOKEN.HABLANTE) {
      errores.push({
        codigo: "P01",
        mensaje: "Se esperaba TERAPEUTA o PACIENTE",
        linea: primero.linea,
        columna: primero.columna,
      });
      continue;
    }

    // P02: después del hablante debe ir ':'
    const segundo = lt[1];
    if (!segundo || segundo.tipo !== TOKEN.DOS_PUNTOS) {
      const donde = segundo || fin;
      errores.push({
        codigo: "P02",
        mensaje: "Se esperaba ':' después del hablante",
        linea: donde.linea,
        columna: donde.columna,
      });
      continue;
    }

    // P03: debe haber texto (al menos una palabra o signo)
    const elementos = lt.slice(2);
    const hayTexto = elementos.some(
      (t) => t.tipo === TOKEN.PALABRA || t.tipo === TOKEN.SIGNO
    );
    if (!hayTexto) {
      errores.push({
        codigo: "P03",
        mensaje: "El turno no tiene texto",
        linea: fin.linea,
        columna: fin.columna,
      });
      continue;
    }

    // Turno válido
    turnos.push({
      numero: turnos.length + 1,
      hablante: primero.valor, // "TERAPEUTA" o "PACIENTE"
      texto: reconstruirTexto(elementos),
      elementos: elementos,
      linea: primero.linea,
    });
  }

  return { turnos, errores };
}