import { describe, expect, it } from "vitest"
import {
  BRANCH_STATE_LEGEND,
  getBranchBarFill,
  getBranchState,
} from "./branch-state"

const base = {
  focusedBranch: null,
  globalBranchName: null,
  detailSaleBranch: null,
}

describe("getBranchState", () => {
  it("devuelve default sin filtros ni modal", () => {
    expect(getBranchState({ branch: "Centro", ...base })).toBe("default")
  })

  it("devuelve filtered para la sucursal enfocada en la tabla", () => {
    expect(
      getBranchState({ branch: "Centro", ...base, focusedBranch: "Centro" }),
    ).toBe("filtered")
  })

  it("devuelve filtered para la sucursal del filtro global", () => {
    expect(
      getBranchState({ branch: "Norte", ...base, globalBranchName: "Norte" }),
    ).toBe("filtered")
  })

  it("devuelve detail para la sucursal de la venta abierta en el modal", () => {
    expect(
      getBranchState({ branch: "Centro", ...base, detailSaleBranch: "Centro" }),
    ).toBe("detail")
  })

  it("filtered tiene prioridad sobre detail cuando coinciden", () => {
    expect(
      getBranchState({
        branch: "Centro",
        ...base,
        focusedBranch: "Centro",
        detailSaleBranch: "Centro",
      }),
    ).toBe("filtered")
  })
})

describe("getBranchBarFill", () => {
  it("usa verde por defecto sin estado activo", () => {
    expect(getBranchBarFill({ branch: "Centro", ...base }, false)).toBe("#10b981")
  })

  it("atenuiza en gris las barras default con estado activo", () => {
    expect(getBranchBarFill({ branch: "Norte", ...base }, true)).toBe("#d1d5db")
  })

  it("usa verde oscuro para la sucursal filtrada", () => {
    expect(
      getBranchBarFill(
        { branch: "Centro", ...base, focusedBranch: "Centro" },
        true,
      ),
    ).toBe("#059669")
  })

  it("usa ámbar para la sucursal de la venta abierta", () => {
    expect(
      getBranchBarFill(
        { branch: "Centro", ...base, detailSaleBranch: "Centro" },
        true,
      ),
    ).toBe("#d97706")
  })
})

describe("BRANCH_STATE_LEGEND", () => {
  it("lista los 4 estados con los colores consistentes con getBranchBarFill", () => {
    expect(BRANCH_STATE_LEGEND).toEqual([
      { state: "default", label: "Sin filtro", color: "#10b981" },
      { state: "filtered", label: "Sucursal filtrada", color: "#059669" },
      { state: "detail", label: "Venta abierta", color: "#d97706" },
      { state: "dimmed", label: "Atenuado", color: "#d1d5db" },
    ])
  })
})
