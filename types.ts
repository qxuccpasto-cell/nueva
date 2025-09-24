export interface DiagnosticoConProbabilidad {
  diagnostico: string;
  probabilidad: string; // e.g., "70-80%"
}

export interface StructuredClinicalNote {
  resumenClinico: {
    motivoConsulta: string;
    enfermedadActual: string;
    antecedentes: string;
    examenFisico: string;
    signosVitales: string;
  };
  analisisClinico: {
    hipotesis: {
      principal: DiagnosticoConProbabilidad;
      diferenciales: DiagnosticoConProbabilidad[];
    };
    fisiopatologia: string;
    riesgos: string;
    justificacionEstudios: string;
  };
  planTerapeutico: {
    estudios: string;
    medidasTerapeuticas: {
      infusiones: string;
      medicamentos: string;
      cuidadosEnfermeria: string;
    };
    disposicion: string;
  };
  fundamento: string;
  controlCalidad?: string; // Optional field
}
