import { GoogleGenAI, Type } from "@google/genai";
import { StructuredClinicalNote } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable is not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const getPrompt = (note: string) => `
Actúas como un asistente clínico de alto nivel para médicos de urgencias ya titulados. Tu tarea es analizar, estructurar y optimizar la siguiente nota clínica.

**Instrucciones estrictas:**

1.  **Formato de Salida:** Debes devolver la respuesta EXCLUSIVAMENTE en formato JSON. No incluyas texto antes o después del objeto JSON. La estructura del JSON debe ser la siguiente:
    \`\`\`json
    {
      "resumenClinico": {
        "motivoConsulta": "string",
        "enfermedadActual": "string",
        "antecedentes": "string",
        "examenFisico": "string",
        "signosVitales": "string"
      },
      "analisisClinico": {
        "hipotesis": {
            "principal": { "diagnostico": "string", "probabilidad": "string" },
            "diferenciales": [{ "diagnostico": "string", "probabilidad": "string" }]
        },
        "fisiopatologia": "string",
        "riesgos": "string",
        "justificacionEstudios": "string"
      },
      "planTerapeutico": {
        "estudios": "string",
        "medidasTerapeuticas": {
            "infusiones": "string",
            "medicamentos": "string",
            "cuidadosEnfermeria": "string"
        },
        "disposicion": "string"
      },
      "fundamento": "string",
      "controlCalidad": "string"
    }
    \`\`\`

2.  **Análisis y Contenido:**
    *   **resumenClinico:** Extrae y organiza la información de la nota de entrada en los campos correspondientes. Sé conciso y preciso.
    *   **analisisClinico:**
        *   **hipotesis:** Formula una hipótesis diagnóstica principal y al menos 2-3 diferenciales. **Para cada diagnóstico (principal y diferenciales), asigna una probabilidad estadística estimada (p. ej., '70-80%', '15-20%').**
        *   **fisiopatologia:** Explica la correlación entre los hallazgos y la fisiopatología subyacente.
        *   **riesgos:** Identifica explícitamente riesgos vitales inminentes o signos de alarma.
        *   **justificacionEstudios:** Justifica la necesidad de estudios complementarios en base a las hipótesis.
    *   **planTerapeutico:**
        *   **estudios**: Enumera los estudios paraclínicos y de imagen a solicitar, justificando cada uno.
        *   **medidasTerapeuticas**: Organiza el plan en pasos claros. Divide la indicación farmacológica en tres categorías distintas:
            *   **infusiones**: Detalla las infusiones IV (ej. cristaloides, vasopresores) con sus objetivos.
            *   **medicamentos**: Lista otros fármacos (dosis, vía, frecuencia), como antibióticos, analgésicos, etc.
            *   **cuidadosEnfermeria**: Especifica cuidados clave (monitorización, posición, control de diuresis, etc.).
        *   **disposicion**: Sugiere la disposición del paciente (alta, observación, hospitalización, UCI) y las interconsultas necesarias.
    *   **fundamento:** Basa TODAS tus recomendaciones en las siguientes fuentes OBLIGATORIAS: ATLS 11ª ed., Tintinalli 9ª ed., Rosen’s Emergency Medicine, Manual Washington de Urgencias, UpToDate, DynaMed, GPC Colombia, NICE, AHA, ESC, Harrison 21ª ed., Farreras. Cita la fuente específica para cada recomendación clave. Si no encuentras evidencia en estas fuentes, debes escribir textualmente: "No se encuentra evidencia suficiente en las fuentes obligatorias para fundamentar esta decisión."
    *   **controlCalidad:** Identifica y comenta brevemente cualquier inconsistencia clínica, error de interpretación, omisión en la exploración o solicitud de pruebas injustificadas en la nota original.

3.  **Lenguaje:** Utiliza un lenguaje técnico, directo y específico para médicos de urgencias. No simplifiques conceptos.

**Nota Clínica a Analizar:**
---
${note}
---
`;

const diagnosticoConProbabilidadSchema = {
    type: Type.OBJECT,
    properties: {
        diagnostico: { type: Type.STRING },
        probabilidad: { type: Type.STRING, description: "Probabilidad estimada, ej: '70-80%'" },
    },
    required: ["diagnostico", "probabilidad"],
};

const clinicalNoteSchema = {
  type: Type.OBJECT,
  properties: {
    resumenClinico: {
      type: Type.OBJECT,
      properties: {
        motivoConsulta: { type: Type.STRING, description: "Motivo principal de la consulta." },
        enfermedadActual: { type: Type.STRING, description: "Descripción detallada de la enfermedad actual." },
        antecedentes: { type: Type.STRING, description: "Antecedentes médicos relevantes del paciente." },
        examenFisico: { type: Type.STRING, description: "Hallazgos del examen físico." },
        signosVitales: { type: Type.STRING, description: "Signos vitales completos." },
      },
      required: ["motivoConsulta", "enfermedadActual", "antecedentes", "examenFisico", "signosVitales"]
    },
    analisisClinico: {
      type: Type.OBJECT,
      properties: {
        hipotesis: { 
            type: Type.OBJECT,
            properties: {
                principal: diagnosticoConProbabilidadSchema,
                diferenciales: {
                    type: Type.ARRAY,
                    items: diagnosticoConProbabilidadSchema,
                },
            },
            required: ["principal", "diferenciales"],
         },
        fisiopatologia: { type: Type.STRING, description: "Compatibilidad de síntomas con la fisiopatología." },
        riesgos: { type: Type.STRING, description: "Riesgos inmediatos o signos de alarma." },
        justificacionEstudios: { type: Type.STRING, description: "Justificación para los estudios complementarios." },
      },
      required: ["hipotesis", "fisiopatologia", "riesgos", "justificacionEstudios"]
    },
    planTerapeutico: {
      type: Type.OBJECT,
      properties: {
        estudios: { type: Type.STRING, description: "Estudios a solicitar." },
        medidasTerapeuticas: {
          type: Type.OBJECT,
          properties: {
            infusiones: { type: Type.STRING, description: "Infusiones IV y sus objetivos." },
            medicamentos: { type: Type.STRING, description: "Otros fármacos (dosis, vía, frecuencia)." },
            cuidadosEnfermeria: { type: Type.STRING, description: "Cuidados de enfermería clave." },
          },
          required: ["infusiones", "medicamentos", "cuidadosEnfermeria"],
        },
        disposicion: { type: Type.STRING, description: "Disposición del paciente (alta, hospitalización, UCI, etc.)." },
      },
      required: ["estudios", "medidasTerapeuticas", "disposicion"]
    },
    fundamento: { type: Type.STRING, description: "Fundamento basado en evidencia." },
    controlCalidad: { type: Type.STRING, description: "Análisis de calidad del razonamiento clínico de la nota original." },
  },
  required: ["resumenClinico", "analisisClinico", "planTerapeutico", "fundamento", "controlCalidad"]
};


export const analyzeClinicalNote = async (note: string): Promise<StructuredClinicalNote> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: getPrompt(note),
      config: {
        responseMimeType: "application/json",
        responseSchema: clinicalNoteSchema,
      },
    });

    const text = response.text;
    
    const cleanedJsonString = text.replace(/^```json\n/, '').replace(/\n```$/, '');

    const parsedData: StructuredClinicalNote = JSON.parse(cleanedJsonString);
    return parsedData;

  } catch (error) {
    console.error("Error analyzing clinical note:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to analyze note: ${error.message}`);
    }
    throw new Error("An unknown error occurred during analysis.");
  }
};