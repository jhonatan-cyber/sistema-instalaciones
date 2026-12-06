import { QueryClient } from "@tanstack/react-query"
import { beforeEach, describe, expect, it } from "vitest"
import { dashboardQueryKeys, invalidateDashboardQueries } from "./query-keys"

describe("invalidateDashboardQueries", () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    })
  })

  it("invalida stats, charts, financial y la vista adaptativa (cualquier combinación de módulos)", async () => {
    // Siembra las claves como si ya estuvieran cacheadas
    queryClient.setQueryData(dashboardQueryKeys.stats, { ok: true })
    queryClient.setQueryData(dashboardQueryKeys.charts("7days"), { ok: true })
    queryClient.setQueryData(
      dashboardQueryKeys.financial("expensesStart=2026-08-01&salesBranch=all"),
      { ok: true },
    )
    // La vista adaptativa arma la clave con los módulos en la URL; el prefijo
    // debe invalidar todas las variantes.
    queryClient.setQueryData(["adaptive-dashboard", "sales%2Ccash"], {
      ok: true,
    })
    queryClient.setQueryData(["adaptive-dashboard", "inventory"], { ok: true })

    await invalidateDashboardQueries(queryClient)

    expect(
      queryClient.getQueryState(dashboardQueryKeys.stats)?.isInvalidated,
    ).toBe(true)
    expect(
      queryClient.getQueryState(dashboardQueryKeys.charts("7days"))
        ?.isInvalidated,
    ).toBe(true)
    expect(
      queryClient.getQueryState(
        dashboardQueryKeys.financial("expensesStart=2026-08-01&salesBranch=all"),
      )?.isInvalidated,
    ).toBe(true)
    expect(
      queryClient.getQueryState(["adaptive-dashboard", "sales%2Ccash"])
        ?.isInvalidated,
    ).toBe(true)
    expect(
      queryClient.getQueryState(["adaptive-dashboard", "inventory"])
        ?.isInvalidated,
    ).toBe(true)
  })

  it("no invalida consultas fuera del dashboard", async () => {
    queryClient.setQueryData(["sales", "list"], { ok: true })

    await invalidateDashboardQueries(queryClient)

    expect(queryClient.getQueryState(["sales", "list"])?.isInvalidated).not.toBe(
      true,
    )
  })
})
