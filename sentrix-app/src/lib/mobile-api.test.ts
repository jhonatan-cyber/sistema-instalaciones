import assert from "node:assert/strict"
import { afterEach, describe, it } from "node:test"
import {
  createBrand,
  cancelSale,
  createCashWithdrawal,
  createSale,
  createExpense,
  deleteExpense,
  getCategories,
  getCashRecords,
  getCashRecordSales,
  getCashClosurePreview,
  getExpenseCategories,
  getExpenses,
  openCashRecord,
  getBrandAssets,
  getBrandManagementData,
  createCategory,
  createSubcategory,
  createClient,
  createSupplier,
  deleteCategory,
  deleteSubcategory,
  deleteClient,
  deleteSupplier,
  deleteBrand,
  getClient,
  getClients,
  getProducts,
  getSaleDetail,
  getSaleRefunds,
  getSales,
  getSalesStats,
  refundSale,
  getPurchases,
  getQuotations,
  createQuotation,
  updateQuotation,
  setQuotationStatus,
  deleteQuotation,
  createPurchase,
  updatePurchase,
  deletePurchase,
  receivePurchase,
  payPurchase,
  createProduct,
  getProductFormOptions,
  suggestProductFeatures,
  suggestProductImages,
  uploadProductPhoto,
  getProduct,
  updateProduct,
  setProductActive,
  deleteProduct,
  getProductKardex,
  getPermissionsConfiguration,
  getRolePermissions,
  getRole,
  getRoles,
  getSupplierManagementData,
  getSupplierPriceHistory,
  getUserManagementData,
  createUser,
  updateUser,
  setUserStatus,
  deleteUser,
  setCategoryActive,
  setSubcategoryActive,
  setClientActive,
  setBrandActive,
  updateCategory,
  updateSubcategory,
  updateClient,
  updateSupplier,
  updateBrand,
  updateExpense,
  createRole,
  deleteRole,
  uploadBrandLogo,
  toggleRoleStatus,
  setSupplierActive,
  updateRole,
  updateRolePermissions,
  updateSale,
} from "./mobile-api.ts"

const originalApiUrl = process.env.EXPO_PUBLIC_API_URL
const originalFetch = globalThis.fetch

afterEach(() => {
  if (originalApiUrl === undefined) {
    delete process.env.EXPO_PUBLIC_API_URL
  } else {
    process.env.EXPO_PUBLIC_API_URL = originalApiUrl
  }
  globalThis.fetch = originalFetch
})

