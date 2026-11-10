// ============================================================
// metrics.js - Métricas y diagnóstico de TSA
// Convierte los turnos interpretados en los datos del reporte.
//
// Requiere, en este orden: lexer.js, parser.js, catalogs.js, semantic.js
//
// Uso:
//   const m = calcularMetricas(sem.turnos, sem.advertencias, metadatos);
//   const texto = generarTextoReporte(m);   // formato === DIAGNOSTICO ===
//
// metadatos: { paciente, terapeuta, fecha, sesion }  (todos opcionales)
// ============================================================

const ETIQUETAS = {
  PREGUNTA: "pregunta",
  REFLEXION: "reflexión",
  AFIRMACION: "afirmación",
  RESISTENCIA: "resistencia",
  RELATO_EMOCIONAL: "relato emocional",
  CAMBIO_POSITIVO: "cambio positivo",
  SIN_CLASIFICAR: "sin clasificar",
};

const ETIQUETAS_PLURAL = {
  PREGUNTA: "preguntas",
  REFLEXION: "reflexiones",
  AFIRMACION: "afirmaciones",
  RESISTENCIA: "resistencias",
  RELATO_EMOCIONAL: "relatos emocionales",
  CAMBIO_POSITIVO: "cambios positivos",
  SIN_CLASIFICAR: "sin clasificar",
};

const ETIQUETAS_EMOCION = {
  ANSIEDAD: "Ansiedad",
  TRISTEZA: "Tristeza",
  DESESPERANZA: "Desesperanza",
  FRUSTRACION: "Frustración",
  CULPA: "Culpa",
  ESPERANZA: "Esperanza",
};

function porcentaje(n, total) {
  return total === 0 ? 0 : Math.round((n * 100) / total);
}

// { CATEGORIA: { n, pct } } para una lista de turnos de un mismo hablante
function contarCategorias(turnosHablante, categorias) {
  const resultado = {};
  for (const c of [...categorias, "SIN_CLASIFICAR"]) {
    const n = turnosHablante.filter((t) => t.categoria === c).length;
    resultado[c] = { n, pct: porcentaje(n, turnosHablante.length) };
  }
  return resultado;
}

function calcularMetricas(turnos, advertencias, metadatos) {
  const cat = CATALOGO_LISTO;
  const meta = metadatos || {};
  const ter = turnos.filter((t) => t.hablante === "TERAPEUTA");
  const pac = turnos.filter((t) => t.hablante === "PACIENTE");
  const total = turnos.length;
  const sinClasificar = turnos.filter((t) => t.categoria === "SIN_CLASIFICAR").length;

  // ---------- Distribución de turnos ----------
  const distribucion = {
    terapeuta: { n: ter.length, pct: porcentaje(ter.length, total) },
    paciente: { n: pac.length, pct: porcentaje(pac.length, total) },
  };

  // ---------- Categorías por hablante ----------
  const categoriasTerapeuta = contarCategorias(ter, cat.orden.TERAPEUTA);
  const categoriasPaciente = contarCategorias(pac, cat.orden.PACIENTE);

  // ---------- Emociones detectadas ----------
  // Por cada emoción: cuántos turnos y qué frase la justificó (con el turno)
  const conteoEmo = {};
  pac.forEach((t) => {
    if (!t.emocion) return;
    if (!conteoEmo[t.emocion]) conteoEmo[t.emocion] = { n: 0, evidencia: [] };
    conteoEmo[t.emocion].n++;
    conteoEmo[t.emocion].evidencia.push(`${t.evidenciaEmocion} (turno ${t.numero})`);
  });
  const totalEmo = Object.values(conteoEmo).reduce((a, b) => a + b.n, 0);
  const emociones = Object.entries(conteoEmo)
    .map(([emocion, d]) => ({
      emocion,
      n: d.n,
      pct: porcentaje(d.n, totalEmo),
      evidencia: d.evidencia,
    }))
    .sort((a, b) => b.n - a.n);

  // ---------- Intensidad emocional ----------
  // Solo cuentan los turnos del paciente que se pudieron clasificar:
  // un turno sin clasificar tiene intensidad 0 y distorsionaría la tendencia.
  const serie = pac
    .filter((t) => t.categoria !== "SIN_CLASIFICAR")
    .map((t) => ({ turno: t.numero, valor: t.intensidad }));

  let intensidad = {
    serie,
    inicial: null,
    final: null,
    maxima: null,
    promedio: null,
    tendencia: "sin datos suficientes",
  };
  if (serie.length > 0) {
    const valores = serie.map((p) => p.valor);
    intensidad.inicial = valores[0];
    intensidad.final = valores[valores.length - 1];
    intensidad.maxima = Math.max(...valores);
    intensidad.promedio =
      Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 10) / 10;
    if (serie.length >= 2) {
      intensidad.tendencia =
        intensidad.final < intensidad.inicial
          ? "descendente"
          : intensidad.final > intensidad.inicial
          ? "ascendente"
          : "estable";
    }
  }

  // ---------- Alertas y alianza ----------
  const alertas = [];
  const resistencias = pac.filter((t) => t.categoria === "RESISTENCIA");
  const cambios = pac.filter((t) => t.categoria === "CAMBIO_POSITIVO");
  let hayResistenciaSinResolver = false;

  resistencias.forEach((r) => {
    const resuelta = cambios.find((c) => c.numero > r.numero);
    if (resuelta) {
      alertas.push({
        tipo: "resistencia",
        turno: r.numero,
        mensaje: `Resistencia detectada en turno ${r.numero}, resuelta en turno ${resuelta.numero}`,
      });
    } else {
      hayResistenciaSinResolver = true;
      alertas.push({
        tipo: "resistencia",
        turno: r.numero,
        mensaje: `Resistencia detectada en turno ${r.numero}, sin resolver`,
      });
    }
  });

  pac.forEach((t) => {
    if (t.intensidad !== null && t.intensidad >= cat.umbralIntensidadAlta) {
      alertas.push({
        tipo: "intensidad",
        turno: t.numero,
        mensaje: `Intensidad alta (${t.intensidad}/10) en turno ${t.numero}`,
      });
    }
  });
  alertas.sort((a, b) => a.turno - b.turno);

  let alianza;
  if (hayResistenciaSinResolver) alianza = "En riesgo";
  else if (cambios.length > 0) alianza = "Favorable";
  else alianza = "Neutral";

  return {
    metadatos: {
      paciente: meta.paciente || "",
      terapeuta: meta.terapeuta || "",
      fecha: meta.fecha || "",
      sesion: meta.sesion || "",
    },
    totales: {
      turnos: total,
      terapeuta: ter.length,
      paciente: pac.length,
      sinClasificar,
      cobertura: porcentaje(total - sinClasificar, total),
    },
    distribucion,
    categoriasTerapeuta,
    categoriasPaciente,
    emociones,
    intensidad,
    alianza,
    alertas,
  };
}

