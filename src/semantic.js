// ============================================================
// semantic.js - Analizador semántico de TSA
// Interpreta cada turno: le asigna una categoría y, si es del
// paciente, una intensidad emocional (0 a 10).
//
// Requiere, en este orden: lexer.js, parser.js, catalogs.js
//
// Uso:  const { turnos, advertencias, errores } = interpretar(turnosDelParser);
//
// Turno interpretado:
//   { numero, hablante, texto, linea, categoria, intensidad, evidencia }
//   - intensidad es null para el terapeuta
//   - evidencia: frases del diccionario que justifican la categoría
// ============================================================

// ---------- Utilidades ----------

// Convierte los tokens del turno en una lista de ítems comparables.
// Palabra: { w: "triste", signo: false }   Signo: { signo: true, valor: "," }
function prepararItems(elementos) {
  return elementos.map((t) =>
    t.tipo === TOKEN.PALABRA
      ? { w: normalizar(t.valor), signo: false, tok: t }
      : { w: null, signo: true, valor: t.valor, tok: t }
  );
}

// Busca frases (ya normalizadas) en la lista de ítems.
// Solo coinciden palabras completas y consecutivas (un signo corta la frase).
// Las frases más largas se prueban primero y "reservan" su posición.
function buscarFrases(items, frases) {
  const encontradas = [];
  for (const frase of frases) {
    const palabras = frase.split(" ");
    for (let i = 0; i + palabras.length <= items.length; i++) {
      let coincide = true;
      for (let j = 0; j < palabras.length; j++) {
        const it = items[i + j];
        if (it.signo || it.w !== palabras[j]) {
          coincide = false;
          break;
        }
      }
      if (!coincide) continue;

      const fin = i + palabras.length - 1;
      const solapa = encontradas.some((e) => i <= e.fin && fin >= e.inicio);
      if (!solapa) encontradas.push({ frase, inicio: i, fin });
    }
  }
  return encontradas.sort((a, b) => a.inicio - b.inicio);
}

function hayPuntuacion(items, desde, hasta) {
  for (let i = desde; i <= hasta; i++) {
    if (items[i] && items[i].signo) return true;
  }
  return false;
}

// ¿Hay un negador (no, nunca) hasta N palabras antes de la posición?
// Un signo de puntuación corta la búsqueda (otra oración).
function negadoPorPalabra(items, inicio, cat) {
  for (let k = 1; k <= cat.ventanaNegacion; k++) {
    const it = items[inicio - k];
    if (!it || it.signo) return false;
    if (cat.negadores.includes(it.w)) return true;
  }
  return false;
}

// Separa las coincidencias en válidas y negadas.
// Una coincidencia pegada a una negada también se niega:
// "no me siento triste" -> "me siento" y "triste" quedan negadas.
function filtrarNegadas(items, matches, cat, rangosNegados) {
  const validas = [];
  let ultimoNegadoFin = null;

  for (const m of matches) {
    let negada = negadoPorPalabra(items, m.inicio, cat);

    if (
      !negada &&
      ultimoNegadoFin !== null &&
      m.inicio - ultimoNegadoFin <= cat.ventanaNegacion &&
      !hayPuntuacion(items, ultimoNegadoFin + 1, m.inicio - 1)
    ) {
      negada = true;
    }

    if (negada) {
      ultimoNegadoFin = m.fin;
      rangosNegados.push([m.inicio, m.fin]);
    } else {
      validas.push(m);
    }
  }
  return validas;
}

// ---------- Clasificación ----------

// Devuelve la categoría del turno, su evidencia y los rangos negados.
function clasificarTurno(turno, items, cat) {
  const rangosNegados = [];
  const porCategoria = {};

  // 1. Calcular las coincidencias de todas las categorías del hablante
  for (const nombre of cat.orden[turno.hablante]) {
    if (nombre === "PREGUNTA") {
      const hayPregunta = items.some(
        (i) => i.signo && (i.valor === "?" || i.valor === "¿")
      );
      porCategoria[nombre] = hayPregunta ? ["?"] : [];
      continue;
    }

    let matches = buscarFrases(items, cat.frases[nombre]);
    if (cat.categoriasConNegacion.includes(nombre)) {
      matches = filtrarNegadas(items, matches, cat, rangosNegados);
    }
    porCategoria[nombre] = matches.map((m) => m.frase);
  }

  // 2. Elegir la primera categoría (en orden de prioridad) con coincidencias
  for (const nombre of cat.orden[turno.hablante]) {
    if (porCategoria[nombre].length > 0) {
      return { categoria: nombre, evidencia: porCategoria[nombre], rangosNegados };
    }
  }
  return { categoria: "SIN_CLASIFICAR", evidencia: [], rangosNegados };
}

