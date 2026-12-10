import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { technicalTerms, quickGuides } from "./learning-content.ts"
import {
  findQuickGuides,
  findTechnicalTerms,
  normalizeCompletedSteps,
  updateCompletedSteps,
} from "./learning-model.ts"

describe("technical learning library", () => {
  it("searches glossary definitions without accents and across examples", () => {
    assert.deepEqual(findTechnicalTerms(technicalTerms, "infrarrojos nocturna").map(({ id }) => id), ["ir"])
    assert.deepEqual(findTechnicalTerms(technicalTerms, "cable camara", "Red").map(({ id }) => id), ["poe", "utp"])
    assert.deepEqual(findTechnicalTerms(technicalTerms, "nvr desconocido"), [])
  })

  it("searches guide steps and summaries", () => {
    assert.deepEqual(findQuickGuides(quickGuides, "reproduccion grabacion").map(({ id }) => id), ["recording-check"])
    assert.deepEqual(findQuickGuides(quickGuides, "direccion IP").map(({ id }) => id), ["no-video"])
  })

  it("updates completed steps immutably without duplicates", () => {
    const current = ["power", "cable"]
    const next = updateCompletedSteps(current, "cable", true)

    assert.deepEqual(current, ["power", "cable"])
    assert.deepEqual(next, ["power", "cable"])
    assert.deepEqual(updateCompletedSteps(next, "cable", false), ["power"])
    assert.deepEqual(updateCompletedSteps(next, "mount", true), ["power", "cable", "mount"])
  })

  it("ignores malformed saved checklist data", () => {
    assert.deepEqual(normalizeCompletedSteps("not-json"), [])
    assert.deepEqual(normalizeCompletedSteps('{"not":"a list"}'), [])
    assert.deepEqual(normalizeCompletedSteps('["power", 4, "power", ""]'), ["power"])
  })
})