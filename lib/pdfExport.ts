'use client'
import { PredictResponse, PerfilEstudiante, NivelRiesgo, SEMAFORO_COLORES, SEMAFORO_ETIQUETAS } from './types'

/**
 * Exporta el reporte SAT-UDI como PDF usando jsPDF + jspdf-autotable.
 *
 * Reemplaza WeasyPrint del servidor (Bug 4 y arquitectura Vercel).
 * El PDF se genera íntegramente en el navegador, sin llamadas al servidor.
 *
 * Columnas correctas (Bug 1 y Bug 4 corregidos):
 *   CI, Carrera, P1, P2, Sin P1, Sin P2, Clases Tardías, Probabilidad, Nivel
 */
export async function exportarPdf(data: PredictResponse): Promise<void> {
  // Importación dinámica para evitar SSR (jsPDF usa APIs del browser)
  const { default: jsPDF } = await import('jspdf')
  const autoTable = (await import('jspdf-autotable')).default

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
  const fecha = new Date().toLocaleDateString('es-ES', {
    day: '2-digit', month: 'long', year: 'numeric',
  })
  const { resultados, resumen } = data

  // ── Encabezado ────────────────────────────────────────────────────────────
  doc.setFontSize(16)
  doc.setTextColor(79, 70, 229) // brand-600
  doc.text('SAT-UDI — Sistema de Alerta Temprana', 14, 18)

  doc.setFontSize(10)
  doc.setTextColor(100)
  doc.text(`Generado el ${fecha}`, 14, 25)

  // Nota del umbral (U4)
  doc.setFontSize(8)
  doc.setTextColor(120)
  doc.text('Umbral de detección: 45%  —  Recall validado: 88.4%', 14, 30)

  // ── Resumen ejecutivo ─────────────────────────────────────────────────────
  doc.setFontSize(12)
  doc.setTextColor(31, 41, 55)
  doc.text('Resumen Ejecutivo', 14, 40)

  const altoRiesgo = resumen.naranja + resumen.rojo
  const pctAlto = resumen.total_alumnos > 0
    ? ((altoRiesgo / resumen.total_alumnos) * 100).toFixed(1)
    : '0.0'

  autoTable(doc, {
    startY: 44,
    head: [['Métrica', 'Valor']],
    body: [
      ['Total de alumnos analizados', String(resumen.total_alumnos)],
      ['🟢 Sin Riesgo',               String(resumen.verde)],
      ['🟡 Alerta Temprana',          String(resumen.amarillo)],
      ['🟠 Riesgo Alto',              String(resumen.naranja)],
      ['🔴 Riesgo Crítico',           String(resumen.rojo)],
      ['% en riesgo alto (naranja + rojo)', `${pctAlto}%`],
      ['Carrera con mayor riesgo',    resumen.carrera_mayor_riesgo],
    ],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [79, 70, 229] },
    columnStyles: { 0: { cellWidth: 80 }, 1: { cellWidth: 40 } },
    margin: { left: 14 },
    tableWidth: 120,
  })

  // ── Tabla de alertas (naranja y rojo) ─────────────────────────────────────
  const alertas = resultados.filter((r) =>
    r.nivel_riesgo === 'naranja' || r.nivel_riesgo === 'rojo'
  )

  const finalY = (doc as any).lastAutoTable?.finalY ?? 90
  doc.setFontSize(12)
  doc.setTextColor(31, 41, 55)
  doc.text(`Alertas de Riesgo (${alertas.length} alumnos)`, 14, finalY + 12)

  const NIVEL_COLORS: Record<NivelRiesgo, [number, number, number]> = {
    verde:    [34,  197, 94],
    amarillo: [234, 179,  8],
    naranja:  [249, 115, 22],
    rojo:     [239,  68, 68],
  }

  autoTable(doc, {
    startY: finalY + 16,
    head: [[
      'CI Estudiante', 'Carrera',
      'Prom. P1', 'Prom. P2',
      'Sin P1', 'Sin P2',
      'Cl. Tardías', 'Prob. (%)', 'Nivel',
    ]],
    body: alertas.map((r) => [
      r.ci_estudiante,
      r.carrera,
      r.promedio_parcial1.toFixed(2),
      r.promedio_parcial2.toFixed(2),
      String(r.materias_sin_parcial1),
      String(r.materias_sin_parcial2),
      r.promedio_clases_tardias.toFixed(2),
      `${(r.probabilidad_abandono * 100).toFixed(2)}%`,
      SEMAFORO_ETIQUETAS[r.nivel_riesgo],
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [79, 70, 229] },
    bodyStyles: { textColor: [31, 41, 55] },
    // U2: color de probabilidad según nivel de riesgo
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 8) {
        const nivel = alertas[data.row.index]?.nivel_riesgo as NivelRiesgo
        if (nivel && NIVEL_COLORS[nivel]) {
          data.cell.styles.textColor = NIVEL_COLORS[nivel]
          data.cell.styles.fontStyle = 'bold'
        }
      }
    },
    margin: { left: 14, right: 14 },
  })

  // ── Pie de página ─────────────────────────────────────────────────────────
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(7)
    doc.setTextColor(150)
    doc.text(
      `SAT-UDI v2  —  Página ${i} de ${pageCount}  —  Confidencial`,
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: 'center' }
    )
  }

  // ── Descarga ──────────────────────────────────────────────────────────────
  const fechaArchivo = new Date().toISOString().split('T')[0]
  doc.save(`reporte_sat_udi_${fechaArchivo}.pdf`)
}
