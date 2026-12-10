import {
  ImportProductImagesUseCase,
  SuggestProductImagesUseCase,
  SuggestProductFeaturesUseCase,
} from "../../application/use-cases/ai-use-cases"
import { InfrastructureAiRepository } from "../../infrastructure/ai/ai-repository"
import {
  importProductImagesRequestSchema,
  suggestProductImagesRequestSchema,
  suggestProductFeaturesRequestSchema,
} from "../../domain/ai"

const repository = new InfrastructureAiRepository()

export async function importProductImagesWithAi(input: unknown) {
  const parsed = importProductImagesRequestSchema.parse(input)
  return new ImportProductImagesUseCase(repository).execute(parsed)
}

export async function suggestProductImagesWithAi(input: unknown) {
  const parsed = suggestProductImagesRequestSchema.parse(input)
  return new SuggestProductImagesUseCase(repository).execute(parsed)
}

export async function suggestProductFeaturesWithAi(input: unknown): Promise<{ features: string[] }> {
  const parsed = suggestProductFeaturesRequestSchema.parse(input)
  return new SuggestProductFeaturesUseCase(repository).execute(parsed)
}