// ============================================================
// Reporte en texto plano (para mostrar y para exportar a .txt)
// ============================================================

// "2 preguntas, 1 reflexión" -> solo categorías con al menos un turno
function resumenCategorias(categorias) {
  const partes = Object.entries(categorias)
    .filter(([, v]) => v.n > 0)
    .map(([c, v]) => `${v.n} ${v.n === 1 ? ETIQUETAS[c] : ETIQUETAS_PLURAL[c]}`);
  return partes.length > 0 ? partes.join(", ") : "sin turnos";
}

function generarTextoReporte(m) {
  const numero = m.metadatos.sesion
    ? String(m.metadatos.sesion).padStart(3, "0")
    : "S/N";
  const etiqueta = (t) => (t + ":").padEnd(23, " ");
  const dato = (v) => v || "-";

  const lineas = [];
  lineas.push(`=== DIAGNOSTICO DE SESION ${numero} ===`);
  lineas.push(etiqueta("Paciente") + dato(m.metadatos.paciente));
  lineas.push(etiqueta("Terapeuta") + dato(m.metadatos.terapeuta));
  lineas.push(etiqueta("Fecha") + dato(m.metadatos.fecha));
  lineas.push(
    etiqueta("Turnos analizados") +
      `${m.totales.turnos} (sin clasificar: ${m.totales.sinClasificar})`
  );
  lineas.push(
    etiqueta("Turnos del terapeuta") +
      `${m.totales.terapeuta} (${resumenCategorias(m.categoriasTerapeuta)})`
  );
  lineas.push(
    etiqueta("Turnos del paciente") +
      `${m.totales.paciente} (${resumenCategorias(m.categoriasPaciente)})`
  );

  const emo =
    m.emociones.length > 0
      ? m.emociones
          .map((e) => `${ETIQUETAS_EMOCION[e.emocion]} ${e.pct}%`)
          .join(", ")
      : "ninguna";
  lineas.push(etiqueta("Emociones detectadas") + emo);

  const i = m.intensidad;
  lineas.push(
    etiqueta("Intensidad emocional") +
      (i.inicial === null
        ? "sin datos"
        : `${i.inicial} -> ${i.final} (tendencia ${i.tendencia}, máxima ${i.maxima}, promedio ${i.promedio})`)
  );
  lineas.push(etiqueta("Indicador de alianza") + m.alianza);

  if (m.alertas.length === 0) {
    lineas.push(etiqueta("Alertas") + "ninguna");
  } else {
    m.alertas.forEach((a, idx) => {
      lineas.push((idx === 0 ? etiqueta("Alertas") : " ".repeat(23)) + a.mensaje);
    });
  }

  lineas.push("");
  lineas.push("Sugerencia basada en reglas. No sustituye el juicio clínico.");
  return lineas.join("\n");
}