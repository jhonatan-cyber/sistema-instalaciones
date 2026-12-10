export type InventoryImportInputRow = {
  productCode: string
  branch: string
  stock: string
  purchasePrice?: string
  salePrice?: string
}

function parseCsvRows(content: string): { delimiter: "," | ";"; rows: string[][] } {
  const firstLine = content.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? ""
  let quoted = false
  let commas = 0
  let semicolons = 0
  for (let index = 0; index < firstLine.length; index += 1) {
    const character = firstLine[index]
    if (character === '"' && firstLine[index + 1] === '"' && quoted) index += 1
    else if (character === '"') quoted = !quoted
    else if (!quoted && character === ",") commas += 1
    else if (!quoted && character === ";") semicolons += 1
  }
  const delimiter = semicolons > commas ? ";" : ","
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  quoted = false
  const source = content.replace(/^\uFEFF/, "")

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]
    if (character === '"' && quoted && source[index + 1] === '"') {
      cell += '"'
      index += 1
    } else if (character === '"') {
      quoted = !quoted
    } else if (!quoted && character === delimiter) {
      row.push(cell.trim())
      cell = ""
    } else if (!quoted && (character === "\n" || character === "\r")) {
      if (character === "\r" && source[index + 1] === "\n") index += 1
      row.push(cell.trim())
      if (row.some((value) => value.length)) rows.push(row)
      row = []
      cell = ""
    } else {
      cell += character
    }
  }

  if (quoted) throw new Error("El archivo CSV contiene comillas sin cerrar.")
  row.push(cell.trim())
  if (row.some((value) => value.length)) rows.push(row)
  return { delimiter, rows }
}

function normalizeHeader(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

const headerAliases: Record<keyof InventoryImportInputRow, string[]> = {
  productCode: ["productcode", "codigo", "codigoproducto", "codigodeproducto", "productocodigo"],
  branch: ["branch", "sucursal", "nombresucursal", "branchname"],
  stock: ["stock", "existencia", "cantidad", "stockdeseado"],
  purchasePrice: ["purchaseprice", "preciocompra", "preciodecompra"],
  salePrice: ["saleprice", "precioventa", "preciodeventa"],
}

export function parseInventoryCsv(content: string): InventoryImportInputRow[] {
  const { delimiter, rows } = parseCsvRows(content)
  if (rows.length < 2) throw new Error("El CSV debe incluir encabezados y al menos una fila de productos.")

  const headers = rows[0].map(normalizeHeader)
  const indices = Object.fromEntries(
    Object.entries(headerAliases).map(([field, aliases]) => [field, headers.findIndex((header) => aliases.includes(header))]),
  ) as Record<keyof InventoryImportInputRow, number>
  const missing = (["productCode", "branch", "stock"] as const).filter((field) => indices[field] < 0)
  if (missing.length) {
    throw new Error("Faltan columnas requeridas: código de producto, sucursal y stock.")
  }

  const records = rows.slice(1).map((cells, index) => {
    const getValue = (field: keyof InventoryImportInputRow) => indices[field] < 0 ? "" : cells[indices[field]] ?? ""
    const parsePrice = (field: "purchasePrice" | "salePrice") => {
      const value = getValue(field)
      return value ? delimiter === ";" ? value.replace(",", ".") : value : undefined
    }
    const record = {
      productCode: getValue("productCode"),
      branch: getValue("branch"),
      stock: getValue("stock"),
      purchasePrice: parsePrice("purchasePrice"),
      salePrice: parsePrice("salePrice"),
    }
    if (!record.productCode || !record.branch || !record.stock) {
      throw new Error(`La fila ${index + 2} requiere código, sucursal y stock.`)
    }
    return record
  })

  if (records.length > 1000) throw new Error("El CSV no puede superar 1.000 productos por importación.")
  return records
}