// ---------- Intensidad (solo paciente) ----------

function calcularIntensidad(items, categoria, rangosNegados, cat) {
  if (categoria === "SIN_CLASIFICAR") return 0;

  // Mayor peso entre las palabras detectadas que no estén negadas
  const frasesConPeso = Object.keys(cat.pesos).sort((a, b) => b.length - a.length);
  let maximo = null;

  for (const m of buscarFrases(items, frasesConPeso)) {
    const enRangoNegado = rangosNegados.some(
      ([ini, fin]) => m.inicio >= ini && m.inicio <= fin
    );
    if (enRangoNegado || negadoPorPalabra(items, m.inicio, cat)) continue;
    maximo = maximo === null ? cat.pesos[m.frase] : Math.max(maximo, cat.pesos[m.frase]);
  }

  // Si no hay palabras con peso, se usa el valor base de la categoría
  let valor = maximo !== null ? maximo : cat.base[categoria];

  // "muy", "mucho", "demasiado" suman 1
  const hayIntensificador = items.some(
    (i) => !i.signo && cat.intensificadores.includes(i.w)
  );
  if (hayIntensificador) valor += 1;

  return Math.min(10, valor);
}

// ---------- Emoción (solo paciente) ----------

// Devuelve { emocion, frase } (ej. ANSIEDAD, "preocupado") o null.
// Gana la frase de mayor peso; si hay empate, la primera que aparece.
function detectarEmocion(items, categoria, rangosNegados, cat) {
  if (categoria === "SIN_CLASIFICAR") return null;

  let mejor = null;
  for (const [emocion, frases] of Object.entries(cat.emociones)) {
    for (const m of buscarFrases(items, frases)) {
      const enRangoNegado = rangosNegados.some(
        ([ini, fin]) => m.inicio >= ini && m.inicio <= fin
      );
      if (enRangoNegado || negadoPorPalabra(items, m.inicio, cat)) continue;

      const peso = cat.pesos[m.frase] ?? 0;
      if (
        !mejor ||
        peso > mejor.peso ||
        (peso === mejor.peso && m.inicio < mejor.inicio)
      ) {
        mejor = { emocion, peso, inicio: m.inicio, frase: m.frase };
      }
    }
  }
  return mejor ? { emocion: mejor.emocion, frase: mejor.frase } : null;
}

// ---------- Función principal ----------

function interpretar(turnos) {
  const cat = CATALOGO_LISTO;
  const resultado = [];
  const advertencias = [];
  const errores = [];

  // S02: no hay conversación
  if (turnos.length === 0) {
    errores.push({
      codigo: "S02",
      mensaje: "El archivo no contiene ninguna conversación",
      linea: 1,
      columna: 1,
    });
    return { turnos: resultado, advertencias, errores };
  }

  for (const turno of turnos) {
    const items = prepararItems(turno.elementos);
    const { categoria, evidencia, rangosNegados } = clasificarTurno(turno, items, cat);

    const intensidad =
      turno.hablante === "PACIENTE"
        ? calcularIntensidad(items, categoria, rangosNegados, cat)
        : null;

    const deteccion =
      turno.hablante === "PACIENTE"
        ? detectarEmocion(items, categoria, rangosNegados, cat)
        : null;

    resultado.push({
      numero: turno.numero,
      hablante: turno.hablante,
      texto: turno.texto,
      linea: turno.linea,
      categoria,
      intensidad,
      emocion: deteccion ? deteccion.emocion : null,
      evidenciaEmocion: deteccion ? deteccion.frase : null,
      evidencia,
    });

    // S01: advertencia (no detiene el análisis)
    if (categoria === "SIN_CLASIFICAR") {
      advertencias.push({
        codigo: "S01",
        mensaje: "Turno sin clasificar",
        linea: turno.linea,
        columna: turno.elementos.length > 0 ? turno.elementos[0].columna : 1,
      });
    }
  }

  return { turnos: resultado, advertencias, errores };
}