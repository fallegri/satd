import { ResumenSemestre } from '@/lib/types'

interface ExecutiveSummaryProps {
  resumen: ResumenSemestre
}

/**
 * U3: etiquetas actualizadas (Alerta Temprana, Riesgo Alto, Riesgo Crítico).
 * U4: nota al pie con umbral 45% y Recall validado.
 */
export default function ExecutiveSummary({ resumen }: ExecutiveSummaryProps) {
  if (resumen.total_alumnos === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm p-6 text-center text-gray-400">
        No hay datos disponibles
      </div>
    )
  }

  const altoRiesgo = resumen.naranja + resumen.rojo
  const pctAlto = ((altoRiesgo / resumen.total_alumnos) * 100).toFixed(1)

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6">
      <h3 className="text-base font-semibold text-gray-700 mb-4">Resumen Ejecutivo</h3>
      <dl className="space-y-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-gray-500">Total de alumnos analizados</dt>
          <dd className="font-semibold text-gray-800">{resumen.total_alumnos}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-500">🟢 Sin Riesgo</dt>
          <dd className="font-semibold text-gray-800">{resumen.verde}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-500">🟡 Alerta Temprana</dt>
          <dd className="font-semibold text-gray-800">{resumen.amarillo}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-500">🟠 Riesgo Alto</dt>
          <dd className="font-semibold text-gray-800">{resumen.naranja}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-gray-500">🔴 Riesgo Crítico</dt>
          <dd className="font-semibold text-gray-800">{resumen.rojo}</dd>
        </div>
        <div className="flex justify-between border-t pt-3">
          <dt className="text-gray-500 font-medium">% en riesgo alto (naranja + rojo)</dt>
          <dd className="font-bold text-red-600">{pctAlto}%</dd>
        </div>
        <div className="flex justify-between items-center border-t pt-3">
          <dt className="text-gray-500 font-medium">Carrera con mayor riesgo</dt>
          <dd className="font-bold text-orange-600 flex items-center gap-1">
            <span aria-hidden="true">⚠️</span>
            {resumen.carrera_mayor_riesgo}
          </dd>
        </div>
      </dl>

      {/* U4: Indicador de umbral para transparencia del modelo */}
      <p className="mt-4 pt-3 border-t text-xs text-gray-400 text-center">
        Umbral de detección: 45% — Recall validado: 88.4%
      </p>
    </div>
  )
}