describe("mobile inventory API", () => {
  it("loads all parent categories and their nested subcategories", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    const response = {
      data: [{ id: "category-1", name: "Bebidas", children: [{ id: "subcategory-1", name: "Jugos" }] }],
      count: 1,
    }
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const categories = await getCategories("session-1")

    const requestUrl = new URL(requests[0].url)
    assert.equal(requestUrl.pathname, "/api/categories")
    assert.equal(requestUrl.searchParams.get("parentOnly"), "true")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer session-1")
    assert.equal(categories.data[0].children?.[0].id, "subcategory-1")
  })

  it("requests inventory products filtered by the selected category", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let requestUrl = ""
    globalThis.fetch = async (input) => {
      requestUrl = String(input)
      return { ok: true, status: 200, json: async () => ({ data: [], pagination: { total: 0, totalPages: 0 } }) } as Response
    }

    await getProducts("session-2", { search: "Cámara", categoryId: "category-1" })

    assert.equal(new URL(requestUrl).searchParams.get("categoryId"), "category-1")
    assert.equal(new URL(requestUrl).searchParams.get("search"), "Cámara")
  })

  it("creates products with the mobile bearer token and JSON payload", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let requestUrl = ""
    let requestInit: RequestInit | undefined
    const response = { id: "product-1", name: "Cámara", categoryId: "category-1", stock: 0 }
    globalThis.fetch = async (input, init) => {
      requestUrl = String(input)
      requestInit = init
      return { ok: true, status: 201, json: async () => response } as Response
    }

    const product = await createProduct("session-2", {
      name: "Cámara",
      categoryId: "category-1",
      salePrice: 120,
      photo: "/uploads/camera.jpg",
    })

    assert.equal(new URL(requestUrl).pathname, "/api/mobile/v1/products")
    assert.equal(requestInit?.method, "POST")
    assert.equal((requestInit?.headers as Record<string, string>).Authorization, "Bearer session-2")
    assert.equal((requestInit?.headers as Record<string, string>)["Content-Type"], "application/json")
    assert.deepEqual(JSON.parse(String(requestInit?.body)), {
      name: "Cámara",
      categoryId: "category-1",
      salePrice: 120,
      photo: "/uploads/camera.jpg",
    })
    assert.equal(product.id, "product-1")
  })

  it("loads product form options and requests AI features and image suggestions through the mobile contract", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return {
        ok: true,
        status: 200,
        json: async () => requests.length === 1
          ? { brands: [], suppliers: [], customerPriceMultiplier: 1.2 }
          : requests.length === 2
            ? { features: ["RESOLUCIÓN: 4 MP", "VISIÓN NOCTURNA"] }
            : { suggestions: [], queries: [] },
      } as Response
    }
    const suggestionInput = { name: "Cámara", brandName: "Dahua", model: "X1" }

    const options = await getProductFormOptions("session-forms")
    const features = await suggestProductFeatures("session-forms", suggestionInput)
    const images = await suggestProductImages("session-forms", suggestionInput)

    assert.equal(new URL(requests[0].url).pathname, "/api/mobile/v1/products/form-options")
    assert.equal(options.customerPriceMultiplier, 1.2)
    assert.deepEqual(JSON.parse(String(requests[1].init?.body)), { ...suggestionInput, action: "features" })
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { ...suggestionInput, action: "images" })
    assert.deepEqual(features.features, ["RESOLUCIÓN: 4 MP", "VISIÓN NOCTURNA"])
    assert.deepEqual(images.suggestions, [])
    assert.ok(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer session-forms"))
  })

  it("uploads a product photo as multipart without overriding the content type", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let request: { url: string; init?: RequestInit } | undefined
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 201, json: async () => ({ path: "/img/products/photo.webp", filename: "photo.webp" }) } as Response
    }
    const formData = new FormData()
    formData.append("file", "image")

    const uploaded = await uploadProductPhoto("session-forms", formData)

    assert.equal(new URL(request!.url).pathname, "/api/mobile/v1/products/photos")
    assert.equal(request!.init?.body, formData)
    assert.equal((request!.init?.headers as Record<string, string>)?.["Content-Type"], undefined)
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer session-forms")
    assert.equal(uploaded.path, "/img/products/photo.webp")
  })

  it("loads and manages a product and its kardex through the mobile API", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ id: "product-1", name: "Cámara", movements: [], total: 0 }) } as Response
    }
    const input = { name: "Cámara nueva", categoryId: "category-1", salePrice: 120, photo: null }

    await getProduct("session-2", "product/1")
    await updateProduct("session-2", "product/1", input)
    await setProductActive("session-2", "product/1", false)
    await deleteProduct("session-2", "product/1")
    await getProductKardex("session-2", "product/1", { page: 2, limit: 10, branchId: "branch-1" })

    assert.deepEqual(requests.map(({ init }) => init?.method ?? "GET"), ["GET", "PUT", "PATCH", "DELETE", "GET"])
    assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
      "/api/mobile/v1/products/product%2F1",
      "/api/mobile/v1/products/product%2F1",
      "/api/mobile/v1/products/product%2F1",
      "/api/mobile/v1/products/product%2F1",
      "/api/mobile/v1/products/product%2F1/kardex",
    ])
    assert.deepEqual(JSON.parse(String(requests[1].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { active: false })
    assert.equal(new URL(requests[4].url).searchParams.get("page"), "2")
    assert.equal(new URL(requests[4].url).searchParams.get("limit"), "10")
    assert.equal(new URL(requests[4].url).searchParams.get("branchId"), "branch-1")
    assert.ok(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer session-2"))
  })
})

describe("mobile clients API", () => {
  it("lists and fetches clients with the authenticated backend contract", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => [] } as Response
    }

    await getClients("session-1", "  María Pérez  ")
    await getClient("session-1", "client/1")

    assert.equal(new URL(requests[0].url).pathname, "/api/clients")
    assert.equal(new URL(requests[0].url).searchParams.get("search"), "María Pérez")
    assert.equal(requests[0].init?.headers && (requests[0].init?.headers as Record<string, string>).Authorization, "Bearer session-1")
    assert.equal(requests[1].url, "https://erp.somme.test/api/clients/client%2F1")
  })

  it("sends create, update, active-state, and delete requests", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ success: true }) } as Response
    }
    const input = { firstName: "María", lastName: "Pérez", ci: "123", phone: null, address: null }

    await createClient("session-2", input)
    await updateClient("session-2", "client-1", input)
    await setClientActive("session-2", "client-1", false)
    await deleteClient("session-2", "client-1")

    assert.deepEqual(requests.map(({ init }) => init?.method), ["POST", "PUT", "PATCH", "DELETE"])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { active: false })
    assert.equal(requests[3].init?.headers && (requests[3].init?.headers as Record<string, string>).Authorization, "Bearer session-2")
  })
})

