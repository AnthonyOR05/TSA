// ============================================================
// report.js - Reporte visual de la sesión (tarjetas y gráficas)
// Requiere metrics.js (usa ETIQUETAS_EMOCION) cargado antes.
//
// Uso:  renderReporte(contenedor, metricas);
// ============================================================

const COLORES_EMOCION = {
  ANSIEDAD: "#e53935",
  TRISTEZA: "#3949ab",
  FRUSTRACION: "#f9a825",
  CULPA: "#8e24aa",
  ESPERANZA: "#43a047",
  DESESPERANZA: "#37474f",
};
const COLOR_PACIENTE = "#3d9a9a";
const COLOR_TERAPEUTA = "#7c4dff";

const SVG_NS = "http://www.w3.org/2000/svg";

// ---------- Utilidades (siempre con textContent: es seguro) ----------

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function svgEl(tag, atributos) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k in atributos) e.setAttribute(k, atributos[k]);
  return e;
}

// ---------- Tarjeta de dato (número grande con título) ----------

function tarjetaDato(titulo, valor, claseValor) {
  const t = el("div", "tarjeta-dato");
  t.appendChild(el("span", "tarjeta-titulo", titulo));
  t.appendChild(el("strong", "tarjeta-valor " + (claseValor || ""), String(valor)));
  return t;
}

// ---------- Dona con leyenda ----------
// segmentos: [{ etiqueta, n, pct, color, evidencia? }]

function crearDona(segmentos, textoVacio) {
  const total = segmentos.reduce((a, s) => a + s.n, 0);
  if (total === 0) return el("p", "nota", textoVacio || "Sin datos.");

  const caja = el("div", "dona-caja");

  // Dibujo: un círculo con borde grueso por cada segmento
  const R = 38;
  const C = 2 * Math.PI * R; // circunferencia
  const svg = svgEl("svg", { viewBox: "0 0 100 100", class: "dona-svg", role: "img" });
  svg.appendChild(
    svgEl("circle", { cx: 50, cy: 50, r: R, fill: "none", stroke: "#eef0f8", "stroke-width": 20 })
  );

  let acumulado = 0;
  segmentos.forEach((s) => {
    const largo = (s.n / total) * C;
    const arco = svgEl("circle", {
      cx: 50,
      cy: 50,
      r: R,
      fill: "none",
      stroke: s.color,
      "stroke-width": 20,
      "stroke-dasharray": `${largo} ${C - largo}`,
      "stroke-dashoffset": -acumulado,
      transform: "rotate(-90 50 50)", // empieza arriba
    });
    const tip = svgEl("title", {});
    tip.textContent = `${s.etiqueta}: ${s.n} turno(s), ${s.pct}%`;
    arco.appendChild(tip);
    svg.appendChild(arco);
    acumulado += largo;
  });
  caja.appendChild(svg);

  // Leyenda: color, nombre, porcentaje (y evidencia si existe)
  const leyenda = el("ul", "leyenda");
  segmentos.forEach((s) => {
    const li = el("li");
    const punto = el("span", "punto");
    punto.style.background = s.color;
    li.appendChild(punto);
    li.appendChild(el("span", "nombre", s.etiqueta));
    li.appendChild(el("span", "pct", s.pct + "%"));
    if (s.evidencia) li.appendChild(el("span", "evidencia", "Evidencia: " + s.evidencia));
    leyenda.appendChild(li);
  });
  caja.appendChild(leyenda);
  return caja;
}

// ---------- Gráfica de evolución de la intensidad ----------
// serie: [{ turno, valor }]  con valor de 0 a 10

function crearGraficaIntensidad(serie) {
  if (serie.length === 0) return el("p", "nota", "Sin datos suficientes.");

  const W = 900, H = 270;
  const mIzq = 84, mDer = 20, mSup = 16, mInf = 56;
  const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, class: "grafica", role: "img" });
  const y = (v) => mSup + (H - mSup - mInf) * (1 - v / 10);

  // Líneas guía y etiquetas del eje vertical
  [[0, "Baja"], [5, "Media"], [10, "Alta"]].forEach(([v, texto]) => {
    svg.appendChild(svgEl("line", { x1: mIzq, x2: W - mDer, y1: y(v), y2: y(v), stroke: "#d9dcee" }));
    const t = svgEl("text", {
      x: mIzq - 10, y: y(v) + 4, "text-anchor": "end", "font-size": 12, fill: "#6b7194",
    });
    t.textContent = texto;
    svg.appendChild(t);
  });

  // Título del eje vertical
  const tituloY = svgEl("text", {
    x: 14, y: (mSup + H - mInf) / 2, "text-anchor": "middle", "font-size": 12, fill: "#6b7194",
    transform: `rotate(-90 14 ${(mSup + H - mInf) / 2})`,
  });
  tituloY.textContent = "Intensidad";
  svg.appendChild(tituloY);

  // Posición horizontal según el número de turno
  const minT = serie[0].turno;
  const maxT = serie[serie.length - 1].turno;
  const x = (t) =>
    serie.length === 1 || maxT === minT
      ? (mIzq + W - mDer) / 2
      : mIzq + ((W - mIzq - mDer) * (t - minT)) / (maxT - minT);

  // Línea
  svg.appendChild(
    svgEl("polyline", {
      points: serie.map((p) => `${x(p.turno)},${y(p.valor)}`).join(" "),
      fill: "none",
      stroke: COLOR_PACIENTE,
      "stroke-width": 2.5,
      "stroke-linejoin": "round",
    })
  );

  // Puntos, con tooltip y etiqueta del turno (si hay muchos, se espacian)
  const paso = Math.ceil(serie.length / 12);
  serie.forEach((p, idx) => {
    const c = svgEl("circle", { cx: x(p.turno), cy: y(p.valor), r: 5, fill: COLOR_PACIENTE });
    const tip = svgEl("title", {});
    tip.textContent = `Turno ${p.turno}: intensidad ${p.valor}/10`;
    c.appendChild(tip);
    svg.appendChild(c);

    if (idx % paso === 0) {
      const et = svgEl("text", {
        x: x(p.turno), y: H - mInf + 24, "text-anchor": "middle", "font-size": 12, fill: "#6b7194",
      });
      et.textContent = p.turno;
      svg.appendChild(et);
    }
  });

  // Título del eje horizontal
  const tituloX = svgEl("text", {
    x: (mIzq + W - mDer) / 2, y: H - 8, "text-anchor": "middle", "font-size": 12, fill: "#1b1f3b",
  });
  tituloX.textContent = "Turno de la sesión";
  svg.appendChild(tituloX);

  return svg;
}

