# Gramática de TSA (Terapia Analizador de Sesiones)

TSA recibe una **conversación en texto plano** entre un terapeuta y un paciente. El archivo no trae anotaciones: el intérprete clasifica cada turno, estima la intensidad emocional y genera un diagnóstico estructurado.

```
conversación (.txt) → lexer → parser → semántico (clasificación) → métricas → diagnóstico
```

---

## 1. Decisiones del lenguaje

| Decisión | Valor |
|---|---|
| Archivo de entrada | Texto plano `.txt` (o `.tsa`), UTF-8 |
| Un turno por | Línea |
| Hablantes válidos | `TERAPEUTA`, `PACIENTE` (no distingue mayúsculas/minúsculas) |
| Separador | `:` inmediatamente después del hablante |
| Comentarios | Líneas que empiezan con `#` (se ignoran) |
| Líneas en blanco | Se ignoran |
| Unidad de tiempo | **Turno** (se numeran desde 1, sin contar comentarios ni líneas en blanco) |
| Escala de intensidad | Entero de 0 a 10 |
| Turno sin coincidencias | Se marca `SIN_CLASIFICAR` (no se inventa una categoría) |

---

## 2. Gramática léxica (tokens)

| Token | Patrón | Ejemplo |
|---|---|---|
| `HABLANTE` | `TERAPEUTA` o `PACIENTE` (sin distinguir mayúsculas), al inicio de línea | `PACIENTE` |
| `DOS_PUNTOS` | `:` | `:` |
| `PALABRA` | letras (incluye acentos, `ñ`, `ü`) y dígitos, uno o más | `preocupado`, `3` |
| `SIGNO` | uno de `¿ ? ¡ ! , . ; - ( ) " '` | `?` |
| `NEWLINE` | salto de línea (`\n` o `\r\n`) | |
| `EOF` | fin del archivo | |

Reglas del lexer:

- Los espacios y tabuladores entre tokens se ignoran.
- Las líneas que empiezan con `#` y las líneas en blanco se ignoran por completo.
- Todo token guarda: **tipo, valor, línea y columna**.
- Para clasificar, las palabras se normalizan: minúsculas y sin acentos (`Sentí` → `senti`).
- Cualquier carácter que no encaje en ningún patrón produce el error `L01`.

---

## 3. Gramática sintáctica (EBNF)

```ebnf
archivo = { linea } , EOF ;

linea   = HABLANTE , DOS_PUNTOS , texto , NEWLINE ;

texto   = elemento , { elemento } ;

elemento = PALABRA | SIGNO | DOS_PUNTOS ;
```

Un turno es válido si empieza con un hablante reconocido, tiene `:` y contiene al menos una `PALABRA` o `SIGNO` después. Los `:` adicionales dentro del texto se aceptan (por ejemplo, "la hora: 5").

---

## 4. Categorías de clasificación

### Turnos del terapeuta

| Categoría | Regla |
|---|---|
| `PREGUNTA` | Contiene `?` o `¿` |
| `REFLEXION` | Contiene alguna frase de la tabla de reflexión |
| `AFIRMACION` | Contiene alguna frase de la tabla de afirmación |

Orden de evaluación: `PREGUNTA`, `REFLEXION`, `AFIRMACION`. Si ninguna aplica: `SIN_CLASIFICAR`.

### Turnos del paciente

| Categoría | Significado |
|---|---|
| `RESISTENCIA` | Rechazo, desánimo o negativa frente a la terapia |
| `CAMBIO_POSITIVO` | Disposición, mejoría o insight |
| `RELATO_EMOCIONAL` | Describe emociones, síntomas o situaciones |

Orden de evaluación: `RESISTENCIA`, `CAMBIO_POSITIVO`, `RELATO_EMOCIONAL`. Va en ese orden porque "me siento mejor" también contiene "me siento". Si ninguna aplica: `SIN_CLASIFICAR`.

---

## 5. Diccionario inicial

Las frases se buscan sobre el texto normalizado. **Las frases más largas se prueban primero.**

| Categoría | Palabras o frases |
|---|---|
| `REFLEXION` | `parece que`, `suena a`, `entiendo que`, `lo que escucho`, `si entiendo bien` |
| `AFIRMACION` | `gracias por`, `es normal`, `esta bien`, `buen trabajo`, `tiene sentido`, `es valido` |
| `RESISTENCIA` | `no quiero`, `no sirve`, `para que`, `no tiene caso`, `no voy a`, `ya intente todo` |
| `CAMBIO_POSITIVO` | `creo que puedo`, `me ayudo`, `me siento mejor`, `voy a intentar`, `tiene razon`, `quiero intentar` |
| `RELATO_EMOCIONAL` | `me siento`, `me he sentido`, `problemas para`, `preocupado`, `preocupada`, `ansioso`, `ansiosa`, `triste`, `miedo`, `angustia`, `estres`, `estresado`, `estresada`, `no puedo mas`, `desesperado`, `desesperada` |

**Negación:** si `no` o `nunca` (incluye `ya no`) aparece hasta 2 palabras antes de una frase de `RELATO_EMOCIONAL` o `CAMBIO_POSITIVO`, esa coincidencia no cuenta (ejemplos: "no estoy triste", "no me siento mejor"). Una coincidencia pegada a una negada también se niega ("no me siento triste"), y un signo de puntuación corta la negación ("no sé, me siento triste" sí cuenta). `RESISTENCIA` no se niega porque sus frases ya incluyen la negación ("no quiero").

