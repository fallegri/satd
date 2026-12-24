// Nivel de riesgo semafórico
export type NivelRiesgo = 'verde' | 'amarillo' | 'naranja' | 'rojo';

// Colores del semáforo
export const SEMAFORO_COLORES: Record<NivelRiesgo, string> = {
  verde:    '#22c55e',
  amarillo: '#eab308',
  naranja:  '#f97316',
  rojo:     '#ef4444',
};

// Emojis del semáforo
export const SEMAFORO_EMOJIS: Record<NivelRiesgo, string> = {
  verde:    '🟢',
  amarillo: '🟡',
  naranja:  '🟠',
  rojo:     '🔴',
};

// Etiquetas en español — U3: etiquetas más precisas
export const SEMAFORO_ETIQUETAS: Record<NivelRiesgo, string> = {
  verde:    'Sin Riesgo',
  amarillo: 'Alerta Temprana',  // antes: "Riesgo Bajo" — más preciso
  naranja:  'Riesgo Alto',      // antes: "Riesgo Medio"
  rojo:     'Riesgo Crítico',   // antes: "Riesgo Alto"
};

/**
 * Un perfil de estudiante con su predicción.
 *
 * Bug 1 corregido: campos reales que calcula Python (promedio_parcial1, etc.)
 * en lugar de los inexistentes promedio_nota / promedio_asistencia / materias_reprobadas.
 *
 * Bug 3 corregido: eliminado campo `semaforo` duplicado de nivel_riesgo.
 */
export interface PerfilEstudiante {
  ci_estudiante:           string;
  carrera:                 string;
  promedio_parcial1:       number;   // promedio de notas del primer parcial
  promedio_parcial2:       number;   // promedio de notas del segundo parcial
  materias_sin_parcial1:   number;   // cantidad de materias sin nota en parcial 1
  materias_sin_parcial2:   number;   // cantidad de materias sin nota en parcial 2
  promedio_clases_tardias: number;   // promedio de clases con inasistencia injustificada
  probabilidad_abandono:   number;   // rango [0, 1], redondeado a 4 decimales
  nivel_riesgo:            NivelRiesgo;
  // Bug 3: 'semaforo' eliminado — era duplicado string de nivel_riesgo
}

// Resumen ejecutivo del semestre
export interface ResumenSemestre {
  total_alumnos:        number;
  verde:                number;
  amarillo:             number;
  naranja:              number;
  rojo:                 number;
  carrera_mayor_riesgo: string;
}

// Respuesta exitosa de POST /api/predict
export interface PredictResponse {
  resultados: PerfilEstudiante[];
  resumen:    ResumenSemestre;
}

// Estado de la aplicación en el frontend
export type AppState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: PredictResponse }
  | { status: 'error'; message: string; code?: number };

// Filtros activos en la tabla de resultados
export interface FiltrosTabla {
  nivelRiesgo:     NivelRiesgo | 'todos';
  columnaOrden:    keyof PerfilEstudiante;
  direccionOrden:  'asc' | 'desc';
  pagina:          number;
  filasPorPagina:  number;
}

// Niveles de riesgo en orden de severidad
export const NIVELES_RIESGO: NivelRiesgo[] = ['verde', 'amarillo', 'naranja', 'rojo'];
