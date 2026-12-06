import { Workbook } from 'exceljs'
import { saveAs } from 'file-saver'
type QuoteRequestRecord = {
  id: string;
  code: string;
  quotationId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerAddress: string | null;
  company: string | null;
  projectType: string;
  installationRequired: boolean;
  status: string;
  source: string;
  notes: string | null;
  statusNotes: string | null;
  processedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    productName: string;
    productCode?: string | null;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    notes?: string | null;
  }>;
  processedBy?: {
    id: string;
    firstName: string;
    lastName: string;
  } | null;
}

export interface ExportOptions {
  requests: QuoteRequestRecord[]
  includeItems: boolean
  includeContactInfo: boolean
  includeStatusHistory: boolean
  filename?: string
}

export async function exportQuoteRequestsToExcel(options: ExportOptions) {
  const {
    requests,
    includeItems = true,
    includeContactInfo = true,
    includeStatusHistory = false,
    filename = `solicitudes-cotizacion-${new Date().toISOString().split('T')[0]}`
  } = options

  const workbook = new Workbook()
  workbook.creator = 'Sistema Somme'
  workbook.created = new Date()

  // Hoja principal de solicitudes
  const worksheet = workbook.addWorksheet('Solicitudes de Cotización')

  // Configurar columnas principales
  const columns = [
    { header: 'Código', key: 'code', width: 15 },
    { header: 'Cliente', key: 'customerName', width: 25 },
    { header: 'Email', key: 'customerEmail', width: 30 },
    { header: 'Teléfono', key: 'customerPhone', width: 15 },
    { header: 'Empresa', key: 'company', width: 20 },
    { header: 'Tipo Proyecto', key: 'projectType', width: 15 },
    { header: 'Instalación', key: 'installationRequired', width: 12 },
    { header: 'Estado', key: 'status', width: 15 },
    { header: 'Fecha Creación', key: 'createdAt', width: 20 },
    { header: 'Última Actualización', key: 'updatedAt', width: 20 },
    { header: 'Total Items', key: 'totalItems', width: 12 },
    { header: 'Monto Total', key: 'totalAmount', width: 15 },
    { header: 'Responsable', key: 'processedBy', width: 20 },
    { header: 'ID Cotización', key: 'quotationId', width: 20 },
  ]

  if (includeContactInfo) {
    columns.splice(4, 0, { header: 'Dirección', key: 'customerAddress', width: 35 })
  }

  worksheet.columns = columns

  // Aplicar estilos a encabezados
  worksheet.getRow(1).font = { bold: true, size: 12 }
  worksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' }
  }
  worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' }

  // Agregar datos de solicitudes
  requests.forEach((request, index) => {
    const rowData: Record<string, string | number | boolean> = {
      code: request.code,
      customerName: request.customerName,
      customerEmail: request.customerEmail,
      customerPhone: request.customerPhone || '',
      company: request.company || '',
      projectType: getProjectTypeLabel(request.projectType),
      installationRequired: request.installationRequired ? 'Sí' : 'No',
      status: getStatusLabel(request.status),
      createdAt: formatDateExcel(request.createdAt),
      updatedAt: formatDateExcel(request.updatedAt),
      totalItems: request.items.length,
      totalAmount: request.items.reduce((sum, item) => sum + item.subtotal, 0),
      processedBy: request.processedBy 
        ? `${request.processedBy.firstName} ${request.processedBy.lastName}`
        : 'Sin asignar',
      quotationId: request.quotationId || '',
    }

    if (includeContactInfo) {
      rowData.customerAddress = request.customerAddress || ''
    }

    worksheet.addRow(rowData)

    // Aplicar formato a la fila
    const row = worksheet.getRow(index + 2)
    
    // Alternar colores de filas
    if (index % 2 === 0) {
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF8F8F8' }
      }
    }

    // Formato de moneda para monto total
    const amountCell = row.getCell('totalAmount')
    amountCell.numFmt = '"Bs. "#,##0.00'
    amountCell.alignment = { horizontal: 'right' }

    // Formato de estado
    const statusCell = row.getCell('status')
    statusCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: getStatusColor(request.status) }
    }
    statusCell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    statusCell.alignment = { horizontal: 'center' }
  })

  // Auto-ajustar columnas
  worksheet.columns.forEach((column) => {
    if (column.width) {
      column.width = Math.max(column.width, 10)
    }
  })

  // Agregar hoja de items si se solicita
  if (includeItems && requests.length > 0) {
    const itemsWorksheet = workbook.addWorksheet('Items de Solicitudes')
    
    const itemsColumns = [
      { header: 'Código Solicitud', key: 'requestCode', width: 15 },
      { header: 'Producto', key: 'productName', width: 30 },
      { header: 'Código Producto', key: 'productCode', width: 15 },
      { header: 'Cantidad', key: 'quantity', width: 12 },
      { header: 'Precio Unitario', key: 'unitPrice', width: 15 },
      { header: 'Subtotal', key: 'subtotal', width: 15 },
      { header: 'Notas', key: 'notes', width: 30 },
    ]

    itemsWorksheet.columns = itemsColumns
    
    // Estilos de encabezado
    itemsWorksheet.getRow(1).font = { bold: true, size: 12 }
    itemsWorksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE0E0E0' }
    }

    let itemRowIndex = 2
    requests.forEach((request) => {
      request.items.forEach((item) => {
        itemsWorksheet.addRow({
          requestCode: request.code,
          productName: item.productName,
          productCode: item.productCode || '',
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.subtotal,
          notes: item.notes || '',
        })

        const row = itemsWorksheet.getRow(itemRowIndex)
        
        // Formato de moneda
        const unitPriceCell = row.getCell('unitPrice')
        unitPriceCell.numFmt = '"Bs. "#,##0.00'
        unitPriceCell.alignment = { horizontal: 'right' }

        const subtotalCell = row.getCell('subtotal')
        subtotalCell.numFmt = '"Bs. "#,##0.00'
        subtotalCell.alignment = { horizontal: 'right' }

        itemRowIndex++
      })
    })
  }

  // Agregar hoja de resumen
  const summaryWorksheet = workbook.addWorksheet('Resumen')
  
  const summaryData = generateSummary(requests)
  
  summaryWorksheet.columns = [
    { header: 'Métrica', key: 'metric', width: 30 },
    { header: 'Valor', key: 'value', width: 20 },
  ]

  summaryWorksheet.getRow(1).font = { bold: true, size: 12 }
  summaryWorksheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE0E0E0' }
  }

  Object.entries(summaryData).forEach(([key, value], index) => {
    summaryWorksheet.addRow({
      metric: key,
      value: typeof value === 'number' && key.includes('Bs.') 
        ? value.toLocaleString('es-BO', { style: 'currency', currency: 'BOB' })
        : value
    })

    const row = summaryWorksheet.getRow(index + 2)
    if (typeof value === 'number' && !key.includes('Bs.')) {
      row.getCell('value').alignment = { horizontal: 'right' }
      row.getCell('value').font = { bold: true }
    }
  })

  // Generar el archivo
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  })
  
  saveAs(blob, `${filename}.xlsx`)
  
  return { success: true, filename: `${filename}.xlsx` }
}