// ---------- Reporte completo ----------

function renderReporte(contenedor, m) {
  contenedor.textContent = "";

  // ===== Bloque grande: Resumen de la sesión =====
  const resumen = el("div", "bloque");
  resumen.appendChild(el("h3", null, "Resumen de la sesión"));

  // 1. Tarjetas
  const claseAlianza =
    m.alianza === "Favorable" ? "verde" : m.alianza === "En riesgo" ? "rojo" : "gris";
  const tarjetas = el("div", "fila-tarjetas");
  tarjetas.appendChild(tarjetaDato("Emociones detectadas", m.emociones.length));
  tarjetas.appendChild(tarjetaDato("Turnos del paciente", m.totales.paciente));
  tarjetas.appendChild(tarjetaDato("Intervenciones del terapeuta", m.totales.terapeuta));
  tarjetas.appendChild(tarjetaDato("Alianza terapéutica", m.alianza, claseAlianza));
  resumen.appendChild(tarjetas);

  // 2. Donas: emociones y distribución de turnos
  const graficas = el("div", "fila-graficas");

  const panelEmo = el("div", "panel-grafica");
  panelEmo.appendChild(el("h4", null, "Emociones detectadas"));
  panelEmo.appendChild(
    crearDona(
      m.emociones.map((e) => ({
        etiqueta: ETIQUETAS_EMOCION[e.emocion],
        n: e.n,
        pct: e.pct,
        color: COLORES_EMOCION[e.emocion],
        evidencia: e.evidencia.join(", "),
      })),
      "No se detectaron emociones."
    )
  );
  graficas.appendChild(panelEmo);

  const panelDist = el("div", "panel-grafica");
  panelDist.appendChild(el("h4", null, "Distribución de turnos"));
  panelDist.appendChild(
    crearDona([
      { etiqueta: "Paciente", n: m.distribucion.paciente.n, pct: m.distribucion.paciente.pct, color: COLOR_PACIENTE },
      { etiqueta: "Terapeuta", n: m.distribucion.terapeuta.n, pct: m.distribucion.terapeuta.pct, color: COLOR_TERAPEUTA },
    ])
  );
  graficas.appendChild(panelDist);
  resumen.appendChild(graficas);

  // 3. Evolución emocional
  const evolucion = el("div", "panel-evolucion");
  const cabecera = el("div", "evo-cabecera");
  const titulo = el("h4", null, "Evolución emocional ");
  titulo.appendChild(el("small", null, "(durante la sesión)"));
  cabecera.appendChild(titulo);

  const leyendaEvo = el("span", "leyenda-evo");
  const puntoEvo = el("span", "punto");
  puntoEvo.style.background = COLOR_PACIENTE;
  leyendaEvo.appendChild(puntoEvo);
  leyendaEvo.appendChild(document.createTextNode("Paciente"));
  cabecera.appendChild(leyendaEvo);
  evolucion.appendChild(cabecera);

  evolucion.appendChild(crearGraficaIntensidad(m.intensidad.serie));
  if (m.intensidad.serie.length >= 2) {
    evolucion.appendChild(
      el(
        "p",
        "nota",
        `Intensidad ${m.intensidad.inicial} → ${m.intensidad.final} (tendencia ${m.intensidad.tendencia}). ` +
          `Máxima ${m.intensidad.maxima}, promedio ${m.intensidad.promedio}.`
      )
    );
  } else if (m.intensidad.serie.length === 1) {
    evolucion.appendChild(
      el("p", "nota", `Intensidad ${m.intensidad.inicial}. Con un solo turno no hay tendencia.`)
    );
  }
  resumen.appendChild(evolucion);
  contenedor.appendChild(resumen);

  // ===== Alertas =====
  const bloqueAlertas = el("div", "bloque");
  bloqueAlertas.appendChild(el("h3", null, "Alertas"));
  if (m.alertas.length === 0) {
    bloqueAlertas.appendChild(el("p", "nota", "Sin alertas."));
  } else {
    const lista = el("ul", "alertas");
    m.alertas.forEach((a) => lista.appendChild(el("li", null, a.mensaje)));
    bloqueAlertas.appendChild(lista);
  }
  contenedor.appendChild(bloqueAlertas);

  // ===== Avisos =====
  if (m.totales.sinClasificar > 0) {
    contenedor.appendChild(
      el(
        "p",
        "aviso-cobertura",
        `${m.totales.sinClasificar} de ${m.totales.turnos} turnos no se pudieron clasificar ` +
          `(cobertura ${m.totales.cobertura}%). Considera ampliar el diccionario.`
      )
    );
  }
  contenedor.appendChild(
    el("p", "aviso-clinico", "Sugerencia basada en reglas. No sustituye el juicio clínico.")
  );
}