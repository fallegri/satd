'use client'
import { useState } from 'react'
import { PerfilEstudiante, FiltrosTabla, NivelRiesgo, SEMAFORO_COLORES, SEMAFORO_ETIQUETAS, NIVELES_RIESGO } from '@/lib/types'

const SEMAFORO_SHAPES: Record<string, string> = {
  verde: '▲', amarillo: '◆', naranja: '■', rojo: '●',
}

interface ResultsTableProps {
  resultados: PerfilEstudiante[]
  filtros: FiltrosTabla
  onFiltrosChange: (filtros: Partial<FiltrosTabla>) => void
}

/**
 * Columnas corregidas (Bug 1 + U1):
 * - Nombres legibles en español
 * - Campos reales: promedio_parcial1, promedio_parcial2, materias_sin_parcial1,
 *   materias_sin_parcial2, promedio_clases_tardias
 * - Eliminado semaforo (Bug 3)
 */
const COLUMNAS: { key: keyof PerfilEstudiante; label: string; numeric: boolean }[] = [
  { key: 'ci_estudiante',           label: 'CI Estudiante',    numeric: false },
  { key: 'carrera',                 label: 'Carrera',          numeric: false },
  { key: 'promedio_parcial1',       label: 'Prom. Parcial 1',  numeric: true  },
  { key: 'promedio_parcial2',       label: 'Prom. Parcial 2',  numeric: true  },
  { key: 'materias_sin_parcial1',   label: 'Sin Parcial 1',    numeric: true  },
  { key: 'materias_sin_parcial2',   label: 'Sin Parcial 2',    numeric: true  },
  { key: 'promedio_clases_tardias', label: 'Clases Tardías',   numeric: true  },
  { key: 'probabilidad_abandono',   label: 'Probabilidad',     numeric: true  },
  { key: 'nivel_riesgo',            label: 'Nivel',            numeric: false },
]

const COLUMNAS_NUMERICAS = COLUMNAS.filter((c) => c.numeric).map((c) => c.key)

export default function ResultsTable({ resultados, filtros, onFiltrosChange }: ResultsTableProps) {
  const filtered = filtros.nivelRiesgo === 'todos'
    ? resultados
    : resultados.filter((r) => r.nivel_riesgo === filtros.nivelRiesgo)

  const sorted = [...filtered].sort((a, b) => {
    const aVal = a[filtros.columnaOrden] as number
    const bVal = b[filtros.columnaOrden] as number
    return filtros.direccionOrden === 'desc' ? bVal - aVal : aVal - bVal
  })

  const totalPages = Math.ceil(sorted.length / filtros.filasPorPagina)
  const paginated = sorted.slice(
    (filtros.pagina - 1) * filtros.filasPorPagina,
    filtros.pagina * filtros.filasPorPagina
  )

  function handleSort(col: keyof PerfilEstudiante) {
    if (!COLUMNAS_NUMERICAS.includes(col)) return
    onFiltrosChange({
      columnaOrden: col,
      direccionOrden: filtros.columnaOrden === col && filtros.direccionOrden === 'desc' ? 'asc' : 'desc',
      pagina: 1,
    })
  }

  function sortIcon(col: keyof PerfilEstudiante) {
    if (!COLUMNAS_NUMERICAS.includes(col)) return null
    if (filtros.columnaOrden !== col) return <span className="text-gray-300 ml-1">↕</span>
    return <span className="ml-1">{filtros.direccionOrden === 'desc' ? '↓' : '↑'}</span>
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <h3 className="text-base font-semibold text-gray-700">
          Resultados ({filtered.length} alumnos)
        </h3>
        <div className="flex items-center gap-2">
          <label htmlFor="filtro-nivel" className="text-sm text-gray-500">Filtrar por nivel:</label>
          <select
            id="filtro-nivel"
            value={filtros.nivelRiesgo}
            onChange={(e) => onFiltrosChange({ nivelRiesgo: e.target.value as NivelRiesgo | 'todos', pagina: 1 })}
            aria-label="Filtrar por nivel de riesgo"
            className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="todos">Todos</option>
            {NIVELES_RIESGO.map((n) => (
              <option key={n} value={n}>{SEMAFORO_ETIQUETAS[n]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm" role="table" aria-label="Tabla de resultados de riesgo">
          <thead>
            <tr className="bg-gray-50 text-gray-600 text-left">
              {COLUMNAS.map(({ key, label }) => (
                <th
                  key={key}
                  scope="col"
                  onClick={() => handleSort(key)}
                  className={`px-3 py-2 font-medium whitespace-nowrap ${COLUMNAS_NUMERICAS.includes(key) ? 'cursor-pointer hover:text-blue-600' : ''}`}
                  aria-sort={filtros.columnaOrden === key ? (filtros.direccionOrden === 'desc' ? 'descending' : 'ascending') : 'none'}
                >
                  {label}
                  {sortIcon(key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.map((perfil, i) => (
              <tr key={`${perfil.ci_estudiante}-${i}`} className="border-t border-gray-100 hover:bg-gray-50">
                <td className="px-3 py-2">{perfil.ci_estudiante}</td>
                <td className="px-3 py-2">{perfil.carrera}</td>
                <td className="px-3 py-2 text-right">{perfil.promedio_parcial1.toFixed(2)}</td>
                <td className="px-3 py-2 text-right">{perfil.promedio_parcial2.toFixed(2)}</td>
                <td className="px-3 py-2 text-right">{perfil.materias_sin_parcial1}</td>
                <td className="px-3 py-2 text-right">{perfil.materias_sin_parcial2}</td>
                <td className="px-3 py-2 text-right">{perfil.promedio_clases_tardias.toFixed(2)}</td>
                {/* U2: badge de probabilidad con color del nivel */}
                <td className="px-3 py-2 text-right">
                  <span
                    className="inline-block font-semibold"
                    style={{ color: SEMAFORO_COLORES[perfil.nivel_riesgo] }}
                  >
                    {(perfil.probabilidad_abandono * 100).toFixed(2)}%
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                    style={{
                      backgroundColor: SEMAFORO_COLORES[perfil.nivel_riesgo] + '22',
                      color: SEMAFORO_COLORES[perfil.nivel_riesgo],
                    }}
                  >
                    <span aria-hidden="true" className="font-bold">{SEMAFORO_SHAPES[perfil.nivel_riesgo]}</span>
                    {SEMAFORO_ETIQUETAS[perfil.nivel_riesgo]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
          <span>Página {filtros.pagina} de {totalPages}</span>
          <div className="flex gap-2">
            <button
              onClick={() => onFiltrosChange({ pagina: Math.max(1, filtros.pagina - 1) })}
              disabled={filtros.pagina === 1}
              className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              aria-label="Página anterior"
            >←</button>
            <button
              onClick={() => onFiltrosChange({ pagina: Math.min(totalPages, filtros.pagina + 1) })}
              disabled={filtros.pagina === totalPages}
              className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
              aria-label="Página siguiente"
            >→</button>
          </div>
        </div>
      )}
    </div>
  )
}