describe("mobile suppliers API", () => {
  it("loads supplier management data and price history with Bearer authentication", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ suppliers: [], permissions: {} }) } as Response
    }

    await getSupplierManagementData("session-supplier")
    await getSupplierPriceHistory("session-supplier", "supplier/1")

    assert.equal(new URL(requests[0].url).pathname, "/api/mobile/v1/suppliers")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer session-supplier")
    assert.equal(requests[1].url, "https://erp.somme.test/api/suppliers/supplier%2F1/price-history")
  })

  it("uses the supplier CRUD routes and matching request payloads", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ success: true }) } as Response
    }
    const input = {
      name: "Acme Supply",
      company: "Acme",
      phone: "1234567",
      email: "sales@acme.test",
      address: "Calle 1",
    }

    await createSupplier("session-supplier", input)
    await updateSupplier("session-supplier", "supplier-1", input)
    await setSupplierActive("session-supplier", "supplier-1", false)
    await deleteSupplier("session-supplier", "supplier-1")

    assert.deepEqual(requests.map(({ init }) => init?.method), ["POST", "PUT", "PATCH", "DELETE"])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { active: false })
    assert.equal(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer session-supplier"), true)
  })
})

describe("mobile roles API", () => {
  it("loads roles and role details with the backend response shapes", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    const role = {
      id: "role-1",
      name: "Encargado",
      description: null,
      permissions: ["sales:view"],
      status: "active",
      createdAt: "2026-12-03T00:00:00.000Z",
      userCount: 2,
    }
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      const body = requests.length === 1
        ? { data: [role], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } }
        : role
      return { ok: true, status: 200, json: async () => body } as Response
    }

    const roles = await getRoles("session-role", "  Encargado  ")
    const details = await getRole("session-role", "role/1")

    assert.equal(new URL(requests[0].url).pathname, "/api/roles")
    assert.equal(new URL(requests[0].url).searchParams.get("search"), "Encargado")
    assert.equal(requests[1].url, "https://erp.somme.test/api/roles/role%2F1")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer session-role")
    assert.equal(roles.data[0].userCount, 2)
    assert.equal(details.permissions[0], "sales:view")
  })

  it("uses the backend create, update, status-toggle, and delete contracts", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    const role = {
      id: "role-1",
      name: "Encargado",
      description: "Supervisa la sucursal",
      permissions: ["sales:view"],
      status: "active",
      createdAt: "2026-12-03T00:00:00.000Z",
    }
    const responses = [
      role,
      role,
      { message: "Rol desactivado exitosamente", role: { ...role, status: "inactive" } },
      { message: "Rol eliminado exitosamente", affectedUsers: 0, usersUpdated: false, usersDeactivated: false },
    ]
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => responses[requests.length - 1] } as Response
    }
    const input = { name: "Encargado", description: "Supervisa la sucursal", permissions: ["sales:view"] }

    await createRole("session-role", input)
    await updateRole("session-role", "role/1", input)
    const statusResult = await toggleRoleStatus("session-role", "role/1")
    await deleteRole("session-role", "role/1")

    assert.deepEqual(requests.map(({ init }) => init?.method), ["POST", "PUT", "PATCH", "DELETE"])
    assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
      "/api/roles",
      "/api/roles/role%2F1",
      "/api/roles/role%2F1/toggle-status",
      "/api/roles/role%2F1",
    ])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.equal(statusResult.role.status, "inactive")
    assert.equal(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer session-role"), true)
  })
})

describe("mobile permissions API", () => {
  it("loads the backend permission matrix and selected role permissions", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      const body = requests.length === 1
        ? {
          modules: ["dashboard", "products"],
          actions: ["view", "edit"],
          moduleActions: { dashboard: ["view"], products: ["view", "edit"] },
          defaultPermissions: { admin: ["dashboard:view"] },
        }
        : {
          roleName: "Supervisor",
          permissions: ["products:view"],
          availableModules: ["dashboard", "products"],
          availableActions: ["view", "edit"],
          moduleActions: { dashboard: ["view"], products: ["view", "edit"] },
        }
      return { ok: true, status: 200, json: async () => body } as Response
    }

    const configuration = await getPermissionsConfiguration("permissions-session")
    const rolePermissions = await getRolePermissions("permissions-session", "Supervisor / Norte")

    assert.equal(new URL(requests[0].url).pathname, "/api/permissions")
    assert.equal(requests[1].url, "https://erp.somme.test/api/permissions/Supervisor%20%2F%20Norte")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer permissions-session")
    assert.deepEqual(configuration.moduleActions.products, ["view", "edit"])
    assert.deepEqual(rolePermissions.permissions, ["products:view"])
  })

  it("updates role permissions using the backend PUT contract", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let request: { url: string; init?: RequestInit } | undefined
    const response = {
      message: "Permisos actualizados exitosamente",
      roleName: "Supervisor",
      permissions: ["inventory:view", "products:view"],
      synchronizedPermissions: ["products:view"],
    }
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const result = await updateRolePermissions("permissions-session", "Supervisor", ["inventory:view"])

    assert.equal(new URL(request!.url).pathname, "/api/permissions/Supervisor")
    assert.equal(request!.init?.method, "PUT")
    assert.deepEqual(JSON.parse(String(request!.init?.body)), { permissions: ["inventory:view"] })
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer permissions-session")
    assert.deepEqual(result.synchronizedPermissions, ["products:view"])
    assert.deepEqual(result.permissions, ["inventory:view", "products:view"])
  })
})

