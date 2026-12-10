import type { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePermissionMock = vi.fn()
const isPermissionErrorMock = vi.fn(() => false)
const getCurrentUserForAuthWithPrismaMock = vi.fn()
const buildInstallationListFiltersMock = vi.fn()
const listInstallationsWithPrismaMock = vi.fn()
const createInstallationFromUnknownWithPrismaMock = vi.fn()

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: isPermissionErrorMock,
}))

vi.mock("@/modules/users/interface/api/users", () => ({
  getCurrentUserForAuthWithPrisma: getCurrentUserForAuthWithPrismaMock,
}))

vi.mock("@/modules/installations/interface/api/installations", () => ({
  buildInstallationListFilters: buildInstallationListFiltersMock,
  listInstallationsWithPrisma: listInstallationsWithPrismaMock,
  createInstallationFromUnknownWithPrisma: createInstallationFromUnknownWithPrismaMock,
}))

describe("/api/installations", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    requirePermissionMock.mockResolvedValue({ userId: "user-1" })
    getCurrentUserForAuthWithPrismaMock.mockResolvedValue({ isAdmin: true })
  })

  it("delegates GET filter building and listing to the installations module", async () => {
    buildInstallationListFiltersMock.mockReturnValueOnce({
      userId: "user-1",
      isAdmin: true,
      status: undefined,
    })
    listInstallationsWithPrismaMock.mockResolvedValueOnce([])

    const { GET } = await import("./route")
    const response = await GET(
      new Request("http://localhost/api/installations?status=all&installerId=inst-1") as unknown as NextRequest,
    )

    expect(response.status).toBe(200)
    expect(buildInstallationListFiltersMock).toHaveBeenCalledWith(
      { status: "all", installerId: "inst-1" },
      { userId: "user-1", isAdmin: true },
    )
    expect(listInstallationsWithPrismaMock).toHaveBeenCalled()
  })

  it("delegates POST creation to the installations module", async () => {
    createInstallationFromUnknownWithPrismaMock.mockResolvedValueOnce({ id: "inst-1" })

    const { POST } = await import("./route")
    const request = new Request("http://localhost/api/installations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        scheduledAt: "2026-04-25T10:00:00.000Z",
        clientName: "Cliente Demo",
      }),
    }) as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(201)
    expect(createInstallationFromUnknownWithPrismaMock).toHaveBeenCalledWith(
      {
        scheduledAt: "2026-04-25T10:00:00.000Z",
        clientName: "Cliente Demo",
      },
      "user-1",
    )
  })

  it("delegates POST creation passing the order service contract fields", async () => {
    createInstallationFromUnknownWithPrismaMock.mockResolvedValueOnce({ id: "inst-1" })

    const { POST } = await import("./route")
    const request = new Request("http://localhost/api/installations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        scheduledAt: "2026-04-25T10:00:00.000Z",
        clientName: "Cliente Demo",
        workToDo: "Instalación de cámara 4K y cableado",
        extraChargesApplicable: true,
        extraChargesNote: "Material adicional se cobra aparte",
      }),
    }) as unknown as NextRequest

    const response = await POST(request)

    expect(response.status).toBe(201)
    expect(createInstallationFromUnknownWithPrismaMock).toHaveBeenCalledWith(
      {
        scheduledAt: "2026-04-25T10:00:00.000Z",
        clientName: "Cliente Demo",
        workToDo: "Instalación de cámara 4K y cableado",
        extraChargesApplicable: true,
        extraChargesNote: "Material adicional se cobra aparte",
      },
      "user-1",
    )
  })

  it("routes queued technical visit reports through the existing installations API", async () => {
    createInstallationFromUnknownWithPrismaMock.mockResolvedValueOnce({ id: "visit-1" })

    const { POST } = await import("./route")
    const report = {
      id: "visit-1",
      serviceType: "technical_visit",
      scheduledAt: "2026-04-25T10:00:00.000Z",
      clientName: "Ana Pérez",
      technicalDiagnosis: "Checklist de visita",
    }
    const response = await POST(new Request("http://localhost/api/installations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(report),
    }) as unknown as NextRequest)

    expect(response.status).toBe(201)
    expect(requirePermissionMock).toHaveBeenCalledWith(expect.anything(), "installations", "edit")
    expect(createInstallationFromUnknownWithPrismaMock).toHaveBeenCalledWith(report, "user-1")
  })
})
