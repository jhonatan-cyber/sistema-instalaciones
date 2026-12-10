



export type BranchRowState = "filtered" | "detail" | "default"

export interface BranchStateInput {
  branch: string

  focusedBranch: string | null

  globalBranchName: string | null

  detailSaleBranch: string | null
}



export function getBranchState(input: BranchStateInput): BranchRowState {
  const { branch, focusedBranch, globalBranchName, detailSaleBranch } = input
  if (branch === focusedBranch || branch === globalBranchName) return "filtered"
  if (detailSaleBranch !== null && branch === detailSaleBranch) return "detail"
  return "default"
}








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


export const BRANCH_STATE_LEGEND: { state: string; label: string; color: string }[] = [
  { state: "default", label: "Sin filtro", color: "#10b981" },
  { state: "filtered", label: "Sucursal filtrada", color: "#059669" },
  { state: "detail", label: "Venta abierta", color: "#d97706" },
  { state: "dimmed", label: "Atenuado", color: "#d1d5db" },
]
