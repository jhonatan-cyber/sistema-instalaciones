export type UploadBucket = "products" | "warranties" | "brands" | "slides" | "ads"

export type UploadResult = {
  filename: string
  publicPath: string
}

export type PublicAsset = {
  name: string
  path: string
}

export type ResolvedUpload = {
  filePath: string
  contentType: string
}

export class UploadError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message)
    this.name = "UploadError"
  }
}
