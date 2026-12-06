import { UploadError } from "../../domain/upload"
import type { UploadRepository } from "../ports/upload-repository"

export class SaveBrandLogoUseCase {
  constructor(private readonly repository: UploadRepository) {}
  async execute(file: File) {
    if (!file || typeof file.arrayBuffer !== "function") {
      throw new UploadError("INVALID_FILE", "No file provided")
    }
    return this.repository.saveBrandLogo(file)
  }
}

export class SaveInstallationWarrantyUseCase {
  constructor(private readonly repository: UploadRepository) {}
  async execute(input: {
    file: File
    type?: string | null
    clientName?: string | null
    installationId?: string | null
  }) {
    if (!input.file || typeof input.file.arrayBuffer !== "function") {
      throw new UploadError("INVALID_FILE", "No file provided")
    }
    return this.repository.saveInstallationWarranty(input)
  }
}

export class SaveProductPhotoUseCase {
  constructor(private readonly repository: UploadRepository) {}
  async execute(file: File) {
    if (!file || typeof file.arrayBuffer !== "function") {
      throw new UploadError("INVALID_FILE", "No file provided")
    }
    return this.repository.saveProductPhoto(file)
  }
}

export class ListPublicAssetsUseCase {
  constructor(private readonly repository: UploadRepository) {}
  async execute(bucket: "products" | "brands" | "slides" | "ads") {
    return this.repository.listPublicAssets(bucket)
  }
}

export class ResolveStoredFileUseCase {
  constructor(private readonly repository: UploadRepository) {}
  async execute(path: string[]) {
    return this.repository.resolveStoredFile(path)
  }
}
