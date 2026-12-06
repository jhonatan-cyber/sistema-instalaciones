/**
 * Lazy Image Compression Module
 * Only loaded when user uploads images or uses PWA compression features
 * Reduces bundle by ~40-50KB
 */

export async function loadImageCompression() {
  return import('browser-image-compression').then(m => m.default)
}

export async function compressImageLazy(
  file: File,
  options?: {
    maxSizeMB?: number
    maxWidthOrHeight?: number
    useWebWorker?: boolean
    fileType?: string
  }
) {
  const imageCompression = await loadImageCompression()
  
  const compressionOptions = {
    maxSizeMB: options?.maxSizeMB ?? 1,
    maxWidthOrHeight: options?.maxWidthOrHeight ?? 1920,
    useWebWorker: options?.useWebWorker ?? true,
    fileType: options?.fileType ?? 'image/webp',
  }

  return imageCompression(file, compressionOptions)
}

export async function getImageDimensionsLazy(file: File) {
  const imageCompression = (await import("browser-image-compression")).default as unknown as {
    getImageDimensions: (file: File) => Promise<{ width: number; height: number }>;
  }
  const dimensions = await imageCompression.getImageDimensions(file)
  return dimensions
}

export async function canvasToFileLazy(
  canvas: HTMLCanvasElement,
  options?: { type?: string; quality?: number; name?: string }
) {
  const imageCompression = await loadImageCompression()
  return imageCompression.canvasToFile(
    canvas,
    options?.type ?? 'image/webp',
    options?.name ?? `canvas-${Date.now()}`,
    options?.quality ?? 0.8
  )
}
