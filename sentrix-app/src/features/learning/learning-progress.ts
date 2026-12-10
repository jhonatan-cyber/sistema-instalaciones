import { getMobileDatabase } from "../../lib/offline/database"
import { normalizeCompletedSteps, updateCompletedSteps } from "./learning-model"

export type LearningProgress = Record<string, string[]>

export async function getLearningProgress(ownerId: string): Promise<LearningProgress> {
  if (!ownerId) return {}

  const database = await getMobileDatabase()
  const rows = await database.getAllAsync<{ guide_id: string; completed_steps_json: string }>(
    "SELECT guide_id, completed_steps_json FROM mobile_learning_progress WHERE owner_id = ?",
    ownerId,
  )

  return Object.fromEntries(rows.map(({ guide_id, completed_steps_json }) => [
    guide_id,
    normalizeCompletedSteps(completed_steps_json),
  ]))
}

export async function setLearningChecklistItem(
  ownerId: string,
  guideId: string,
  stepId: string,
  isCompleted: boolean,
): Promise<void> {
  if (!ownerId || !guideId || !stepId) {
    throw new Error("Falta la cuenta o el paso de la guía.")
  }

  const database = await getMobileDatabase()
  await database.withExclusiveTransactionAsync(async (transaction) => {
    const savedProgress = await transaction.getFirstAsync<{ completed_steps_json: string }>(
      "SELECT completed_steps_json FROM mobile_learning_progress WHERE owner_id = ? AND guide_id = ?",
      ownerId,
      guideId,
    )
    const completedSteps = updateCompletedSteps(
      normalizeCompletedSteps(savedProgress?.completed_steps_json),
      stepId,
      isCompleted,
    )

    await transaction.runAsync(
      `INSERT INTO mobile_learning_progress (owner_id, guide_id, completed_steps_json, updated_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(owner_id, guide_id) DO UPDATE SET
        completed_steps_json = excluded.completed_steps_json,
        updated_at = excluded.updated_at`,
      ownerId,
      guideId,
      JSON.stringify(completedSteps),
      new Date().toISOString(),
    )
  })
}