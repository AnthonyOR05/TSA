// ============================================================
// report.js - Reporte de la sesión (solo datos, sin gráficos)
// Requiere metrics.js (usa ETIQUETAS y ETIQUETAS_EMOCION) cargado antes.
//
// Uso:  renderReporte(contenedor, metricas, textoReporte);
// ============================================================

// ---------- Utilidades (siempre con textContent: es seguro) ----------

function el(tag, clase, texto) {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

// Tabla con encabezados y filas. filas: arreglo de arreglos.
function crearTabla(encabezados, filas) {
  const tabla = el("table");
  const cabecera = tabla.createTHead().insertRow();
  encabezados.forEach((h) => {
    cabecera.appendChild(el("th", null, h));
  });
  const cuerpo = tabla.createTBody();
  filas.forEach((fila) => {
    const tr = cuerpo.insertRow();
    fila.forEach((dato) => {
      tr.insertCell().textContent = dato;
    });
  });
  return tabla;
}

// Bloque con título y contenido
function bloque(titulo, contenido) {
  const b = el("div", "bloque");
  b.appendChild(el("h3", null, titulo));
  b.appendChild(contenido);
  return b;
}

// ---------- Reporte completo ----------

function renderReporte(contenedor, m, textoReporte) {
  contenedor.textContent = "";
  const dato = (v) => v || "-";

  // 1. Información de la sesión
  contenedor.appendChild(
    bloque(
      "Información de la sesión",
      crearTabla(
        ["Paciente", "Terapeuta", "Fecha", "Sesión #"],
        [[dato(m.metadatos.paciente), dato(m.metadatos.terapeuta), dato(m.metadatos.fecha), dato(m.metadatos.sesion)]]
      )
    )
  );

  // 2. Resumen de la sesión
  const i = m.intensidad;
  contenedor.appendChild(
    bloque(
      "Resumen de la sesión",
      crearTabla(
        ["Indicador", "Valor"],
        [
          ["Turnos analizados", m.totales.turnos],
          ["Intervenciones del terapeuta", m.totales.terapeuta],
          ["Turnos del paciente", m.totales.paciente],
          ["Tipos de emoción detectados", m.emociones.length],
          ["Nivel de alianza terapéutica", m.alianza],
          ["Intensidad máxima (0-10)", i.maxima === null ? "-" : i.maxima],
          ["Intensidad promedio (0-10)", i.promedio === null ? "-" : i.promedio],
          ["Turnos sin clasificar", `${m.totales.sinClasificar} (cobertura ${m.totales.cobertura}%)`],
        ]
      )
    )
  );

  // 3. Emociones detectadas
  contenedor.appendChild(
    bloque(
      "Emociones detectadas",
      m.emociones.length === 0
        ? el("p", "nota", "No se detectaron emociones.")
        : crearTabla(
            ["Emoción", "Turnos", "Porcentaje", "Evidencia"],
            m.emociones.map((e) => [
              ETIQUETAS_EMOCION[e.emocion],
              e.n,
              e.pct + "%",
              e.evidencia.join(", "),
            ])
          )
    )
  );

  // 4. Distribución de turnos
  contenedor.appendChild(
    bloque(
      "Distribución de turnos",
      crearTabla(
        ["Hablante", "Turnos", "Porcentaje"],
        [
          ["Paciente", m.distribucion.paciente.n, m.distribucion.paciente.pct + "%"],
          ["Terapeuta", m.distribucion.terapeuta.n, m.distribucion.terapeuta.pct + "%"],
        ]
      )
    )
  );

  // 5. Clasificación de los turnos (por categoría)
  const filasCategorias = [];
  [["Terapeuta", m.categoriasTerapeuta], ["Paciente", m.categoriasPaciente]].forEach(
    ([hablante, categorias]) => {
      Object.entries(categorias)
        .filter(([, v]) => v.n > 0)
        .forEach(([c, v]) => filasCategorias.push([hablante, ETIQUETAS[c], v.n, v.pct + "%"]));
    }
  );
  contenedor.appendChild(
    bloque(
      "Clasificación de los turnos",
      crearTabla(["Hablante", "Categoría", "Turnos", "Porcentaje"], filasCategorias)
    )
  );

  // 6. Evolución emocional (intensidad por turno, en números)
  const evolucion = el("div");
  if (i.serie.length === 0) {
    evolucion.appendChild(el("p", "nota", "Sin datos suficientes."));
  } else {
    evolucion.appendChild(
      crearTabla(
        ["Turno", "Intensidad (0-10)"],
        i.serie.map((p) => [p.turno, p.valor])
      )
    );
    evolucion.appendChild(
      el("p", "nota", `Inicial ${i.inicial} → final ${i.final} (tendencia ${i.tendencia}).`)
    );
  }
  contenedor.appendChild(bloque("Evolución emocional del paciente", evolucion));

  // 7. Alertas
  const alertas = el("div");
  if (m.alertas.length === 0) {
    alertas.appendChild(el("p", "nota", "Sin alertas."));
  } else {
    const lista = el("ul", "alertas");
    m.alertas.forEach((a) => lista.appendChild(el("li", null, a.mensaje)));
    alertas.appendChild(lista);
  }
  contenedor.appendChild(bloque("Alertas", alertas));

  // 8. Reporte en texto plano (desplegable)
  const detalles = el("details", "bloque");
  detalles.appendChild(el("summary", null, "Ver reporte en texto"));
  detalles.appendChild(el("pre", "reporte-texto", textoReporte));
  contenedor.appendChild(detalles);

  // 9. Aviso clínico
  contenedor.appendChild(
    el("p", "aviso-clinico", "Sugerencia basada en reglas. No sustituye el juicio clínico.")
  );
}