import type { PrismaClient } from "@prisma/client"
import bcrypt from "bcryptjs"

/**
 * Fixtures e2e. Todos los datos creados usan marcadores únicos (email, código,
 * nombres) para que el cleanup solo borre lo que crean los tests y nunca toque
 * datos reales de la base de desarrollo.
 */
export const E2E = {
  branchName: "Sucursal E2E",
  roleName: "admin", // admin => permisos completos (checkPermission / hasPermission)
  userEmail: "e2e.vendedor@test.local",
  userPassword: "E2E-Password-123!",
  userFirstName: "Vendedor",
  userLastName: "E2E",
  userCi: "88888888",
  categoryName: "Categoría E2E",
  productCode: "E2E-PROD-001",
  productName: "Producto E2E",
  clientName: "Cliente E2E",
  supplierName: "Proveedor E2E",
  supplierPhone: "77777777",
  salePrice: 10,
  purchasePrice: 5,
  initialStock: 5,
  openingBalance: 100,
}

/**
 * Elimina los datos creados por los tests e2e (identificados por los marcadores
 * de E2E). El rol "admin" se deja intacto (find-or-create en el seed).
 */
export async function cleanupE2EData(prisma: PrismaClient) {
  const branch = await prisma.branch.findUnique({
    where: { name: E2E.branchName },
  })
  const branchId = branch?.id ?? null

  if (branchId) {
    // Orden seguro por dependencias (FK)
    await prisma.stockEntry.deleteMany({ where: { product: { branchId } } })
    await prisma.saleItem.deleteMany({ where: { sale: { branchId } } })
    await prisma.installationInstaller.deleteMany({
      where: { installation: { sale: { branchId } } },
    })
    await prisma.installation.deleteMany({ where: { sale: { branchId } } })
    await prisma.commission.deleteMany({ where: { sale: { branchId } } })
    await prisma.sale.deleteMany({ where: { branchId } })
    await prisma.purchaseItem.deleteMany({ where: { purchase: { branchId } } })
    await prisma.purchase.deleteMany({ where: { branchId } })
    await prisma.cashMovement.deleteMany({ where: { cashRecord: { branchId } } })
    await prisma.cashRecord.deleteMany({ where: { branchId } })
    await prisma.product.deleteMany({ where: { branchId } })
  }

  // Clean up supplier by name marker
  await prisma.supplier.deleteMany({ where: { name: E2E.supplierName } })
  await prisma.user.deleteMany({ where: { email: E2E.userEmail } })
  await prisma.category.deleteMany({ where: { name: E2E.categoryName } })
  await prisma.branch.deleteMany({ where: { name: E2E.branchName } })

  await prisma.loginRateLimit.deleteMany({
    where: { key: { contains: E2E.userEmail } },
  })
}

/**
 * Crea el estado base: rol admin (find-or-create), sucursal, usuario vendedor,
 * categoría, producto con stock y una caja abierta para la sucursal.
 */
export async function seedE2EState(prisma: PrismaClient) {
  const role = await prisma.role.upsert({
    where: { name: E2E.roleName },
    update: {},
    create: { name: E2E.roleName, description: "Rol usado por los tests e2e" },
  })

  const branch = await prisma.branch.create({
    data: {
      name: E2E.branchName,
      address: "Dirección de prueba E2E",
    },
  })

  const user = await prisma.user.create({
    data: {
      ci: E2E.userCi,
      firstName: E2E.userFirstName,
      lastName: E2E.userLastName,
      email: E2E.userEmail,
      password: bcrypt.hashSync(E2E.userPassword, 10),
      status: "active",
      roleId: role.id,
      branchId: branch.id,
    },
  })

  const category = await prisma.category.create({
    data: { name: E2E.categoryName },
  })

  const product = await prisma.product.create({
    data: {
      code: E2E.productCode,
      name: E2E.productName,
      categoryId: category.id,
      purchasePrice: E2E.purchasePrice,
      salePrice: E2E.salePrice,
      stock: E2E.initialStock,
      minimumStock: 0,
      unit: "unidad",
      active: true,
      branchId: branch.id,
      createdByUserId: user.id,
    },
  })

  const supplier = await prisma.supplier.create({
    data: {
      name: E2E.supplierName,
      phone: E2E.supplierPhone,
      active: true,
    },
  })

  const cashRecord = await prisma.cashRecord.create({
    data: {
      date: new Date(),
      openingBalance: E2E.openingBalance,
      cashIncome: 0,
      cashExpenses: 0,
      closingBalance: E2E.openingBalance,
      userId: user.id,
      branchId: branch.id,
      status: "open",
    },
  })

  return { role, branch, user, category, product, cashRecord, supplier }
}