describe("mobile sales API", () => {
  it("sends the selected registered client id when creating a sale", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let requestBody: unknown
    globalThis.fetch = async (_input, init) => {
      requestBody = JSON.parse(String(init?.body))
      return { ok: true, status: 201, json: async () => ({}) } as Response
    }

    await createSale("sales-session", {
      branchId: "branch-1",
      clientId: "client-1",
      clientName: "Ana Pérez",
      date: "2026-12-03",
      items: [{ productId: "product-1", quantity: 1, price: 225, priceType: "customer" }],
      paymentMethod: "efectivo",
      payments: [{ method: "efectivo", amount: 225 }],
      subtotal: 225,
      tax: 0,
      discount: 0,
      total: 225,
      quotationId: "quotation-1",
    })

    assert.deepEqual(requestBody, {
      branchId: "branch-1",
      clientId: "client-1",
      clientName: "Ana Pérez",
      date: "2026-12-03",
      items: [{ productId: "product-1", quantity: 1, price: 225, priceType: "customer" }],
      paymentMethod: "efectivo",
      payments: [{ method: "efectivo", amount: 225 }],
      subtotal: 225,
      tax: 0,
      discount: 0,
      total: 225,
      quotationId: "quotation-1",
    })
  })

  it("loads sales pages using the requested pagination and bearer session", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let request: { url: string; init?: RequestInit } | undefined
    const response = { data: [], pagination: { page: 3, limit: 20, total: 45, totalPages: 3 } }
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const result = await getSales("sales-session", {
      search: "  Ana  ",
      status: "completada",
      paymentMethod: "efectivo",
      dateFilter: "custom",
      startDate: "2026-12-01",
      endDate: "2026-12-08",
      branchId: "branch-1",
      page: 3,
      limit: 20,
    })

    const requestUrl = new URL(request!.url)
    assert.equal(requestUrl.pathname, "/api/mobile/v1/sales")
    assert.equal(requestUrl.searchParams.get("search"), "Ana")
    assert.equal(requestUrl.searchParams.get("status"), "completada")
    assert.equal(requestUrl.searchParams.get("paymentMethod"), "efectivo")
    assert.equal(requestUrl.searchParams.get("dateFilter"), "custom")
    assert.equal(requestUrl.searchParams.get("startDate"), "2026-12-01")
    assert.equal(requestUrl.searchParams.get("endDate"), "2026-12-08")
    assert.equal(requestUrl.searchParams.get("branchId"), "branch-1")
    assert.equal(requestUrl.searchParams.get("page"), "3")
    assert.equal(requestUrl.searchParams.get("limit"), "20")
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer sales-session")
    assert.deepEqual(result, response)
  })

  it("loads sales statistics with the applied management filters and bearer session", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let request: { url: string; init?: RequestInit } | undefined
    const response = {
      totalSales: 4,
      completedSales: 2,
      pendingSales: 1,
      cancelledSales: 1,
      totalSold: 360,
      totalCompleted: 300,
      totalCancelled: 60,
    }
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const result = await getSalesStats("sales-session", {
      search: "Ana",
      status: "all",
      paymentMethod: "efectivo",
      dateFilter: "month",
      branchId: "branch-1",
    })

    const requestUrl = new URL(request!.url)
    assert.equal(requestUrl.pathname, "/api/sales/stats")
    assert.equal(requestUrl.searchParams.get("search"), "Ana")
    assert.equal(requestUrl.searchParams.get("paymentMethod"), "efectivo")
    assert.equal(requestUrl.searchParams.get("dateFilter"), "month")
    assert.equal(requestUrl.searchParams.get("branchId"), "branch-1")
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer sales-session")
    assert.deepEqual(result, response)
  })

  it("uses protected mobile endpoints for sale detail, edit, cancellation, and refunds", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ id: "sale/1" }) } as Response
    }
    const edit = {
      branchId: "branch-1",
      clientName: "Ana",
      items: [{ productId: "product-1", quantity: 1, price: 90, subtotal: 90 }],
      subtotal: 90,
      tax: 0,
      discount: 0,
      total: 90,
      paymentMethod: "efectivo",
    }

    await getSaleDetail("sales-session", "sale/1")
    await updateSale("sales-session", "sale/1", edit)
    await cancelSale("sales-session", "sale/1", { refundMethod: "efectivo" })
    await refundSale("sales-session", "sale/1", {
      amount: 90,
      reason: "Cambio",
      items: [{ productId: "product-1", quantity: 1 }],
      idempotencyKey: "refund-1",
    })

    assert.deepEqual(requests.map(({ url, init }) => [new URL(url).pathname, init?.method ?? "GET"]), [
      ["/api/mobile/v1/sales/sale%2F1", "GET"],
      ["/api/mobile/v1/sales/sale%2F1", "PUT"],
      ["/api/mobile/v1/sales/sale%2F1", "PATCH"],
      ["/api/mobile/v1/sales/sale%2F1/refunds", "POST"],
    ])
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), {
      status: "cancelada",
      refundMethod: "efectivo",
    })
    assert.equal((requests[3].init?.headers as Record<string, string>).Authorization, "Bearer sales-session")
  })

  it("loads refund history from the protected per-sale route", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let request: { url: string; init?: RequestInit } | undefined
    const response = [{ id: "refund-1", saleId: "sale-1", amount: 20, items: [] }]
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const refunds = await getSaleRefunds("sales-session", "sale-1")

    assert.equal(new URL(request!.url).pathname, "/api/mobile/v1/sales/sale-1/refunds")
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer sales-session")
    assert.deepEqual(refunds, response)
  })

  it("loads sales associated with an authorized mobile cash record", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    let request: { url: string; init?: RequestInit } | undefined
    const response = [{ id: "sale-1", total: 80, items: [] }]
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const sales = await getCashRecordSales("cash-session", "cash/1")

    assert.equal(new URL(request!.url).pathname, "/api/mobile/v1/cash-records/cash%2F1/sales")
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer cash-session")
    assert.deepEqual(sales, response)
  })
})

