export function getPDFStyles(): string {
  return `
        @page {
            margin: 20mm;
            size: A4;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            font-size: 12px;
            line-height: 1.4;
            color: #0f172a;
            margin: 0;
            padding: 20px;
        }
        
        .pdf-container {
            max-width: 100%;
            margin: 0 auto;
        }
        
        h1 {
            text-align: center;
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 30px;
            color: #1e293b;
        }
        
        h2 {
            font-size: 28px;
            font-weight: bold;
            margin: 0;
            color: #0f172a;
        }
        
        h3 {
            font-size: 16px;
            font-weight: bold;
            margin: 20px 0 10px 0;
            text-transform: uppercase;
            letter-spacing: 1px;
            color: #475569;
        }
        
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
            gap: 20px;
        }
        
        .company-info {
            flex: 1;
        }
        
        .company-info p {
            margin: 4px 0;
            font-size: 11px;
            color: #64748b;
        }
        
        .logo-container {
            display: flex;
            justify-content: flex-end;
            align-items: flex-start;
        }
        
        .logo {
            width: 120px;
            height: 120px;
            object-fit: contain;
        }
        
        .contact-info-section {
            text-align: right;
            margin-bottom: 30px;
        }
        
        .contact-info-section p {
            margin: 4px 0;
            font-size: 11px;
            color: #64748b;
        }
        
        .sale-info {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 30px;
            margin-bottom: 30px;
        }
        
        .info-col {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        
        .info-item {
            display: flex;
            justify-content: space-between;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
        }
        
        .label {
            color: #64748b;
            font-size: 11px;
        }
        
        .value {
            font-weight: 600;
            color: #0f172a;
        }
        
        .products-section {
            margin-bottom: 30px;
        }
        
        table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
        }
        
        th {
            background-color: #f1f5f9;
            border: 1px solid #e2e8f0;
            padding: 8px;
            text-align: left;
            font-weight: bold;
            color: #0f172a;
        }
        
        td {
            border: 1px solid #e2e8f0;
            padding: 8px;
            text-align: left;
        }
        
        td:nth-child(n+4) {
            text-align: right;
        }
        
        tbody tr:nth-child(even) {
            background-color: #f8fafc;
        }
        
        .totals {
            display: flex;
            justify-content: flex-end;
        }
        
        .totals > div {
            width: 50%;
            max-width: 300px;
        }
        
        .total-item {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            font-size: 12px;
        }
        
        .grand-total {
            font-size: 16px;
            font-weight: bold;
            border-top: 2px solid #e2e8f0;
            padding-top: 12px;
            margin-top: 12px;
        }
        
        .details-section {
            margin-bottom: 30px;
            page-break-inside: avoid;
        }
        
        .details-content {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 12px;
            font-size: 11px;
            line-height: 1.5;
            color: #374151;
            white-space: pre-wrap;
        }
        
        .details-content br {
            line-height: 1.5;
        }
        
        @media print {
            body {
                padding: 0;
            }
            
            .header {
                page-break-inside: avoid;
            }
            
            .products-section {
                page-break-inside: avoid;
            }
            
            .details-section {
                page-break-inside: avoid;
            }
            
            table {
                page-break-inside: auto;
            }
            
            tr {
                page-break-inside: avoid;
                page-break-after: auto;
            }
        }
    `;
}