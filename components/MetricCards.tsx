import { ResumenSemestre, NivelRiesgo, SEMAFORO_COLORES, SEMAFORO_ETIQUETAS, SEMAFORO_EMOJIS } from '@/lib/types'

interface MetricCardsProps {
  resumen: ResumenSemestre
}

// Iconos de forma para accesibilidad (daltonismo)
const SEMAFORO_SHAPES: Record<NivelRiesgo, string> = {
  verde:    '▲',   // triángulo apuntando arriba = todo bien
  amarillo: '◆',   // rombo = precaución
  naranja:  '■',   // cuadrado = alerta
  rojo:     '●',   // círculo rojo = crítico
}

const SEMAFORO_PATTERNS: Record<NivelRiesgo, string> = {
  verde:    'border-l-4 border-l-green-500',
  amarillo: 'border-l-4 border-l-yellow-500',
  naranja:  'border-l-4 border-l-orange-500',
  rojo:     'border-l-4 border-l-red-500',
}

const NIVELES: NivelRiesgo[] = ['verde', 'amarillo', 'naranja', 'rojo']

export default function MetricCards({ resumen }: MetricCardsProps) {
  const total = resumen.total_alumnos || 1
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {NIVELES.map((nivel) => {
        const count = resumen[nivel]
        const pct = ((count / total) * 100).toFixed(1)
        return (
          <div
            key={nivel}
            className={`bg-white rounded-xl p-5 shadow-sm ${SEMAFORO_PATTERNS[nivel]}`}
            style={{ backgroundColor: SEMAFORO_COLORES[nivel] + '11' }}
            role="status"
            aria-label={`${SEMAFORO_ETIQUETAS[nivel]}: ${count} alumnos, ${pct}%`}
          >
            {/* Fila superior: forma + emoji */}
            <div className="flex items-center justify-between mb-2">
              <span
                className="text-lg font-bold"
                style={{ color: SEMAFORO_COLORES[nivel] }}
                aria-hidden="true"
              >
                {SEMAFORO_SHAPES[nivel]}
              </span>
              <span className="text-2xl" aria-hidden="true">{SEMAFORO_EMOJIS[nivel]}</span>
            </div>
            <div className="text-2xl font-bold text-gray-800">{count}</div>
            <div className="text-sm font-medium text-gray-600 mt-0.5">{SEMAFORO_ETIQUETAS[nivel]}</div>
            <div className="text-xs text-gray-400 mt-1">{pct}% del total</div>
          </div>
        )
      })}
    </div>
  )
}
