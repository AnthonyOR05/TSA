// DATOS DEL INTERPRETE
const CATALOGO = {
  // ---------- Categorías por hablante, en orden de evaluación ----------
  // PREGUNTA no tiene frases: se detecta por los signos ? o ¿
  orden: {
    TERAPEUTA: ["PREGUNTA", "REFLEXION", "AFIRMACION"],
    PACIENTE: ["RESISTENCIA", "CAMBIO_POSITIVO", "RELATO_EMOCIONAL"],
  },
 
  // ---------- Frases por categoría ----------
  frases: {
    // Terapeuta
    REFLEXION: [
      "parece que",
      "suena a",
      "entiendo que",
      "lo que escucho",
      "si entiendo bien",
    ],
    AFIRMACION: [
      "gracias por",
      "es normal",
      "está bien",
      "buen trabajo",
      "tiene sentido",
      "es válido",
    ],
 
    // Paciente
    RESISTENCIA: [
      "no quiero",
      "no sirve",
      "para qué",
      "no tiene caso",
      "no voy a",
      "ya intenté todo",
    ],
    CAMBIO_POSITIVO: [
      "creo que puedo",
      "me ayudó",
      "me siento mejor",
      "voy a intentar",
      "tiene razón",
      "quiero intentar",
    ],
    RELATO_EMOCIONAL: [
      "me siento",
      "me he sentido",
      "problemas para",
      "preocupado",
      "preocupada",
      "ansioso",
      "ansiosa",
      "triste",
      "miedo",
      "angustia",
      "estrés",
      "estresado",
      "estresada",
      "no puedo más",
      "desesperado",
      "desesperada",
      "ansiedad",
      "nervioso",
      "nerviosa",
      "tristeza",
      "llorar",
      "vacío",
      "frustrado",
      "frustrada",
      "frustración",
      "culpa",
      "culpable",
    ],
  },
 
  // ---------- Intensidad emocional (0 a 10) ----------
  // Peso de cada palabra o frase. Se toma el mayor encontrado en el turno.
  pesos: {
    "no puedo más": 9,
    "desesperado": 9,
    "desesperada": 9,
    "ya no tiene caso": 9,
    "angustia": 7,
    "miedo": 7,
    "ansioso": 6,
    "ansiosa": 6,
    "estrés": 6,
    "estresado": 6,
    "estresada": 6,
    "preocupado": 5,
    "preocupada": 5,
    "triste": 5,
    "problemas para": 4,
    "ansiedad": 6,
    "vacío": 6,
    "nervioso": 5,
    "nerviosa": 5,
    "tristeza": 5,
    "llorar": 5,
    "frustrado": 5,
    "frustrada": 5,
    "frustración": 5,
    "culpa": 5,
    "culpable": 5,
  },
 
  // ---------- Emociones (para la gráfica "Emociones detectadas") ----------
  // Cada turno del paciente recibe como máximo UNA emoción: la de la frase
  // con mayor peso (si hay empate, la que aparece primero). Las negaciones
  // se respetan igual que en la clasificación.
  emociones: {
    ANSIEDAD: [
      "ansioso", "ansiosa", "ansiedad", "nervioso", "nerviosa",
      "preocupado", "preocupada", "miedo", "angustia",
      "estrés", "estresado", "estresada",
    ],
    TRISTEZA: ["triste", "tristeza", "llorar", "vacío"],
    DESESPERANZA: ["desesperado", "desesperada", "no puedo más", "ya no tiene caso"],
    FRUSTRACION: ["frustrado", "frustrada", "frustración"],
    CULPA: ["culpa", "culpable"],
    ESPERANZA: [
      "creo que puedo", "me siento mejor", "voy a intentar",
      "quiero intentar", "me ayudó",
    ],
  },
 
  // Valor que recibe un turno del paciente si no hay palabras con peso
  base: {
    RESISTENCIA: 6,
    RELATO_EMOCIONAL: 5,
    CAMBIO_POSITIVO: 2,
    SIN_CLASIFICAR: 0,
  },
 
  // Palabras que suman +1 a la intensidad (máximo 10)
  intensificadores: ["muy", "mucho", "demasiado"],
 
  // ---------- Negación ----------
  // Si alguna de estas palabras aparece hasta `ventanaNegacion` palabras antes
  // de una frase de las categorías de abajo, esa coincidencia no cuenta.
  // Un signo de puntuación corta la negación ("No sé, me siento triste" sí cuenta).
  // ("ya no" queda cubierto porque termina en "no")
  negadores: ["no", "nunca"],
  ventanaNegacion: 2,
  // Las demás categorías no se niegan porque sus frases ya incluyen negaciones
  // ("no quiero", "no sirve")
  categoriasConNegacion: ["CAMBIO_POSITIVO", "RELATO_EMOCIONAL"],
 
  // ---------- Alertas ----------
  // Intensidad a partir de la cual se genera alerta de intensidad alta
  umbralIntensidadAlta: 8,
};
 
// ============================================================
// Preparación: normaliza todas las frases y las ordena de la más
// larga a la más corta (así "me siento mejor" se prueba antes que
// "me siento"). El resto del programa usa CATALOGO_LISTO.
// ============================================================
function prepararCatalogo(cat) {
  const porLongitud = (a, b) => b.length - a.length;
 
  const frases = {};
  for (const [categoria, lista] of Object.entries(cat.frases)) {
    frases[categoria] = lista.map(normalizar).sort(porLongitud);
  }
 
  const pesos = {};
  for (const [frase, peso] of Object.entries(cat.pesos)) {
    pesos[normalizar(frase)] = peso;
  }
 
  const emociones = {};
  for (const [emocion, lista] of Object.entries(cat.emociones)) {
    emociones[emocion] = lista.map(normalizar).sort(porLongitud);
  }
 
  return {
    ...cat,
    frases,
    pesos,
    emociones,
    intensificadores: cat.intensificadores.map(normalizar),
    negadores: cat.negadores.map(normalizar),
  };
}
 
const CATALOGO_LISTO = prepararCatalogo(CATALOGO);