describe("mobile category management API", () => {
  it("uses the categories CRUD contract with Bearer authentication", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ success: true, message: "OK", action: "deleted" }) } as Response
    }
    const input = { name: "Bebidas", description: "Bebidas varias", parentId: null }

    await createCategory("session-3", input)
    await updateCategory("session-3", "category/1", input)
    await setCategoryActive("session-3", "category-1", false)
    await deleteCategory("session-3", "category-1")

    assert.deepEqual(requests.map(({ init }) => init?.method), ["POST", "PUT", "PATCH", "DELETE"])
    assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
      "/api/categories",
      "/api/categories/category%2F1",
      "/api/categories/category-1",
      "/api/categories/category-1",
    ])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { active: false })
    assert.equal((requests[3].init?.headers as Record<string, string>).Authorization, "Bearer session-3")
  })

  it("uses the subcategory CRUD contract and preserves the parent id", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ success: true, message: "OK", action: "deleted" }) } as Response
    }
    const input = { name: "Jugos", description: null, parentId: "category-1" }

    await createSubcategory("session-4", input)
    await updateSubcategory("session-4", "subcategory/1", input)
    await setSubcategoryActive("session-4", "subcategory-1", true)
    await deleteSubcategory("session-4", "subcategory-1")

    assert.deepEqual(requests.map(({ init }) => init?.method), ["POST", "PUT", "PATCH", "DELETE"])
    assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
      "/api/subcategories",
      "/api/subcategories/subcategory%2F1",
      "/api/subcategories/subcategory-1",
      "/api/subcategories/subcategory-1",
    ])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.equal((requests[3].init?.headers as Record<string, string>).Authorization, "Bearer session-4")
  })
})