function getProjectTypeLabel(type: string): string {
  switch (type) {
    case 'residential': return 'Residencial'
    case 'commercial': return 'Comercial'
    case 'industrial': return 'Industrial'
    default: return type
  }
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'new': return 'Nueva'
    case 'in_progress': return 'En gestión'
    case 'reviewing': return 'En revisión'
    case 'quoted': return 'Cotizada'
    case 'contacted': return 'Contactado'
    case 'closed': return 'Cerrada'
    case 'rejected': return 'Rechazada'
    default: return status
  }
}

function getStatusColor(status: string): string {
  switch (status) {
    case 'new': return 'FF87CEEB' // Sky blue
    case 'in_progress': return 'FFDDA0DD' // Plum
    case 'reviewing': return 'FFDDA0DD' // Plum
    case 'quoted': return 'FF90EE90' // Light green
    case 'contacted': return 'FFDDA0DD' // Plum
    case 'closed': return 'FF90EE90' // Light green
    case 'rejected': return 'FFFFB6C1' // Light pink
    default: return 'FFF0F0F0' // Light gray
  }
}

// ponytail: local helper — different from shared formatDate (includes time, different locale)
function formatDateExcel(dateString: string): string {
  return new Date(dateString).toLocaleString('es-BO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

function generateSummary(requests: QuoteRequestRecord[]) {
  const totalRequests = requests.length
  const statusCounts = requests.reduce((acc, request) => {
    acc[request.status] = (acc[request.status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const totalAmount = requests.reduce((sum, request) => 
    sum + request.items.reduce((itemSum, item) => itemSum + item.subtotal, 0), 0
  )

  const withInstallation = requests.filter(r => r.installationRequired).length
  const withQuotation = requests.filter(r => r.quotationId).length
  const processedRequests = requests.filter(r => r.processedBy).length

  return {
    'Total de Solicitudes': totalRequests,
    'Monto Total (Bs.)': totalAmount,
    'Promedio por Solicitud (Bs.)': totalRequests > 0 ? totalAmount / totalRequests : 0,
    'Solicitudes Nuevas': statusCounts.new || 0,
    'Solicitudes en Gestión': (statusCounts.in_progress || 0) + (statusCounts.reviewing || 0),
    'Solicitudes Cotizadas': statusCounts.quoted || 0,
    'Solicitudes Cerradas': statusCounts.closed || 0,
    'Con Instalación Requerida': withInstallation,
    'Con Cotización Generada': withQuotation,
    'Solicitudes Procesadas': processedRequests,
    'Tasa de Conversión (%)': totalRequests > 0 ? ((withQuotation / totalRequests) * 100).toFixed(1) + '%' : '0%'
  }
}
