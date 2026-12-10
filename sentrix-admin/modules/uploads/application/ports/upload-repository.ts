import type {
  PublicAsset,
  ResolvedUpload,
  UploadBucket,
  UploadResult,
} from "../../domain/upload"

export interface UploadRepository {
  saveBrandLogo(file: File): Promise<UploadResult>
  saveInstallationWarranty(input: {
    file: File
    type?: string | null
    clientName?: string | null
    installationId?: string | null
  }): Promise<UploadResult>
  saveProductPhoto(file: File): Promise<UploadResult>
  listPublicAssets(bucket: UploadBucket): Promise<PublicAsset[]>
  resolveStoredFile(path: string[]): Promise<ResolvedUpload | null>
}
