// ============================================================
// history.js - Historial de sesiones (se guarda en el navegador)
//
// Usa localStorage: no hay servidor, base de datos ni cuentas.
// Los datos viven solo en este navegador y este equipo.
// NO se guarda la conversación: solo los metadatos, las métricas y el
// reporte en texto (que son lo necesario para volver a mostrar el reporte).
//
// Requiere metrics.js (usa ETIQUETAS_EMOCION) cargado antes.
// ============================================================

const CLAVE_HISTORIAL = "tsa-historial-v1";

// ---------- Validación (también protege contra archivos importados dañados) ----------

function esNumero(x) {
  return typeof x === "number" && Number.isFinite(x);
}

function esNumeroONulo(x) {
  return x === null || esNumero(x);
}

function esRegistroValido(r) {
  if (!r || typeof r !== "object") return false;
  if (typeof r.id !== "string" || typeof r.guardadoEn !== "string") return false;
  if (typeof r.textoReporte !== "string") return false;

  const md = r.metadatos;
  if (!md || ["paciente", "terapeuta", "fecha", "sesion"].some((k) => typeof md[k] !== "string")) {
    return false;
  }

  const m = r.metricas;
  if (!m || typeof m !== "object") return false;
  const t = m.totales, d = m.distribucion, i = m.intensidad;
  if (!t || !d || !i) return false;

  if (["turnos", "terapeuta", "paciente", "sinClasificar", "cobertura"].some((k) => !esNumero(t[k]))) {
    return false;
  }
  for (const h of ["paciente", "terapeuta"]) {
    if (!d[h] || !esNumero(d[h].n) || !esNumero(d[h].pct)) return false;
  }
  if (
    !Array.isArray(m.emociones) ||
    m.emociones.some(
      (e) =>
        !e ||
        !Object.prototype.hasOwnProperty.call(ETIQUETAS_EMOCION, e.emocion) ||
        !esNumero(e.n) ||
        !esNumero(e.pct) ||
        !Array.isArray(e.evidencia) ||
        e.evidencia.some((x) => typeof x !== "string")
    )
  ) {
    return false;
  }
  if (!Array.isArray(i.serie) || i.serie.some((p) => !p || !esNumero(p.turno) || !esNumero(p.valor))) {
    return false;
  }
  if (!["inicial", "final", "maxima", "promedio"].every((k) => esNumeroONulo(i[k]))) return false;
  if (typeof i.tendencia !== "string" || typeof m.alianza !== "string") return false;
  if (!Array.isArray(m.alertas) || m.alertas.some((a) => !a || typeof a.mensaje !== "string")) {
    return false;
  }
  return true;
}

// ---------- Lectura y escritura ----------

// Devuelve la lista guardada (o [] si no hay nada o el almacenamiento falla)
function historialLeer() {
  try {
    const crudo = localStorage.getItem(CLAVE_HISTORIAL);
    if (!crudo) return [];
    const lista = JSON.parse(crudo);
    return Array.isArray(lista) ? lista.filter(esRegistroValido) : [];
  } catch (e) {
    return [];
  }
}

// Puede lanzar un error si el almacenamiento está bloqueado o lleno
function historialEscribir(lista) {
  localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(lista));
}

// ---------- Registros ----------

function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Una sesión se identifica por paciente + número de sesión
function claveRegistro(r) {
  return r.metadatos.paciente.trim().toLowerCase() + "|" + r.metadatos.sesion.trim();
}

function crearRegistro(metadatos, metricas, textoReporte) {
  return {
    id: nuevoId(),
    guardadoEn: new Date().toISOString(),
    metadatos: {
      paciente: String(metadatos.paciente),
      terapeuta: String(metadatos.terapeuta),
      fecha: String(metadatos.fecha),
      sesion: String(metadatos.sesion),
    },
    metricas: JSON.parse(JSON.stringify(metricas)), // copia independiente
    textoReporte: textoReporte,
  };
}

// ¿Ya hay una sesión guardada con el mismo paciente y número?
function historialExiste(registro) {
  const clave = claveRegistro(registro);
  return historialLeer().some((r) => claveRegistro(r) === clave);
}

// Guarda el registro. Si ya existía (mismo paciente y sesión), lo reemplaza.
// Devuelve "nueva" o "reemplazada".
function historialGuardar(registro) {
  const lista = historialLeer();
  const clave = claveRegistro(registro);
  const pos = lista.findIndex((r) => claveRegistro(r) === clave);

  if (pos >= 0) {
    registro.id = lista[pos].id;
    lista[pos] = registro;
  } else {
    lista.push(registro);
  }
  historialEscribir(lista);
  return pos >= 0 ? "reemplazada" : "nueva";
}

function historialBorrar(id) {
  historialEscribir(historialLeer().filter((r) => r.id !== id));
}

function historialVaciar() {
  localStorage.removeItem(CLAVE_HISTORIAL);
}

// ---------- Respaldo (exportar / importar un .json) ----------

function historialExportarJSON() {
  return JSON.stringify(
    { version: 1, exportadoEn: new Date().toISOString(), sesiones: historialLeer() },
    null,
    2
  );
}

// Mezcla un respaldo con el historial actual. Devuelve { nuevas, actualizadas, omitidas }.
function historialImportarJSON(texto) {
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch (e) {
    throw new Error("el archivo no es un JSON válido.");
  }

  const entrantes = Array.isArray(datos) ? datos : datos && datos.sesiones;
  if (!Array.isArray(entrantes)) throw new Error("el archivo no tiene el formato de un respaldo de TSA.");

  const lista = historialLeer();
  const resultado = { nuevas: 0, actualizadas: 0, omitidas: 0 };

  entrantes.forEach((r) => {
    if (!esRegistroValido(r)) {
      resultado.omitidas++;
      return;
    }
    const pos = lista.findIndex((x) => claveRegistro(x) === claveRegistro(r));
    if (pos < 0) {
      lista.push(r);
      resultado.nuevas++;
    } else if (r.guardadoEn > lista[pos].guardadoEn) {
      lista[pos] = r; // el del respaldo es más reciente
      resultado.actualizadas++;
    } else {
      resultado.omitidas++; // el que ya está es igual o más reciente
    }
  });

  historialEscribir(lista);
  return resultado;
}

// ============================================================
// PACIENTES: agrupación derivada del historial existente
// Agregar al final de history.js. No crea otro almacenamiento.
// ============================================================

// Normaliza espacios y mayúsculas para que "p001", "P001" y " P001 "
// se agrupen como el mismo identificador.
function normalizarClavePaciente(valor) {
  return String(valor || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("es-MX");
}

// Devuelve pacientes agrupados y sus sesiones.
// Cada objeto tiene: paciente, clave, sesiones y ultimaFecha.
function historialAgruparPorPaciente() {
  const grupos = new Map();

  historialLeer().forEach((registro) => {
    const nombre = String(registro.metadatos.paciente || "").trim();
    const clave = normalizarClavePaciente(nombre);
    if (!clave) return;

    if (!grupos.has(clave)) {
      grupos.set(clave, {
        paciente: nombre,
        clave,
        sesiones: [],
        ultimaFecha: registro.metadatos.fecha || "",
      });
    }

    const grupo = grupos.get(clave);
    grupo.sesiones.push(registro);

    if (registro.metadatos.fecha > grupo.ultimaFecha) {
      grupo.ultimaFecha = registro.metadatos.fecha;
    }
  });

  return Array.from(grupos.values()).sort((a, b) =>
    a.paciente.localeCompare(b.paciente, "es-MX", { sensitivity: "base" })
  );
}
