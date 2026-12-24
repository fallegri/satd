/**
 * Genera y descarga un archivo CSV de plantilla para el usuario.
 *
 * Columnas requeridas (obligatorias para que el sistema funcione):
 *   Ci Estudiante, Sigla Maestra, Cantidad S/R, Carrera
 *
 * Columnas opcionales (mejoran la predicción si están disponibles):
 *   Parcial1, Parcial2, Nota Acumulada, Porcentaje Asistencia, ABANDONO
 *
 * El archivo incluye 3 filas de ejemplo para que el usuario entienda
 * el formato y los tipos de datos esperados.
 */
export function descargarTemplateCsv(): void {
  const BOM = '\uFEFF' // UTF-8 BOM para compatibilidad con Excel

  const headers = [
    'Ci Estudiante',
    'Sigla Maestra',
    'Carrera',
    'Cantidad S/R',
    'Parcial1',
    'Parcial2',
    'Nota Acumulada',
    'Porcentaje Asistencia',
  ].join(';')

  // 3 filas de ejemplo representativas
  const ejemplos = [
    ['12345678', 'SIS-101', 'Ingenieria de Sistemas', '0',  '75', '68', '71.5', '92'].join(';'),
    ['23456789', 'DIS-202', 'Diseño Grafico',         '3',  '52', '48', '50.0', '71'].join(';'),
    ['34567890', 'RED-305', 'Telecomunicaciones',     '8',  '30', '',   '30.0', '55'].join(';'),
  ]

  const csv = BOM + [headers, ...ejemplos].join('\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url  = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href     = url
  link.download = 'plantilla_sat_udi.csv'
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
