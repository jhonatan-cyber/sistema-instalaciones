// Estado de una sucursal en el card "Ventas por Sucursal" del reporte de
// ventas. Fuente de verdad única para barra (miniBar), fila de la tabla y
// leyenda de colores.

export type BranchRowState = "filtered" | "detail" | "default"

export interface BranchStateInput {
  branch: string
  /** Sucursal enfocada desde la tabla (null = sin foco) */
  focusedBranch: string | null
  /** Sucursal del filtro global del reporte (null = todas) */
  globalBranchName: string | null
  /** Sucursal de la venta abierta en el modal (null = sin modal) */
  detailSaleBranch: string | null
}

/** Estado de una sucursal: filtrada (tabla o filtro global), con la venta
 * abierta en el modal, o normal. */
export function getBranchState(input: BranchStateInput): BranchRowState {
  const { branch, focusedBranch, globalBranchName, detailSaleBranch } = input
  if (branch === focusedBranch || branch === globalBranchName) return "filtered"
  if (detailSaleBranch !== null && branch === detailSaleBranch) return "detail"
  return "default"
}

/**
 * Color de una barra del miniBar:
 * - filtered → verde oscuro (sucursal filtrada)
 * - detail → ámbar (sucursal de la venta abierta)
 * - default sin estado activo → verde
 * - default con filtro/modal activo → gris atenuado
 */
export function getBranchBarFill(
  input: BranchStateInput,
  hasActiveState: boolean,
): string {
  const state = getBranchState(input)
  if (state === "filtered") return "#059669"
  if (state === "detail") return "#d97706"
  if (hasActiveState) return "#d1d5db"
  return "#10b981"
}

/** Leyenda de colores del miniBar, con los mismos valores que getBranchBarFill. */
export const BRANCH_STATE_LEGEND: { state: string; label: string; color: string }[] = [
  { state: "default", label: "Sin filtro", color: "#10b981" },
  { state: "filtered", label: "Sucursal filtrada", color: "#059669" },
  { state: "detail", label: "Venta abierta", color: "#d97706" },
  { state: "dimmed", label: "Atenuado", color: "#d1d5db" },
]
