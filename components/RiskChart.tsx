'use client'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { ResumenSemestre, NivelRiesgo, SEMAFORO_COLORES, SEMAFORO_ETIQUETAS } from '@/lib/types'

interface RiskChartProps {
  resumen: ResumenSemestre
  filtroActivo: NivelRiesgo | 'todos'
}

const NIVELES: NivelRiesgo[] = ['verde', 'amarillo', 'naranja', 'rojo']

export default function RiskChart({ resumen, filtroActivo }: RiskChartProps) {
  const data = NIVELES.map((nivel) => ({
    name: SEMAFORO_ETIQUETAS[nivel],
    value: resumen[nivel],
    nivel,
  })).filter((d) => d.value > 0)

  const total = resumen.total_alumnos || 1

  return (
    <div className="bg-white rounded-2xl shadow-sm p-6" role="img" aria-label="Gráfico de distribución de riesgo">
      <h3 className="text-base font-semibold text-gray-700 mb-4">Distribución de Riesgo</h3>
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry) => (
              <Cell
                key={entry.nivel}
                fill={SEMAFORO_COLORES[entry.nivel as NivelRiesgo]}
                opacity={filtroActivo === 'todos' || filtroActivo === entry.nivel ? 1 : 0.3}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value} (${((value / total) * 100).toFixed(1)}%)`,
              name,
            ]}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  )
}
