import { logger } from "@/lib/server/logger";
import { prisma } from "@/lib/prisma"
import {
  buildAdminProductWhere,
  serializeAdminProduct,
  serializeGroupedAdminProducts,
} from "@/modules/products-catalog/infrastructure/mappers/ProductMapper"
import { normalizeProductPhotos } from "@/modules/products-catalog/domain/services/CatalogSyncService"
import {
  upsertCatalogFromProduct,
  syncCatalogBranchInventory,
  syncCatalogStateFromLegacy,
} from "@/modules/products-catalog/infrastructure/prisma/catalog-sync"
import { createCatalogProductWithBranchCoverage } from "@/modules/products-catalog/infrastructure/prisma/create-product"
import { triggerInventoryUpdate } from "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher"
import type { ProductInput } from "../../domain/product"
import type {
  ProductExportItem,
  ProductHistoryEntry,
  ProductResponse,
  ProductListResponse,
} from "../../application/ports/product-repository"

export { ProductInput }

export class PrismaProductQueryRepository {
  private toVehicleMovementLabel(type?: string | null) {
    const normalized = (type ?? "").toLowerCase()
    if (normalized === "supply") return "Abastecimiento"
    if (normalized === "assignment") return "Asignacion"
    if (normalized === "adjustment") return "Ajuste"
    if (normalized === "withdrawal") return "Retiro"
    if (normalized === "transfer") return "Transferencia"
    return type ?? "Movimiento"
  }

  private parsePurchaseStockEntryNotes(notes?: string | null) {
    if (!notes) return null
    if (!notes.startsWith("Entrada por compra.")) return null

    const [, rawDetails = ""] = notes.split("Entrada por compra.")
    const segments = rawDetails
      .split("|")
      .map((segment) => segment.trim())
      .filter(Boolean)

    const data: Record<string, string> = {}
    for (const segment of segments) {
      if (/^\[purchase:(.+)\]$/i.test(segment)) {
        continue
      }

      const eqIndex = segment.indexOf("=")
      if (eqIndex <= 0) continue

      const key = segment.slice(0, eqIndex).trim()
      const value = segment.slice(eqIndex + 1).trim()
      if (!key || !value) continue
      data[key] = value
    }

    const toMoney = (value?: string) => {
      if (!value) return null
      const parsed = Number(value)
      if (!Number.isFinite(parsed)) return null
      return parsed.toFixed(2)
    }

    const summaryParts = [
      data.proveedor ? `Proveedor: ${data.proveedor}` : null,
      data.metodoPago ? `Metodo: ${data.metodoPago}` : null,
      toMoney(data.montoTotal) ? `Total: Bs ${toMoney(data.montoTotal)}` : null,
      toMoney(data.precioUnitario) ? `P/U: Bs ${toMoney(data.precioUnitario)}` : null,
      toMoney(data.subtotalItem) ? `Subtotal: Bs ${toMoney(data.subtotalItem)}` : null,
      data.cantidad ? `Cantidad: ${data.cantidad}` : null,
      data.nota ? `Nota: ${data.nota}` : null,
    ].filter(Boolean)

    return summaryParts.length > 0 ? summaryParts.join(" | ") : notes
  }