describe("mobile brands API", () => {
  it("loads brand data and permissions from the mobile management endpoint", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return {
        ok: true,
        status: 200,
        json: async () => ({
          brands: [{ id: "brand-1", name: "Marca", logo: null, active: true, _count: { products: 4 } }],
          permissions: { create: true, edit: false, delete: false, activate: true, deactivate: false },
        }),
      } as Response
    }

    const result = await getBrandManagementData("brand-session")

    assert.equal(new URL(requests[0].url).pathname, "/api/mobile/v1/brands")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer brand-session")
    assert.equal(result.brands[0]._count?.products, 4)
    assert.deepEqual(result.permissions, {
      create: true,
      edit: false,
      delete: false,
      activate: true,
      deactivate: false,
    })
  })

  it("sends create, update, active-state, and delete requests using the ERP contract", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ success: true }) } as Response
    }
    const input = { id: "offline-brand-1", name: "Marca", logo: "https://example.test/logo.png" }

    await createBrand("brand-session", input)
    await updateBrand("brand-session", "brand/1", input)
    await setBrandActive("brand-session", "brand-1", false)
    await deleteBrand("brand-session", "brand-1")

    assert.deepEqual(requests.map(({ init }) => init?.method), ["POST", "PUT", "PATCH", "DELETE"])
    assert.deepEqual(requests.map(({ url }) => new URL(url).pathname), [
      "/api/brands",
      "/api/brands/brand%2F1",
      "/api/brands/brand-1",
      "/api/brands/brand-1",
    ])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[1].init?.body)), { name: "Marca", logo: input.logo })
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { active: false })
    assert.equal((requests[3].init?.headers as Record<string, string>).Authorization, "Bearer brand-session")
  })

  it("loads the protected logo library and uploads image data as multipart without setting a content type", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return {
        ok: true,
        status: 200,
        json: async () => requests.length === 1
          ? { data: [{ name: "Logo", path: "/img/brands/logo.png" }] }
          : { path: "/img/brands/new-logo.png" },
      } as Response
    }
    const formData = new FormData()
    formData.append("file", "image-data")

    const assets = await getBrandAssets("brand-session")
    const uploaded = await uploadBrandLogo("brand-session", formData)

    assert.equal(new URL(requests[0].url).pathname, "/api/brands/assets")
    assert.equal(assets[0].path, "/img/brands/logo.png")
    assert.equal(new URL(requests[1].url).pathname, "/api/uploads/brand-logo")
    assert.equal(requests[1].init?.body, formData)
    assert.equal((requests[1].init?.headers as Record<string, string>).Authorization, "Bearer brand-session")
    assert.equal((requests[1].init?.headers as Record<string, string>)?.["Content-Type"], undefined)
    assert.equal(uploaded.path, "/img/brands/new-logo.png")
  })
})

describe("mobile cash API", () => {
  it("loads expected cash from the mobile closure preview endpoint", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let request: { url: string; init?: RequestInit } | undefined
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 200, json: async () => ({ expectedCash: 450 }) } as Response
    }

    const preview = await getCashClosurePreview("cash-session", "cash-1")

    assert.equal(new URL(request!.url).pathname, "/api/mobile/v1/cash-records/cash-1/close")
    assert.equal(request!.init?.method, undefined)
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer cash-session")
    assert.deepEqual(preview, { expectedCash: 450 })
  })

  it("creates an idempotent cash withdrawal for the selected cash record", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let request: { url: string; init?: RequestInit } | undefined
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 201, json: async () => ({ idempotencyKey: "withdrawal-key" }) } as Response
    }

    await createCashWithdrawal("cash-session", "cash/1", {
      amount: 25,
      reason: "Retiro para depósito",
      notes: "Turno mañana",
      idempotencyKey: "withdrawal-key",
    })

    assert.equal(new URL(request!.url).pathname, "/api/mobile/v1/cash-records/cash%2F1/withdrawals")
    assert.deepEqual(JSON.parse(String(request!.init?.body)), {
      amount: 25,
      reason: "Retiro para depósito",
      notes: "Turno mañana",
      idempotencyKey: "withdrawal-key",
    })
    assert.equal((request!.init?.headers as Record<string, string>).Authorization, "Bearer cash-session")
  })

  it("sends opening notes with a cash record request", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let request: { url: string; init?: RequestInit } | undefined
    globalThis.fetch = async (input, init) => {
      request = { url: String(input), init }
      return { ok: true, status: 201, json: async () => ({ id: "cash-1" }) } as Response
    }

    await openCashRecord("cash-session", "branch-1", 125, "Fondo de apertura")

    assert.equal(new URL(request!.url).pathname, "/api/mobile/v1/cash-records")
    assert.deepEqual(JSON.parse(String(request!.init?.body)), {
      branchId: "branch-1",
      openingBalance: 125,
      notes: "Fondo de apertura",
    })
  })

  it("loads branch cash history with the backend filters", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    const response = [{ id: "cash-1", branchId: "branch/1", date: "2026-11-03" }]
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const records = await getCashRecords("cash-session", "branch/1", {
      month: "2026-11",
      status: "closed",
      search: "  caja-1  ",
      startDate: "2026-11-03",
      endDate: "2026-11-30",
    })

    const requestUrl = new URL(requests[0].url)
    assert.equal(requestUrl.pathname, "/api/mobile/v1/cash-records")
    assert.equal(requestUrl.searchParams.get("branchId"), "branch/1")
    assert.equal(requestUrl.searchParams.get("month"), "2026-11")
    assert.equal(requestUrl.searchParams.get("status"), "closed")
    assert.equal(requestUrl.searchParams.get("search"), "caja-1")
    assert.equal(requestUrl.searchParams.get("startDate"), "2026-11-03")
    assert.equal(requestUrl.searchParams.get("endDate"), "2026-11-30")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer cash-session")
    assert.deepEqual(records, response)
  })

  it("loads cash history without forcing a branch filter", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    let requestUrl = ""
    globalThis.fetch = async (input) => {
      requestUrl = String(input)
      return { ok: true, status: 200, json: async () => [] } as Response
    }

    await getCashRecords("cash-session", null)

    assert.equal(new URL(requestUrl).searchParams.get("branchId"), null)
  })
})

