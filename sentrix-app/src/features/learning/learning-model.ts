import type { QuickGuide, TechnicalTerm } from "./learning-content"

export function normalizeLearningText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}

function matchesSearch(values: string[], query: string): boolean {
  const searchTerms = normalizeLearningText(query).split(" ").filter(Boolean)
  if (searchTerms.length === 0) return true

  const searchableWords = normalizeLearningText(values.join(" ")).split(" ")
  const searchableText = searchableWords.join(" ")
  return searchTerms.every((term) => term.length <= 2
    ? searchableWords.includes(term)
    : searchableText.includes(term))
}

export function findTechnicalTerms(
  terms: TechnicalTerm[],
  query: string,
  category = "Todas",
): TechnicalTerm[] {
  return terms.filter((term) => {
    if (category !== "Todas" && term.category !== category) return false
    return matchesSearch(
      [term.acronym, term.name, term.category, term.definition, term.example, term.tip, ...term.diagram],
      query,
    )
  })
}

export function findQuickGuides(guides: QuickGuide[], query: string): QuickGuide[] {
  return guides.filter((guide) => matchesSearch([
    guide.title,
    guide.category,
    guide.duration,
    guide.summary,
    ...guide.materials,
    ...guide.steps.flatMap((step) => [step.title, step.detail]),
    guide.safetyNote ?? "",
  ], query))
}

export function normalizeCompletedSteps(value: unknown): string[] {
  let parsed = value
  if (typeof value === "string") {
    try {
      parsed = JSON.parse(value) as unknown
    } catch {
      return []
    }
  }

  if (!Array.isArray(parsed)) return []
  return [...new Set(parsed.filter((step): step is string => typeof step === "string" && step.length > 0))]
}

export function updateCompletedSteps(completedSteps: string[], stepId: string, isCompleted: boolean): string[] {
  const updatedSteps = completedSteps.filter((completedStep) => completedStep !== stepId)
  return isCompleted ? [...updatedSteps, stepId] : updatedSteps
}