  private extractPurchaseIdFromStockEntryNotes(notes?: string | null) {
    if (!notes) return null
    const match = notes.match(/\[purchase:([^\]]+)\]/i)
    return match?.[1] ?? null
  }

  private toActorName(user?: { firstName?: string | null; lastName?: string | null } | null) {
    if (!user?.firstName && !user?.lastName) {
      return null
    }

    return `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim()
  }

  async list(params: {
    search?: string
    categoryId?: string
    subcategoryId?: string
    supplierId?: string
    brandId?: string
    branchId?: string
    lowStock?: boolean
    page?: number
    limit?: number
    grouped?: boolean
    customerPriceMultiplier?: number
  }): Promise<ProductListResponse> {
    const {
      search,
      categoryId,
      subcategoryId,
      supplierId,
      brandId,
      branchId,
      lowStock = false,
      page = 1,
      limit = 50,
      grouped = true,
    } = params

    const pageNum = typeof page === "string" ? parseInt(page) : page
    const limitNum = typeof limit === "string" ? parseInt(limit) : limit
    const skip = (pageNum - 1) * limitNum

    const where = await buildAdminProductWhere({
      search,
      categoryId,
      subcategoryId,
      supplierId,
      brandId,
      branchId,
      lowStock: grouped ? false : lowStock,
      customerPriceMultiplier: params.customerPriceMultiplier,
    })

    const productInclude = {
      category: true,
      parent: true,
      supplier: true,
      branch: true,
      brand: true,
      createdByUser: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    }

    if (grouped) {
      const products = await prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: [{ name: "asc" }, { createdAt: "asc" }],
      })

      const groupedProducts = serializeGroupedAdminProducts(products).filter((product) =>
        lowStock ? (product.lowStockBranchCount ?? 0) > 0 : true,
      )

      const paginatedProducts = groupedProducts.slice(skip, skip + limitNum)

      return {
        data: paginatedProducts as unknown as ProductResponse[],
        pagination: {
          total: groupedProducts.length,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(groupedProducts.length / limitNum),
        },
      }
    }

    const [total, paginatedProducts] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: [{ name: "asc" }, { createdAt: "asc" }],
        skip,
        take: limitNum,
      }),
    ])

    return {
      data: paginatedProducts.map(serializeAdminProduct) as unknown as ProductResponse[],
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    }
  }

  async getById(id: string, branchId?: string): Promise<ProductResponse | null> {
    const product = await prisma.product.findFirst({
      where: { id, ...(branchId ? { branchId } : {}) },
      include: {
        category: true,
        parent: true,
        supplier: true,
        branch: true,
        brand: true,
        createdByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!product) return null

    if (product.catalogProductId) {
      const siblingProducts = await prisma.product.findMany({
        where: {
          catalogProductId: product.catalogProductId,
          ...(branchId ? { branchId } : {}),
        },
        include: {
          category: true,
          parent: true,
          supplier: true,
          branch: true,
          brand: true,
          createdByUser: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: [{ name: "asc" }, { createdAt: "asc" }],
      })

      const groupedProduct = serializeGroupedAdminProducts(siblingProducts)[0]

      if (groupedProduct) {
        return groupedProduct as unknown as ProductResponse
      }
    }

    return serializeAdminProduct(product) as unknown as ProductResponse
  }

  async getByCode(code: string): Promise<ProductResponse | null> {
    const product = await prisma.product.findFirst({
      where: { code },
      include: {
        category: true,
        parent: true,
        supplier: true,
        branch: true,
        brand: true,
        createdByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!product) return null

    return serializeAdminProduct(product) as unknown as ProductResponse
  }

  async getRegistrationHistory(id: string, catalogProductId?: string | null): Promise<ProductHistoryEntry | null> {
    const log = await prisma.activityLog.findFirst({
      where: {
        action: "PRODUCT_CREATED",
        OR: [
          { metadata: { path: ["productId"], equals: id } },
          ...(catalogProductId
            ? [{ metadata: { path: ["catalogProductId"], equals: catalogProductId } }]
            : []),
        ],
      },
      include: {
        user: {
          select: { firstName: true, lastName: true },
        },
      },
      orderBy: { timestamp: "asc" },
    })

    if (!log) return null

    return {
      id: `log-${log.id}`,
      occurredAt: log.timestamp.toISOString(),
      sourceType: "activity_log",
      direction: "neutral",
      quantity: 0,
      title: "Producto registrado en el sistema",
      detail: log.description ?? undefined,
      branchName: null,
      actorName: this.toActorName(log.user),
      referenceId: log.id,
    }
  }

  async getHistory(id: string, limit = 80): Promise<ProductHistoryEntry[] | null> {
    const product = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        catalogProductId: true,
        createdAt: true,
        createdByUser: {
          select: {
            firstName: true,
            lastName: true,
          },
        },
      },
    })

    if (!product) {
      return null
    }

    const siblingProducts = await prisma.product.findMany({
      where: product.catalogProductId
        ? { catalogProductId: product.catalogProductId }
        : { id: product.id },
      select: { id: true },
    })

    const productIds = siblingProducts.map((item) => item.id)
    const resolvedCatalogProductId = product.catalogProductId

    const safeQuery = async <T>(label: string, query: () => Promise<T>, fallback: T) => {
      try {
        return await query()
      } catch (error) {
        logger.error(`[kardex:${label}]`, error)
        return fallback
      }
    }

    const [entries, withdrawals, transferItems, purchaseItems, saleItems, vehicleMovements, activityLogs] =
      await Promise.all([
        safeQuery("stock_entries", () => prisma.stockEntry.findMany({
          where: {
            OR: [
              { productId: { in: productIds } },
              ...(resolvedCatalogProductId
                ? [{ productCatalogId: resolvedCatalogProductId }]
                : []),
            ],
          },
          include: {
            branch: {
              select: { name: true },
            },
            user: {
              select: { firstName: true, lastName: true },
            },
          },
          orderBy: { date: "desc" },
          take: limit,
        }), []),
        safeQuery("withdrawals", () => prisma.withdrawal.findMany({
          where: {
            OR: [
              { productId: { in: productIds } },
              ...(resolvedCatalogProductId
                ? [{ productCatalogId: resolvedCatalogProductId }]
                : []),
            ],
          },
          include: {
            branch: {
              select: { name: true },
            },
            user: {
              select: { firstName: true, lastName: true },
            },
            deliveredByUser: {
              select: { firstName: true, lastName: true },
            },
          },
          orderBy: { date: "desc" },
          take: limit,
        }), []),
        resolvedCatalogProductId
          ? safeQuery("stock_transfers", () => prisma.stockTransferItem.findMany({
              where: { productCatalogId: resolvedCatalogProductId },
              include: {
                transfer: {
                  include: {
                    fromBranch: {
                      select: { name: true },
                    },
                    toBranch: {
                      select: { name: true },
                    },
                    user: {
                      select: { firstName: true, lastName: true },
                    },
                  },
                },
              },
              orderBy: { transfer: { createdAt: "desc" } },
              take: limit,
            }), [])
          : Promise.resolve([]),
        safeQuery("purchases", () => prisma.purchaseItem.findMany({
          where: {
            OR: [
              { productId: { in: productIds } },
              ...(resolvedCatalogProductId
                ? [{ productCatalogId: resolvedCatalogProductId }]
                : []),
            ],
          },
          include: {
            purchase: {
              include: {
                branch: {
                  select: { name: true },
                },
                buyer: {
                  select: { firstName: true, lastName: true },
                },
                supplier: {
                  select: { name: true },
                },
              },
            },
          },
          orderBy: { purchase: { date: "desc" } },
          take: limit,
        }), []),
        safeQuery("sales", () => prisma.saleItem.findMany({
          where: {
            AND: [
              {
                OR: [
                  { productId: { in: productIds } },
                  ...(resolvedCatalogProductId
                    ? [{ productCatalogId: resolvedCatalogProductId }]
                    : []),
                ],
              },
              { sale: { id: { not: "" } } },
            ],
          },
          include: {
            sale: {
              include: {
                branch: {
                  select: { name: true },
                },
                seller: {
                  select: { firstName: true, lastName: true },
                },
              },
            },
          },
          orderBy: { sale: { date: "desc" } },
          take: limit,
        }), []),
        safeQuery("vehicle_movements", () => prisma.vehicleMovement.findMany({
          where: { productId: { in: productIds } },
          include: {
            vehicle: {
              select: { placa: true },
            },
            user: {
              select: { firstName: true, lastName: true },
            },
          },
          orderBy: { createdAt: "desc" },
          take: limit,
        }), []),
        safeQuery("activity_logs", () => prisma.activityLog.findMany({
          where: {
            action: { in: ["PRODUCT_CREATED", "PRODUCT_UPDATED"] },
            OR: [
              {
                metadata: {
                  path: ["productId"],
                  equals: id,
                }
              },
              ...(resolvedCatalogProductId
                ? [
                    {
                      metadata: {
                        path: ["catalogProductId"],
                        equals: resolvedCatalogProductId,
                      }
                    }
                  ]
                : [])
            ]
          },
          include: {
            user: {
              select: { firstName: true, lastName: true },
            },
          },
          orderBy: { timestamp: "desc" },
          take: limit,
        }), []),
      ])

    const purchaseIdsAlreadyRepresented = new Set(
      entries
        .map((entry) => this.extractPurchaseIdFromStockEntryNotes(entry.notes))
        .filter((value): value is string => Boolean(value)),
    )

    const hasEquivalentStockEntry = (item: (typeof purchaseItems)[number]) =>
      entries.some((entry) => {
        const sameProduct =
          entry.productId === item.productId ||
          (item.productCatalogId &&
            entry.productCatalogId &&
            entry.productCatalogId === item.productCatalogId)
        if (!sameProduct) return false

        const sameQuantity = entry.quantity === item.quantity
        const sameBranch = entry.branchId === item.purchase.branchId
        const sameUser = entry.userId === item.purchase.buyerUserId
        const sameMinute =
          Math.abs(entry.date.getTime() - item.purchase.date.getTime()) <= 60_000

        return sameQuantity && sameBranch && sameUser && sameMinute
      })

    const uniquePurchaseItems = purchaseItems.filter((item) => {
      if (purchaseIdsAlreadyRepresented.has(item.purchase.id)) {
        return false
      }
      if (hasEquivalentStockEntry(item)) {
        return false
      }
      return true
    })

    const filteredVehicleMovements = vehicleMovements.filter((movement) => {
      const movementType = (movement.type ?? "").toLowerCase()
      return movementType === "supply" || movementType === "assignment"
    })

    const history: ProductHistoryEntry[] = [
      ...entries.map((entry) => ({
        id: `entry-${entry.id}`,
        occurredAt: entry.date.toISOString(),
        sourceType: "stock_entry" as const,
        direction: entry.quantity >= 0 ? ("in" as const) : ("out" as const),
        quantity: Math.abs(entry.quantity),
        stockBefore: entry.stockBefore,
        stockAfter: entry.stockAfter,
        title: entry.reason === "compra" ? "Entrada de stock por compra" : `Entrada de stock por ${entry.reason}`,
        detail: this.parsePurchaseStockEntryNotes(entry.notes) ?? entry.notes ?? undefined,
        branchName: entry.branch?.name ?? null,
        actorName: this.toActorName(entry.user),
        referenceId: entry.id,
      })),
      ...withdrawals.map((withdrawal) => {
        const receiver = this.toActorName(withdrawal.user)
        const deliverer = withdrawal.deliveredByUser ? this.toActorName(withdrawal.deliveredByUser) : null
        const detailParts = [`Entregado a: ${receiver}`]
        if (deliverer) detailParts.push(`Entregado por: ${deliverer}`)
        if (withdrawal.notes) detailParts.push(`Nota: ${withdrawal.notes}`)

        const isCancelled = withdrawal.status === "cancelled" || withdrawal.status === "anulado" || withdrawal.status === "anulada"
        const titleSuffix = isCancelled ? " (ANULADO)" : ""

        return {
          id: `withdrawal-${withdrawal.id}`,
          occurredAt: withdrawal.date.toISOString(),
          sourceType: "withdrawal" as const,
          direction: "out" as const,
          quantity: withdrawal.quantity,
          title: `Salida por ${withdrawal.reason}${titleSuffix}`,
          detail: detailParts.join(" | "),
          branchName: withdrawal.branch?.name ?? null,
          actorName: receiver,
          referenceId: withdrawal.id,
        }
      }),
      ...transferItems.map((item) => {
        const isCancelled = item.transfer.status === "cancelled" || item.transfer.status === "anulado" || item.transfer.status === "anulada"
        const titleSuffix = isCancelled ? " (ANULADA)" : ""
        return {
          id: `transfer-${item.id}`,
          occurredAt: item.transfer.createdAt.toISOString(),
          sourceType: "transfer" as const,
          direction: "neutral" as const,
          quantity: item.quantity,
          title: `Transferencia entre sucursales${titleSuffix}`,
          detail: `De: ${item.transfer.fromBranch?.name ?? "Origen"} -> Para: ${item.transfer.toBranch?.name ?? "Destino"}${item.transfer.notes ? ` | Nota: ${item.transfer.notes}` : ""}`,
          branchName:
            item.transfer.toBranch?.name ?? item.transfer.fromBranch?.name ?? null,
          actorName: this.toActorName(item.transfer.user),
          referenceId: item.transfer.id,
        }
      }),
      ...uniquePurchaseItems.map((item) => {
        const isCancelled = item.purchase.status === "cancelled" || item.purchase.status === "anulado" || item.purchase.status === "anulada"
        const titleSuffix = isCancelled ? " (ANULADA)" : ""
        return {
          id: `purchase-${item.id}`,
          occurredAt: item.purchase.date.toISOString(),
          sourceType: "purchase" as const,
          direction: "in" as const,
          quantity: item.quantity,
          title: `Compra registrada${titleSuffix}`,
          detail: `Proveedor: ${item.purchase.supplier.name} | Método: ${item.purchase.paymentMethod}`,
          branchName: item.purchase.branch?.name ?? null,
          actorName: this.toActorName(item.purchase.buyer),
          referenceId: item.purchase.id,
        }
      }),
      ...saleItems.map((item) => {
        const clientNameStr = item.sale.clientName || "Cliente no registrado"
        const isCancelled = item.sale.status === "cancelada" || item.sale.status === "cancelled" || item.sale.status === "anulado" || item.sale.status === "anulada"
        const titleSuffix = isCancelled ? " (ANULADA)" : ""
        return {
          id: `sale-${item.id}`,
          occurredAt: item.sale.date.toISOString(),
          sourceType: "sale" as const,
          direction: "out" as const,
          quantity: item.quantity,
          title: `Venta realizada${titleSuffix}`,
          detail: `Cliente: ${clientNameStr} | Pago: ${item.sale.paymentMethod} · Estado: ${item.sale.status}`,
          branchName: item.sale.branch?.name ?? null,
          actorName: this.toActorName(item.sale.seller),
          referenceId: item.sale.id,
        }
      }),
      ...filteredVehicleMovements.map((movement) => ({
        id: `vehicle-${movement.id}`,
        occurredAt: movement.createdAt.toISOString(),
        sourceType: "vehicle_movement" as const,
        direction: movement.quantity >= 0 ? ("out" as const) : ("in" as const),
        quantity: Math.abs(movement.quantity),
        title: `Movimiento en vehiculo: ${this.toVehicleMovementLabel(movement.type)}`,
        detail: `Vehículo: ${movement.vehicle.placa}${movement.reason ? ` | Motivo: ${movement.reason}` : ""}`,
        branchName: null,
        actorName: this.toActorName(movement.user),
        referenceId: movement.id,
      })),
      ...activityLogs.map((log) => {
        const metadata = (typeof log.metadata === "string" ? JSON.parse(log.metadata) : log.metadata) || {}
        const isCreate = log.action === "PRODUCT_CREATED"
        
        let qty = 0
        let dir: "in" | "out" | "neutral" = "neutral"
        let diffDetails = ""
        
        if (!isCreate && metadata.newValues && metadata.oldValues) {
          const oldStock = metadata.oldValues.stock ?? 0
          const newStock = metadata.newValues.stock ?? 0
          if (newStock !== oldStock) {
            qty = Math.abs(newStock - oldStock)
            dir = newStock > oldStock ? "in" : "out"
          }
          
          const changedFields: string[] = []
          const fields = ["name", "code", "purchasePrice", "salePrice", "minimumStock"]
          const labels: Record<string, string> = {
            name: "Nombre",
            code: "Código",
            purchasePrice: "Precio Compra",
            salePrice: "Precio Venta",
            minimumStock: "Stock Mínimo"
          }
          
          for (const field of fields) {
            const oldVal = metadata.oldValues[field]
            const newVal = metadata.newValues[field]
            if (oldVal !== undefined && newVal !== undefined && oldVal !== newVal) {
              changedFields.push(`${labels[field] || field} ("${oldVal}" -> "${newVal}")`)
            }
          }
          if (changedFields.length > 0) {
            diffDetails = changedFields.join(" | ")
          }
        }
        
        return {
          id: `log-${log.id}`,
          occurredAt: log.timestamp.toISOString(),
          sourceType: "activity_log" as const,
          direction: dir,
          quantity: qty,
          title: isCreate ? "Producto registrado en el sistema" : `Edición de producto`,
          detail: diffDetails || log.description || undefined,
          branchName: null,
          actorName: this.toActorName(log.user),
          referenceId: log.id,
        }
      }),
    ]

    // Synthesize creation log if not present and product.createdAt is set
    const hasCreationLog = activityLogs.some((log) => log.action === "PRODUCT_CREATED")
    if (!hasCreationLog && product.createdAt) {
      history.push({
        id: `synthetic-create-${product.id}`,
        occurredAt: product.createdAt.toISOString(),
        sourceType: "activity_log" as const,
        direction: "neutral" as const,
        quantity: 0,
        title: "Producto registrado en el sistema",
        detail: "Registro inicial del producto",
        branchName: null,
        actorName: product.createdByUser
          ? `${product.createdByUser.firstName} ${product.createdByUser.lastName}`
          : null,
        referenceId: product.id,
      })
    }

    return history
      .sort(
        (a, b) =>
          new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime(),
      )
      .slice(0, limit)
  }

  async listForExport(params: {
    search?: string
    categoryId?: string | null
    supplierId?: string | null
    branchId?: string | null
  }): Promise<ProductExportItem[]> {
    const where = buildAdminProductWhere({
      activeOnly: true,
      search: params.search ?? "",
      categoryId: params.categoryId ?? undefined,
      supplierId: params.supplierId ?? undefined,
      branchId: params.branchId ?? undefined,
    })

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        supplier: true,
        branch: true,
      },
      orderBy: [{ category: { name: "asc" } }, { name: "asc" }],
    })

    return serializeGroupedAdminProducts(products) as unknown as ProductExportItem[]
  }
}

export class PrismaCreateProductRepository {
  async create(input: ProductInput): Promise<ProductResponse> {
    const code =
      input.code && input.code.trim() !== ""
        ? input.code
        : `PROD-${Date.now().toString().slice(-6)}`

    const existingCatalog = await prisma.productCatalog.findFirst({
      where: { code },
      select: {
        id: true,
        name: true,
        category: {
          select: {
            name: true,
            parent: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    })

    if (existingCatalog) {
      const categoryPath = existingCatalog.category?.parent?.name
        ? `${existingCatalog.category.parent.name} > ${existingCatalog.category.name}`
        : (existingCatalog.category?.name ?? "Categoria sin nombre")

      throw new Error(
        `Ya existe un producto con el codigo "${code}" en el catalogo. Se encuentra en la categoria "${categoryPath}" (producto: "${existingCatalog.name}").`,
      )
    }

    const normalizedImages = normalizeProductPhotos(
      input.photo ?? null,
      input.photos ?? [],
    )

    const activeBranches = await prisma.branch.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
      select: { id: true },
    })

    const targetBranchIds = activeBranches.map((branch) => branch.id)

    const product = await prisma.$transaction(async (tx) => {
      const catalog = await upsertCatalogFromProduct(tx, {
        code,
        name: input.name,
        categoryId: input.categoryId,
        purchasePrice: input.purchasePrice ?? 0,
        salePrice: input.salePrice,
        minimumStock: input.minimumStock ?? 0,
        unit: input.unit ?? "unidad",
        supplierId: input.supplierId ?? null,
        brandId: input.brandId ?? null,
        brandText: input.brand ?? null,
        model: input.model ?? null,
        nextArrivalDate: input.nextArrivalDate ? new Date(input.nextArrivalDate) : null,
        description: input.description ?? null,
        photo: normalizedImages.photo,
        photos: normalizedImages.photos,
        active: true,
      })

      const newProduct = await createCatalogProductWithBranchCoverage(tx, {
        code,
        name: input.name,
        categoryId: input.categoryId,
        parentId: input.parentId, // Agregar parentId
        purchasePrice: input.purchasePrice ?? 0,
        salePrice: input.salePrice,
        minimumStock: input.minimumStock ?? 0,
        unit: input.unit ?? "unidad",
        supplierId: input.supplierId ?? null,
        brandId: input.brandId ?? null,
        brandText: input.brand ?? null,
        model: input.model ?? null,
        sn: input.sn ?? null,
        nextArrivalDate: input.nextArrivalDate ? new Date(input.nextArrivalDate) : null,
        description: input.description ?? null,
        photo: normalizedImages.photo,
        photos: normalizedImages.photos,
        catalogProductId: catalog.id,
        branchIds: targetBranchIds,
        createdByUserId: input.createdByUserId ?? null,
      })

      if (input.createdByUserId) {
        await tx.activityLog.create({
          data: {
            userId: input.createdByUserId,
            action: "PRODUCT_CREATED",
            description: `Producto registrado: ${newProduct.name}`,
            metadata: {
              productId: newProduct.id,
              catalogProductId: catalog.id,
              name: newProduct.name,
              code: newProduct.code,
              stock: newProduct.stock,
              purchasePrice: newProduct.purchasePrice,
              salePrice: newProduct.salePrice,
            }
          }
        })
      }

      return newProduct
    }, {
      maxWait: 10_000,
      timeout: 15_000,
    })

    await triggerInventoryUpdate({
      type: "create",
      catalogProductId: product.catalogProductId ?? undefined,
      message: `Nuevo producto creado: ${product.name}`,
    })

    return serializeAdminProduct(product) as unknown as ProductResponse
  }
}

export class PrismaUpdateProductRepository {
  async update(id: string, input: Partial<ProductInput>, userId?: string): Promise<ProductResponse> {
    const currentProduct = await prisma.product.findUnique({
      where: { id },
      select: {
        id: true,
        code: true,
        name: true,
        categoryId: true,
        parentId: true,
        purchasePrice: true,
        salePrice: true,
        stock: true,
        minimumStock: true,
        unit: true,
        supplierId: true,
        active: true,
        brandText: true,
        brandId: true,
        model: true,
        nextArrivalDate: true,
        description: true,
        photo: true,
        photos: true,
        catalogProductId: true,
        branchId: true,
      },
    })

    if (!currentProduct) {
      throw new Error("Product not found")
    }

    const newCode = input.code || currentProduct.code

    // Validate code uniqueness if changed
    if (input.code) {
      const existingCatalog = await prisma.productCatalog.findFirst({
        where: {
          code: newCode,
          id: { not: currentProduct.catalogProductId ?? undefined },
        },
        select: { id: true },
      })

      if (existingCatalog) {
        throw new Error(`Ya existe otro producto con el código "${newCode}" en el catálogo`)
      }
    }

    const mergedPhotoSource = input.photo !== undefined ? input.photo : currentProduct.photo
    const mergedPhotosSource = input.photos !== undefined ? input.photos : currentProduct.photos
    const normalizedImages = normalizeProductPhotos(
      mergedPhotoSource ?? null,
      mergedPhotosSource ?? [],
    )

    const product = await prisma.$transaction(async (tx) => {
      const catalog = await upsertCatalogFromProduct(
        tx,
        {
          code: newCode,
          name: input.name ?? currentProduct.name,
          categoryId: input.categoryId ?? currentProduct.categoryId,
          purchasePrice: Number(input.purchasePrice ?? currentProduct.purchasePrice),
          salePrice: Number(input.salePrice ?? currentProduct.salePrice),
          minimumStock: input.minimumStock ?? currentProduct.minimumStock,
          unit: input.unit ?? currentProduct.unit,
          supplierId: input.supplierId !== undefined ? input.supplierId : currentProduct.supplierId,
          brandId: input.brandId !== undefined ? input.brandId : currentProduct.brandId,
          brandText: input.brand !== undefined ? input.brand : currentProduct.brandText,
          model: input.model !== undefined ? input.model : currentProduct.model,
          nextArrivalDate:
            input.nextArrivalDate !== undefined
              ? (input.nextArrivalDate ? new Date(input.nextArrivalDate) : null)
              : currentProduct.nextArrivalDate,
          description: input.description !== undefined ? input.description : currentProduct.description,
          photo: normalizedImages.photo,
          photos: normalizedImages.photos,
          active: input.branchId ? currentProduct.active : (input.active ?? currentProduct.active),
        },
        currentProduct.catalogProductId,
      )

      const sharedLegacyProductData = {
        ...(input.code !== undefined && { code: input.code }),
        ...(input.name !== undefined && { name: input.name }),
        ...(input.categoryId !== undefined && { categoryId: input.categoryId }),
        ...(input.parentId !== undefined && { parentId: input.parentId }),
        ...(input.purchasePrice !== undefined && { purchasePrice: input.purchasePrice }),
        ...(input.salePrice !== undefined && { salePrice: input.salePrice }),
        ...(input.minimumStock !== undefined && { minimumStock: input.minimumStock }),
        ...(input.unit !== undefined && { unit: input.unit }),
        ...(input.supplierId !== undefined && { supplierId: input.supplierId === null ? null : input.supplierId }),
        ...(input.brandId !== undefined && { brandId: input.brandId === null ? null : input.brandId }),
        ...(input.brand !== undefined && { brandText: input.brand }),
        ...(input.model !== undefined && { model: input.model }),
        ...(input.sn !== undefined && { sn: input.sn }),
        ...(input.nextArrivalDate !== undefined && {
          nextArrivalDate: input.nextArrivalDate ? new Date(input.nextArrivalDate) : null,
        }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.photo !== undefined || input.photos !== undefined
          ? { photo: normalizedImages.photo, photos: normalizedImages.photos }
          : {}),
        catalogProductId: catalog.id,
      }

      if (input.branchId && input.active !== undefined) {
        await tx.product.updateMany({
          where: { catalogProductId: catalog.id, branchId: input.branchId },
          data: { active: input.active },
        })
      }
      else if (!input.branchId && input.active !== undefined) {
        await tx.product.updateMany({
          where: { catalogProductId: catalog.id },
          data: { active: input.active },
        })
      }

      const updatedProduct = await tx.product.update({
        where: { id },
        data: {
          ...(input.stock !== undefined && { stock: input.stock }),
          ...sharedLegacyProductData,
        },
        include: {
          category: true,
          parent: true,
          supplier: true,
          branch: true,
          brand: true,
        },
      })

      // Sync sibling branches
      if (currentProduct.catalogProductId) {
        await tx.product.updateMany({
          where: {
            catalogProductId: currentProduct.catalogProductId,
            id: { not: id },
          },
          data: sharedLegacyProductData,
        })
      }

      // Sync catalog state for previous catalog
      if (currentProduct.catalogProductId && currentProduct.catalogProductId !== catalog.id) {
        await syncCatalogBranchInventory(
          tx,
          currentProduct.catalogProductId,
          currentProduct.branchId ?? null,
        )
        await syncCatalogStateFromLegacy(tx, currentProduct.catalogProductId)
      }

      // Sync all sibling branches for new catalog
      const siblingBranches = await tx.product.findMany({
        where: { catalogProductId: catalog.id },
        select: { branchId: true },
      })

      const uniqueBranchIds = Array.from(
        new Set(siblingBranches.map((sibling) => sibling.branchId ?? null)),
      )
      await Promise.all(
        uniqueBranchIds.map((branchId) =>
          syncCatalogBranchInventory(tx, catalog.id, branchId),
        ),
      )

      await syncCatalogStateFromLegacy(tx, catalog.id)

      if (userId) {
        const changes: string[] = []
        if (input.name !== undefined && input.name !== currentProduct.name) changes.push(`Nombre ("${currentProduct.name}" -> "${input.name}")`)
        if (input.code !== undefined && input.code !== currentProduct.code) changes.push(`Código ("${currentProduct.code}" -> "${input.code}")`)
        if (input.purchasePrice !== undefined && Number(input.purchasePrice) !== Number(currentProduct.purchasePrice)) changes.push(`Precio Compra (${currentProduct.purchasePrice} -> ${input.purchasePrice})`)
        if (input.salePrice !== undefined && Number(input.salePrice) !== Number(currentProduct.salePrice)) changes.push(`Precio Venta (${currentProduct.salePrice} -> ${input.salePrice})`)
        if (input.stock !== undefined && input.stock !== currentProduct.stock) changes.push(`Stock (${currentProduct.stock} -> ${input.stock})`)
        if (input.minimumStock !== undefined && input.minimumStock !== currentProduct.minimumStock) changes.push(`Stock Mínimo (${currentProduct.minimumStock} -> ${input.minimumStock})`)
        if (input.description !== undefined && input.description !== currentProduct.description) changes.push(`Descripción`)
        if (input.brandId !== undefined && input.brandId !== currentProduct.brandId) changes.push(`Marca`)
        if (input.model !== undefined && input.model !== currentProduct.model) changes.push(`Modelo`)

        const changesText = changes.length > 0 ? `: ${changes.join(" | ")}` : ""

        await tx.activityLog.create({
          data: {
            userId,
            action: "PRODUCT_UPDATED",
            description: `Producto editado${changesText}`,
            metadata: {
              productId: updatedProduct.id,
              catalogProductId: catalog.id,
              oldValues: {
                name: currentProduct.name,
                code: currentProduct.code,
                purchasePrice: currentProduct.purchasePrice,
                salePrice: currentProduct.salePrice,
                stock: currentProduct.stock,
                minimumStock: currentProduct.minimumStock
              },
              newValues: {
                name: updatedProduct.name,
                code: updatedProduct.code,
                purchasePrice: updatedProduct.purchasePrice,
                salePrice: updatedProduct.salePrice,
                stock: updatedProduct.stock,
                minimumStock: updatedProduct.minimumStock
              }
            }
          }
        })
      }

      return updatedProduct
    }, {
      maxWait: 10_000,
      timeout: 30_000,
    })

    await triggerInventoryUpdate({
      type: "update",
      productId: product.id,
      catalogProductId: product.catalogProductId ?? undefined,
      message: `Producto actualizado: ${product.name}`,
    })

    return serializeAdminProduct(product) as unknown as ProductResponse
  }

  async delete(id: string): Promise<{ message: string; deletedProducts: number; deletedCatalog: boolean }> {
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    })

    if (!existingProduct) {
      throw new Error("Product not found")
    }

    const catalogIdToDelete = existingProduct.catalogProductId
    const productIdsToDelete = catalogIdToDelete
      ? (
          await prisma.product.findMany({
            where: { catalogProductId: catalogIdToDelete },
            select: { id: true },
          })
        ).map((product) => product.id)
      : [id]

    await prisma.$transaction([
      prisma.saleItem.deleteMany({ where: { productId: { in: productIdsToDelete } } }),
      prisma.purchaseItem.deleteMany({ where: { productId: { in: productIdsToDelete } } }),
      prisma.quotationItem.deleteMany({ where: { productId: { in: productIdsToDelete } } }),
      prisma.stockEntry.deleteMany({ where: { productId: { in: productIdsToDelete } } }),
      prisma.withdrawal.deleteMany({ where: { productId: { in: productIdsToDelete } } }),
      ...(catalogIdToDelete
        ? [
            prisma.stockTransferItem.deleteMany({
              where: { productCatalogId: catalogIdToDelete },
            }),
          ]
        : []),
      prisma.product.deleteMany({ where: { id: { in: productIdsToDelete } } }),
      ...(catalogIdToDelete
        ? [prisma.productCatalog.delete({ where: { id: catalogIdToDelete } })]
        : []),
    ])

    triggerInventoryUpdate({
      type: "delete",
      productId: id,
      catalogProductId: catalogIdToDelete ?? undefined,
    }).catch(() => {})

    return {
      message: "Product deleted successfully",
      deletedProducts: productIdsToDelete.length,
      deletedCatalog: Boolean(catalogIdToDelete),
    }
  }

  async toggleActive(id: string, active: boolean, branchId?: string): Promise<ProductResponse> {
    // Simplified placeholder - full logic in route
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        supplier: true,
        branch: true,
        brand: true,
      },
    })

    if (!product) {
      throw new Error("Product found")
    }

    return serializeAdminProduct(product) as unknown as ProductResponse
  }
}