---

## 6. Intensidad emocional (solo turnos del paciente)

Cada turno del paciente recibe un número de 0 a 10.

1. Se toma el **mayor peso** de las palabras detectadas en la tabla.
2. Si no hay palabras con peso, se usa el valor base de su categoría.
3. Si aparece `muy`, `mucho` o `demasiado`, se suma 1 (máximo 10).

| Palabra o frase | Peso |
|---|---|
| `no puedo mas`, `desesperado`, `desesperada`, `ya no tiene caso` | 9 |
| `angustia`, `miedo` | 7 |
| `ansioso`, `ansiosa`, `estres`, `estresado`, `estresada` | 6 |
| `preocupado`, `preocupada`, `triste` | 5 |
| `problemas para` | 4 |

| Categoría | Valor base |
|---|---|
| `RESISTENCIA` | 6 |
| `RELATO_EMOCIONAL` | 5 |
| `CAMBIO_POSITIVO` | 2 |
| `SIN_CLASIFICAR` | 0 |

**Tendencia:** se compara la intensidad del primer turno del paciente con la del último: si baja, es `descendente`; si sube, `ascendente`; si es igual, `estable`. Solo cuentan los turnos del paciente que se pudieron clasificar (un turno `SIN_CLASIFICAR` no entra en la serie).

### Emoción detectada

Cada turno clasificado del paciente recibe como máximo una emoción: `ANSIEDAD`, `TRISTEZA`, `DESESPERANZA`, `FRUSTRACION`, `CULPA` o `ESPERANZA`. Se elige la de la frase con mayor peso en la tabla de intensidad (si hay empate, la que aparece primero) y se respeta la negación. Si ninguna frase coincide, el turno no tiene emoción. Las frases de cada emoción están en `catalogs.js`.

---

## 7. Indicadores y alertas

**Indicador de alianza**

| Resultado | Condición |
|---|---|
| `Favorable` | Hay al menos un `CAMBIO_POSITIVO` y toda `RESISTENCIA` fue resuelta |
| `Neutral` | No hay `CAMBIO_POSITIVO` ni `RESISTENCIA` |
| `En riesgo` | Hay una `RESISTENCIA` sin resolver al final de la sesión |

**Alertas**

- Se genera una alerta cuando aparece un turno `RESISTENCIA` (se registra el número de turno).
- Se marca como **resuelta** cuando después aparece un turno `CAMBIO_POSITIVO`.
- Se genera una alerta de **intensidad alta** si algún turno del paciente llega a 8 o más.

---

## 8. Catálogo de errores

Todo error incluye **código, línea y columna**.

| Código | Fase | Cuándo ocurre | Mensaje |
|---|---|---|---|
| `L01` | Léxico | Carácter no reconocido | `Carácter inesperado '@'` |
| `P01` | Sintáctico | La línea no empieza con un hablante válido | `Se esperaba TERAPEUTA o PACIENTE` |
| `P02` | Sintáctico | Falta `:` después del hablante | `Se esperaba ':' después del hablante` |
| `P03` | Sintáctico | El turno no tiene texto | `El turno no tiene texto` |
| `S01` | Semántico (advertencia) | Turno que no coincide con ninguna regla | `Turno sin clasificar` |
| `S02` | Semántico | El archivo no contiene turnos | `El archivo no contiene ninguna conversación` |

`S01` es una advertencia: no detiene el análisis, pero aparece en el reporte.

---

## 9. Ejemplo de entrada

```
# Sesión 001
TERAPEUTA: ¿Cómo se ha sentido durante esta semana?
PACIENTE: He tenido problemas para dormir y me he sentido preocupado.
TERAPEUTA: Parece que la preocupación te está afectando el descanso.
PACIENTE: No sé, para qué sirve hablar de esto, no tiene caso.
TERAPEUTA: Es normal dudar al inicio, gracias por decirlo.
PACIENTE: Creo que puedo intentarlo, me siento mejor al hablarlo.
```

## 10. Ejemplo de salida

```
=== DIAGNOSTICO DE SESION 001 ===
Turnos analizados:     6
Turnos del terapeuta:  3 (1 pregunta, 1 reflexion, 1 afirmacion)
Turnos del paciente:   3 (1 resistencia, 1 relato emocional, 1 cambio positivo)
Intensidad emocional:  5 -> 2 (tendencia descendente)
Indicador de alianza:  Favorable
Alertas:               Resistencia detectada en turno 4, resuelta en turno 6
```

> El diagnóstico es una **sugerencia** basada en reglas. No sustituye el juicio clínico.

## 11. Ejemplo con errores

```
TERAPEUTA ¿Cómo está?
DOCTOR: Cuénteme más.
PACIENTE:
PACIENTE: Me siento mal @ hoy.
```

| Línea | Error esperado |
|---|---|
| 1 | `P02` Se esperaba ':' después del hablante |
| 2 | `P01` Se esperaba TERAPEUTA o PACIENTE |
| 3 | `P03` El turno no tiene texto |
| 4 | `L01` Carácter inesperado '@' (columna 25) |

---

## 12. Cómo ampliar el lenguaje

Las tablas de la sección 5 y 6 son datos, no lógica. Para agregar frases o categorías (por ejemplo, módulos basados en DSM-5 o CIE-11) se editan los catálogos sin modificar el lexer ni el parser.