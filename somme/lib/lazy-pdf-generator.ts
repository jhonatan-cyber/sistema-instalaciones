/**
 * Lazy PDF Generator for production builds
 * Only imported when needed (export/download functionality)
 * Reduces bundle by ~200KB
 */

export async function generatePDFAsync() {
  const jsPDFModule = await import('jspdf')
  const autoTableModule = await import('jspdf-autotable')
  return { 
    jsPDF: jsPDFModule.default, 
    autoTable: autoTableModule.default 
  }
}

/**
 * Generate PDF Report (lazy loaded)
 */
export async function generateReportPDF(
  title: string,
  data: unknown[],
  columns: Array<{ label: string; key: string }>,
  filename: string = 'report.pdf'
) {
  const jsPDFModule = await import('jspdf')
  const autoTableModule = await import('jspdf-autotable')
  const pdf = new jsPDFModule.default()
  
  // Add title
  pdf.setFontSize(16)
  pdf.text(title, 14, 22)
  
  // Add timestamp
  pdf.setFontSize(10)
  pdf.text(`Generado: ${new Date().toLocaleString('es-BO')}`, 14, 32)
  
  // Add table
  ;(pdf as unknown as { autoTable: (opts: unknown) => void }).autoTable({
    head: [(columns as Array<{ label: string }>).map(c => c.label)],
    body: (data as unknown as Array<Record<string, unknown>>).map(row => (columns as Array<{ key: string }>).map(c => row[c.key])),
    startY: 42,
    margin: { top: 40, right: 14, bottom: 14, left: 14 },
  })
  
  // Download
  pdf.save(filename)
}

/**
 * Generate Cash Record PDF
 */
export async function generateCashReportPDF(
  recordData: Record<string, unknown>,
  salesData: unknown[],
  filename: string = 'caja.pdf'
) {
  const jsPDFModule = await import('jspdf')
  const autoTableModule = await import('jspdf-autotable')
  const pdf = new jsPDFModule.default('l', 'mm', 'a4') // landscape
  
  // Header
  pdf.setFontSize(14)
  pdf.text('Reporte de Caja', 14, 20)
  
  // Info
  pdf.setFontSize(10)
  pdf.text(`Fecha: ${new Date().toLocaleString('es-BO')}`, 14, 30)
  pdf.text(`Responsable: ${recordData.user}`, 14, 38)
  
  // Summary
  pdf.setFontSize(11)
  pdf.text(`Monto Inicial: ${recordData.initialAmount}`, 14, 48)
  pdf.text(`Monto Final: ${recordData.finalAmount}`, 14, 56)
  pdf.text(`Diferencia: ${recordData.difference}`, 14, 64)
  
// Sales table
  ;(pdf as unknown as { autoTable: (opts: {
    head: string[][]
    body: string[][]
    startY?: number
  }) => void }).autoTable({
    head: [['ID', 'Cliente', 'Monto', 'M\u00e9todo', 'Hora']],
    body: salesData.map(s => {
      const row = s as Record<string, unknown>
      return [row.id, row.client, row.amount, row.method, row.time].map(String)
    }),
    startY: 75,
  })
  
  pdf.save(filename)
}
