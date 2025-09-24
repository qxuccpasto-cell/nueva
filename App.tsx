import React, { useState, useCallback } from 'react';
import { analyzeClinicalNote } from './services/geminiService';
import { StructuredClinicalNote, DiagnosticoConProbabilidad } from './types';
import ClipboardIcon from './components/icons/ClipboardIcon';
import BrainCircuitIcon from './components/icons/BrainCircuitIcon';
import FilePlusIcon from './components/icons/FilePlusIcon';
import BookMarkedIcon from './components/icons/BookMarkedIcon';
import CheckCircleIcon from './components/icons/CheckCircleIcon';
import OutputSection from './components/OutputSection';

/**
 * Renders a string content as a bulleted list if it contains multiple lines,
 * or as a single paragraph if it contains only one line.
 * @param content The string content to render.
 */
const renderContentAsList = (content?: string) => {
  if (!content) return null;

  const items = content
    .split('\n')
    .map(item => item.trim())
    .filter(Boolean);

  if (items.length <= 1) {
    return <p>{items[0] || ''}</p>;
  }

  return (
    <ul>
      {items.map((item, index) => (
        // Remove leading markdown list characters that the AI might add
        <li key={index}>{item.replace(/^- |^\* /, '')}</li>
      ))}
    </ul>
  );
};

const App: React.FC = () => {
  const [note, setNote] = useState('');
  const [structuredNote, setStructuredNote] = useState<StructuredClinicalNote | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = useCallback(async () => {
    if (!note.trim()) {
      setError("Por favor, ingrese una nota clínica.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setStructuredNote(null);
    try {
      const result = await analyzeClinicalNote(note);
      setStructuredNote(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ocurrió un error desconocido.");
    } finally {
      setIsLoading(false);
    }
  }, [note]);

  const renderSubSection = (title: string, content?: string) => content && (
    <div className="mt-4">
      <h4 className="font-semibold text-slate-300">{title}</h4>
      {renderContentAsList(content)}
    </div>
  );
  
  const renderHipotesisSection = (hipotesis: { principal: DiagnosticoConProbabilidad; diferenciales: DiagnosticoConProbabilidad[] }) => (
    <div className="mt-4">
      <h4 className="font-semibold text-slate-300">Hipótesis Diagnóstica:</h4>
      <div className="mt-2 space-y-3">
        <div>
          <p className="font-medium text-slate-100">
            Principal:
          </p>
          <p>
            {hipotesis.principal.diagnostico}
            <span className="ml-2 inline-block font-semibold text-blue-800 bg-blue-200 px-2.5 py-0.5 rounded-full text-xs">
              {hipotesis.principal.probabilidad}
            </span>
          </p>
        </div>
        
        {hipotesis.diferenciales.length > 0 && (
            <div>
                <p className="font-medium text-slate-100">Diferenciales:</p>
                <ul className="space-y-1 mt-1">
                    {hipotesis.diferenciales.map((diag, index) => (
                        <li key={index} className="flex items-center">
                            <span>{diag.diagnostico}</span>
                            <span className="ml-2 inline-block font-medium text-slate-100 bg-slate-600 px-2.5 py-0.5 rounded-full text-xs">
                                {diag.probabilidad}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
        )}
      </div>
    </div>
  );


  return (
    <div className="min-h-screen bg-slate-900">
      <header className="bg-slate-800 border-b border-slate-700 sticky top-0 z-10">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-2xl font-bold text-slate-50 tracking-tight">
            Asistente Clínico de Urgencias
          </h1>
          <p className="text-sm text-slate-400">
            Optimice sus notas clínicas con análisis basado en evidencia.
          </p>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-8">
          
          {/* Input Panel */}
          <div className="lg:sticky lg:top-24 self-start">
            <div className="bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-700">
              <h2 className="text-lg font-semibold text-slate-100 mb-4">
                Nota Clínica Original
              </h2>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Pegue o escriba aquí la nota clínica para analizar..."
                className="w-full h-96 p-3 bg-slate-900 border border-slate-600 rounded-md text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150 ease-in-out text-sm"
                disabled={isLoading}
              />
              <button
                onClick={handleAnalyze}
                disabled={isLoading}
                className="mt-4 w-full inline-flex justify-center items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analizando...
                  </>
                ) : (
                  'Analizar y Estructurar Nota'
                )}
              </button>
            </div>
          </div>

          {/* Output Panel */}
          <div className="mt-8 lg:mt-0">
            {error && (
              <div className="bg-red-900/50 border-l-4 border-red-500 text-red-300 p-4 rounded-md" role="alert">
                <p className="font-bold">Error</p>
                <p>{error}</p>
              </div>
            )}

            {!isLoading && !structuredNote && !error && (
              <div className="text-center py-20 px-6 bg-slate-800 rounded-lg shadow-sm border border-slate-700">
                  <BrainCircuitIcon className="mx-auto h-12 w-12 text-slate-500" />
                  <h3 className="mt-2 text-lg font-medium text-slate-100">Esperando nota clínica</h3>
                  <p className="mt-1 text-sm text-slate-400">Los resultados del análisis aparecerán aquí.</p>
              </div>
            )}

            {structuredNote && (
              <div>
                <OutputSection icon={<ClipboardIcon />} title="I. Resumen Clínico Estructurado">
                  {renderSubSection("Motivo de Consulta:", structuredNote.resumenClinico.motivoConsulta)}
                  {renderSubSection("Enfermedad Actual:", structuredNote.resumenClinico.enfermedadActual)}
                  {renderSubSection("Antecedentes Relevantes:", structuredNote.resumenClinico.antecedentes)}
                  {renderSubSection("Examen Físico:", structuredNote.resumenClinico.examenFisico)}
                  {renderSubSection("Signos Vitales Completos:", structuredNote.resumenClinico.signosVitales)}
                </OutputSection>

                <OutputSection icon={<BrainCircuitIcon />} title="II. Análisis Clínico">
                  {renderHipotesisSection(structuredNote.analisisClinico.hipotesis)}
                  {renderSubSection("Compatibilidad con Fisiopatología:", structuredNote.analisisClinico.fisiopatologia)}
                  {renderSubSection("Riesgos Inmediatos / Signos de Alarma:", structuredNote.analisisClinico.riesgos)}
                  {renderSubSection("Justificación de Estudios:", structuredNote.analisisClinico.justificacionEstudios)}
                </OutputSection>

                <OutputSection icon={<FilePlusIcon />} title="III. Plan Diagnóstico y Terapéutico">
                  {renderSubSection("A. Estudios a Solicitar:", structuredNote.planTerapeutico.estudios)}
                  {renderSubSection("B. Infusiones:", structuredNote.planTerapeutico.medidasTerapeuticas.infusiones)}
                  {renderSubSection("C. Medicamentos:", structuredNote.planTerapeutico.medidasTerapeuticas.medicamentos)}
                  {renderSubSection("D. Cuidados de Enfermería:", structuredNote.planTerapeutico.medidasTerapeuticas.cuidadosEnfermeria)}
                  {renderSubSection("E. Disposición del Paciente:", structuredNote.planTerapeutico.disposicion)}
                </OutputSection>
                
                <OutputSection icon={<BookMarkedIcon />} title="IV. Fundamento en Medicina Basada en la Evidencia">
                  {renderContentAsList(structuredNote.fundamento)}
                </OutputSection>
                
                {structuredNote.controlCalidad && (
                  <OutputSection icon={<CheckCircleIcon />} title="Control de Calidad del Razonamiento Clínico">
                    {renderContentAsList(structuredNote.controlCalidad)}
                  </OutputSection>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;