describe("mobile users API", () => {
  it("loads user records and permission capabilities with the backend search contract", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    const response = {
      users: [{ id: "user-1", firstName: "Ana", lastName: "Pérez" }],
      permissions: { create: true, edit: false, delete: false },
    }
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const result = await getUserManagementData("user-session", "  Ana Pérez  ")

    const requestUrl = new URL(requests[0].url)
    assert.equal(requestUrl.pathname, "/api/mobile/v1/users")
    assert.equal(requestUrl.searchParams.get("search"), "Ana Pérez")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer user-session")
    assert.deepEqual(result, response)
  })

  it("delegates create, edit, status, and delete operations to permission-protected ERP routes", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({ id: "user-1", status: "inactive", message: "ok" }) } as Response
    }
    const input = {
      ci: "1234567",
      firstName: "Ana",
      lastName: "Pérez",
      email: "ana@example.com",
      password: "secure12345",
      roleId: "role-1",
      branchId: "branch-1",
    }

    await createUser("user-session", input)
    await updateUser("user-session", "user/1", { ...input, password: undefined })
    await setUserStatus("user-session", "user/1", "inactive")
    await deleteUser("user-session", "user/1")

    assert.deepEqual(requests.map(({ url, init }) => [new URL(url).pathname, init?.method]), [
      ["/api/users", "POST"],
      ["/api/users/user%2F1", "PUT"],
      ["/api/users/user%2F1/toggle-status", "PATCH"],
      ["/api/users/user%2F1", "DELETE"],
    ])
    assert.deepEqual(JSON.parse(String(requests[0].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), { status: "inactive" })
    assert.equal((requests[3].init?.headers as Record<string, string>).Authorization, "Bearer user-session")
  })
})

describe("mobile expenses API", () => {
  it("loads expenses using the backend branch, search, category, and date filters", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test/"
    const requests: { url: string; init?: RequestInit }[] = []
    const response = [{ id: "expense-1", description: "Servicio de luz", amount: 25, category: "Servicios" }]
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => response } as Response
    }

    const expenses = await getExpenses("expense-session", "branch/1", {
      search: "  luz  ",
      category: "Servicios",
      date: "2026-12-04",
      dateFrom: "2026-12-01",
      dateTo: "2026-12-04",
      dateFilter: "month",
    })

    const requestUrl = new URL(requests[0].url)
    assert.equal(requestUrl.pathname, "/api/mobile/v1/expenses")
    assert.equal(requestUrl.searchParams.get("branchId"), "branch/1")
    assert.equal(requestUrl.searchParams.get("search"), "luz")
    assert.equal(requestUrl.searchParams.get("category"), "Servicios")
    assert.equal(requestUrl.searchParams.get("date"), "2026-12-04")
    assert.equal(requestUrl.searchParams.get("dateFrom"), "2026-12-01")
    assert.equal(requestUrl.searchParams.get("dateTo"), "2026-12-04")
    assert.equal(requestUrl.searchParams.get("dateFilter"), "month")
    assert.equal((requests[0].init?.headers as Record<string, string>).Authorization, "Bearer expense-session")
    assert.deepEqual(expenses, response)
  })

  it("loads categories and delegates create, edit, and delete to the protected backend routes", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      const response = requests.length === 1
        ? ["Servicios", "Suministros"]
        : { id: "expense-1", description: "Servicio", amount: 50, category: "Servicios" }
      return { ok: true, status: 200, json: async () => response } as Response
    }
    const input = {
      branchId: "branch-1",
      date: "2026-12-04T10:30:00",
      description: "Servicio de internet",
      amount: 50,
      category: "Servicios",
      responsibleUserId: "user-1",
      notes: "Pago mensual",
    }

    const categories = await getExpenseCategories("expense-session")
    await createExpense("expense-session", input)
    await updateExpense("expense-session", "expense/1", input)
    await deleteExpense("expense-session", "expense/1")

    assert.deepEqual(categories, ["Servicios", "Suministros"])
    assert.deepEqual(requests.map(({ url, init }) => [new URL(url).pathname, init?.method]), [
      ["/api/expenses/categories", undefined],
      ["/api/mobile/v1/expenses", "POST"],
      ["/api/expenses/expense%2F1", "PUT"],
      ["/api/expenses/expense%2F1", "DELETE"],
    ])
    assert.deepEqual(JSON.parse(String(requests[1].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[2].init?.body)), input)
    assert.ok(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer expense-session"))
  })
})

