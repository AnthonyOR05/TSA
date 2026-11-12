# TSA - Therapy Session Analyzer

## Autores

- **Institución:** Tecnológico Nacional de México, Instituto Tecnológico de Tijuana.
- **Departamento:** Sistemas y Computación.
- **Carrera:** Ingeniería en Sistemas Computacionales.
- **Asignatura:** Lenguajes y Autómatas II.
- **Proyecto:** Terapia Analizador de Sesiones (TSA).
- **Integrantes:** Fang Fang Alejandra y Ordoñez Marrufo Anthony.
- **Docente:** Luis Alfonso Gaxiola Vega.
- **Periodo:** agosto–diciembre de 2026.

## Descripción del proyecto

El **Terapia Analizador de Sesiones (TSA)** es un proyecto de intérprete de software enfocado en automatizar parte de la codificación y el análisis cualitativo de las interacciones verbales entre un terapeuta y un paciente psiquiátrico.

El sistema procesa archivos de texto preparados con un lenguaje de anotación diseñado para representar intervenciones, respuestas, estados emocionales, marcas temporales y códigos de evaluación. A partir de esa información, valida la estructura del archivo, procesa los datos y genera resultados organizados mediante indicadores y reportes.

TSA busca reducir el tiempo que normalmente se dedica a revisar transcripciones y clasificar manualmente las interacciones de una sesión.

## Problema que aborda

En el proceso tradicional, el análisis de una sesión puede requerir grabar la consulta, transcribirla y clasificar manualmente sus fragmentos mediante códigos establecidos. Cuando las sesiones son extensas o se deben revisar varias, este procedimiento puede consumir mucho tiempo y producir inconsistencias entre evaluaciones.

TSA propone utilizar un lenguaje formal de anotación y un intérprete que procese los archivos de texto de manera uniforme.

## Objetivo general

Desarrollar un intérprete de software llamado **Terapia Analizador de Sesiones (TSA)** que analice sesiones de terapia entre un terapeuta y un paciente psiquiátrico para facilitar el seguimiento terapéutico. El sistema procesa un archivo de texto escrito en un lenguaje diseñado para que el psicólogo pueda evaluar la sesión y obtener un resultado estructurado.

## Objetivos específicos

1. Diseñar la gramática formal y el lenguaje de anotación (DSL), definiendo su sintaxis, tokens y estructura léxica.
2. Permitir el registro estructurado de intervenciones, emociones, respuestas y severidad sintomática.
3. Implementar los analizadores léxico, sintáctico y semántico para validar los archivos de entrada.
4. Procesar los códigos de evaluación e identificar inconsistencias en los datos registrados.
5. Generar automáticamente reportes e indicadores, como frecuencia de intervenciones, tono emocional e índice de adherencia.
6. Producir información estructurada que facilite la revisión y el seguimiento de las sesiones.

## Características principales

- **Lenguaje de dominio específico (DSL):** utiliza una sintaxis compacta con palabras clave, identificadores de estados emocionales, marcas temporales y códigos de intervención.
- **Análisis del archivo:** procesa e interpreta el contenido de los archivos de texto.
- **Validación:** identifica errores de sintaxis, códigos inexistentes y delimitadores incorrectos.
- **Procesamiento semántico:** interpreta el significado de las estructuras válidas según las reglas definidas para el lenguaje.
- **Generación de resultados:** transforma los códigos en tablas, indicadores e informes comprensibles.
- **Posibilidad de ampliación:** contempla la incorporación de módulos de evaluación y actualizaciones de la gramática.

## Flujo general de trabajo

1. El profesional prepara la transcripción o anotación de la sesión en un archivo con el lenguaje TSA.
2. El usuario proporciona el archivo al intérprete.
3. El analizador léxico identifica los tokens del lenguaje.
4. El analizador sintáctico comprueba que la estructura cumpla con la gramática.
5. El análisis semántico revisa el significado y la consistencia de los elementos.
6. El sistema procesa la información válida y calcula los indicadores definidos.
7. TSA presenta un reporte estructurado para facilitar la revisión de la sesión.

