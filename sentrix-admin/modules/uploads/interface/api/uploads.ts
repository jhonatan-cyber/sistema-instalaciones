import {
  ListPublicAssetsUseCase,
  ResolveStoredFileUseCase,
  SaveBrandLogoUseCase,
  SaveInstallationWarrantyUseCase,
  SaveProductPhotoUseCase,
} from "../../application/use-cases/upload-use-cases"
import { StorageUploadRepository } from "../../infrastructure/storage/storage-upload-repository"

const repository = new StorageUploadRepository()

export async function saveBrandLogoWithStorage(file: File) {
  return new SaveBrandLogoUseCase(repository).execute(file)
}

export async function saveInstallationWarrantyWithStorage(input: {
  file: File
  type?: string | null
  clientName?: string | null
  installationId?: string | null
}) {
  return new SaveInstallationWarrantyUseCase(repository).execute(input)
}

export async function saveProductPhotoWithStorage(file: File) {
  return new SaveProductPhotoUseCase(repository).execute(file)
}

export async function listPublicAssetsWithStorage(bucket: "products" | "brands" | "slides" | "ads") {
  return new ListPublicAssetsUseCase(repository).execute(bucket)
}

export async function resolveStoredUploadWithStorage(path: string[]) {
  return new ResolveStoredFileUseCase(repository).execute(path)
}