describe("mobile quotations API", () => {
  it("loads quotations with backend filters and supports protected CRUD actions", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      const response = requests.length === 1
        ? [{ id: "quotation-1", status: "activa" }]
        : { id: "quotation-1", status: "activa" }
      return { ok: true, status: 200, json: async () => response } as Response
    }
    const input = {
      date: "2026-12-05T12:00:00-04:00",
      clientId: "client-1",
      clientName: "Ana Pérez",
      clientPhone: "70000000",
      sellerUserId: "user-1",
      items: [{ productId: "product-1", productName: "Producto", quantity: 2, price: 50, subtotal: 100 }],
      subtotal: 100,
      tax: 13.5,
      discount: 5,
      shippingCost: 10,
      installationCost: 5,
      iva: 10,
      installationDetail: "Instalación básica",
      notes: "Entrega coordinada",
      total: 123.5,
      validUntil: "2027-01-04T12:00:00-04:00",
      status: "activa" as const,
    }

    await getQuotations("quote-session", { search: "Ana", status: "activa", dateFilter: "thisMonth" })
    await createQuotation("quote-session", input)
    await updateQuotation("quote-session", "quote/1", input)
    await setQuotationStatus("quote-session", "quote/1", "convertida")
    await deleteQuotation("quote-session", "quote/1")

    const listUrl = new URL(requests[0].url)
    assert.equal(listUrl.pathname, "/api/quotations")
    assert.equal(listUrl.searchParams.get("search"), "Ana")
    assert.equal(listUrl.searchParams.get("status"), "activa")
    assert.equal(listUrl.searchParams.get("dateFilter"), "thisMonth")
    assert.deepEqual(requests.map(({ url, init }) => [new URL(url).pathname, init?.method]), [
      ["/api/quotations", undefined],
      ["/api/quotations", "POST"],
      ["/api/quotations/quote%2F1", "PUT"],
      ["/api/quotations/quote%2F1", "PATCH"],
      ["/api/quotations/quote%2F1", "DELETE"],
    ])
    assert.deepEqual(JSON.parse(String(requests[1].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[3].init?.body)), { status: "convertida" })
    assert.ok(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer quote-session"))
  })
})

describe("mobile purchases API", () => {
  it("uses protected purchase routes and omits the all-branches filter", async () => {
    process.env.EXPO_PUBLIC_API_URL = "https://erp.somme.test"
    const requests: { url: string; init?: RequestInit }[] = []
    globalThis.fetch = async (input, init) => {
      requests.push({ url: String(input), init })
      return { ok: true, status: 200, json: async () => ({}) } as Response
    }
    const input = {
      date: "2026-12-05T16:00:00.000Z",
      supplierId: "supplier-1",
      buyerUserId: "user-1",
      branchId: "branch-1",
      items: [{ productId: "branch-product-1", productName: "Cámara", quantity: 2, price: 25, subtotal: 50 }],
      subtotal: 50,
      tax: 0,
      total: 50,
      paymentMethod: "efectivo" as const,
      notes: null,
      status: "borrador" as const,
    }

    await getProducts("purchase-session", { search: "Camara", supplierId: "supplier-1", branchId: "branch-1", limit: 50 })
    await getPurchases("purchase-session", "all")
    await getPurchases("purchase-session", "branch-1")
    await createPurchase("purchase-session", input)
    await updatePurchase("purchase-session", "purchase/1", input)
    await receivePurchase("purchase-session", "purchase/1", {
      items: [{ purchaseItemId: "purchase-item-1", quantity: 2 }],
    })
    await payPurchase("purchase-session", "purchase/1")
    await deletePurchase("purchase-session", "purchase/1")

    const productUrl = new URL(requests[0].url)
    assert.equal(productUrl.pathname, "/api/mobile/v1/products")
    assert.equal(productUrl.searchParams.get("supplierId"), "supplier-1")
    assert.equal(productUrl.searchParams.get("branchId"), "branch-1")
    assert.equal(productUrl.searchParams.get("limit"), "50")
    assert.equal(requests[1].url, "https://erp.somme.test/api/purchases")
    assert.equal(new URL(requests[2].url).searchParams.get("branchId"), "branch-1")
    assert.deepEqual(requests.slice(3).map(({ url, init }) => [new URL(url).pathname, init?.method]), [
      ["/api/purchases", "POST"],
      ["/api/purchases/purchase%2F1", "PUT"],
      ["/api/purchases/purchase%2F1/receive", "POST"],
      ["/api/purchases/purchase%2F1/pay", "POST"],
      ["/api/purchases/purchase%2F1", "DELETE"],
    ])
    assert.deepEqual(JSON.parse(String(requests[3].init?.body)), input)
    assert.deepEqual(JSON.parse(String(requests[5].init?.body)), {
      items: [{ purchaseItemId: "purchase-item-1", quantity: 2 }],
    })
    assert.ok(requests.every(({ init }) => (init?.headers as Record<string, string>).Authorization === "Bearer purchase-session"))
  })
})