## Ejemplo de entrada

El documento del proyecto presenta el siguiente ejemplo ilustrativo de una transcripción:

```text
TERAPEUTA: ¿Cómo se ha sentido durante esta semana?
PACIENTE: He tenido problemas para dormir y me he sentido preocupado.
TERAPEUTA: ¿Existe alguna situación específica que esté provocando esa preocupación?
PACIENTE: Principalmente los problemas relacionados con la escuela.
```

## Ejemplo de salida

El documento plantea una salida de ejemplo con información como:

```text
=== DIAGNOSTICO DE SESION 001 ===
Duración analizada:    3 min
Turnos del terapeuta: 3 (33% preguntas, 33% reflexiones, 33% afirmaciones)
Turnos del paciente: 3 (1 resistencia, 1 relato emocional, 1 cambio positivo)
Intensidad emocional: 7 -> 4 (tendencia descendente)
Indicador de alianza: Favorable
Alertas: Resistencia detectada en min 2, resuelta en min 3
```

Los valores anteriores son ilustrativos y muestran el tipo de información que el proyecto busca organizar; no representan resultados clínicos validados.

## Aplicaciones previstas

TSA se plantea como una herramienta de apoyo para actividades como:

- **Análisis de sesiones terapéuticas:** organizar diferentes tipos de intervenciones.
- **Seguimiento de pacientes:** comparar resultados estructurados de distintas sesiones.
- **Evaluación de interacciones:** facilitar la identificación de patrones de comunicación.
- **Reducción del trabajo manual:** automatizar parte de la clasificación de las transcripciones.
- **Generación de reportes:** producir información estructurada a partir de los datos anotados.
- **Investigación psicológica:** facilitar el procesamiento de transcripciones preparadas conforme a las reglas del sistema.

## Ventajas

- Reduce el tiempo dedicado a la tabulación e interpretación manual de códigos.
- Promueve una sintaxis uniforme entre sesiones y evaluadores.
- Genera resúmenes e indicadores después de procesar el archivo.
- Facilita la comparación de sesiones históricas.
- Disminuye parte del trabajo administrativo posterior a la consulta.

## Desventajas y limitaciones

- El personal debe aprender la sintaxis y las reglas del lenguaje TSA.
- Los archivos incompletos, ambiguos o mal formateados pueden ser rechazados por el intérprete.
- El análisis se basa en información textual y no evalúa directamente el lenguaje corporal, la prosodia ni las microexpresiones.
- La adopción puede ser difícil para profesionales acostumbrados a métodos manuales.
- Existe el riesgo de aceptar los resultados sin realizar una revisión crítica.

## Consideraciones de uso

TSA es una **herramienta de apoyo**, no un sustituto del psicólogo ni de la evaluación profesional. Los resultados deben ser revisados e interpretados por personal capacitado. El sistema organiza información codificada, pero no debe considerarse por sí mismo una fuente de diagnóstico clínico definitivo.

## Mejoras propuestas

- Simplificar y optimizar la sintaxis para facilitar su aprendizaje.
- Desarrollar una interfaz gráfica para cargar archivos `.tsa` y visualizar tablas, indicadores y reportes.
- Incorporar nuevos módulos de evaluación psicométrica.
- Actualizar la gramática conforme evolucionen los marcos y manuales de referencia aplicables.
- Mantener la supervisión profesional como parte indispensable de la interpretación de resultados.

## Conceptos técnicos relacionados

El proyecto aplica distintas etapas propias del desarrollo de intérpretes:

| Etapa | Función dentro de TSA |
|---|---|
| Análisis léxico | Identifica las unidades básicas o tokens del lenguaje. |
| Análisis sintáctico | Comprueba que los elementos respeten las reglas gramaticales. |
| Análisis semántico | Revisa el significado de las estructuras utilizadas. |
| Interpretación o procesamiento | Procesa las instrucciones y datos válidos. |
| Manejo de errores | Identifica entradas incorrectas y comunica el problema. |