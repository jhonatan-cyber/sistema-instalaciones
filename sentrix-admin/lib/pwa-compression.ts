import { logger } from "@/lib/server/logger";
import { useMemo } from 'react'
import { compressImageLazy } from '@/lib/lazy-image-compression'const compressionLogPrefix = '🗜️ [COMPRESSION]'

interface CompressionConfig {
  enableTextCompression: boolean
  enableImageOptimization: boolean
  enableJsonMinification: boolean
  enableCssMinification: boolean
  enableJsMinification: boolean
  compressionLevel: 'low' | 'medium' | 'high'
  maxCacheSize: number
  compressionThreshold: number
}

const DEFAULT_CONFIG: CompressionConfig = {
  enableTextCompression: true,
  enableImageOptimization: true,
  enableJsonMinification: true,
  enableCssMinification: true,
  enableJsMinification: true,
  compressionLevel: 'medium',
  maxCacheSize: 50 * 1024 * 1024, // 50MB
  compressionThreshold: 1024, // 1KB
} as const

const IMAGE_COMPRESSION_OPTIONS = {
  maxSizeMB: 1,
  maxWidthOrHeight: 1920,
  useWebWorker: true,
  fileType: 'image/webp' as const,
} as const

const CACHE_CONTROL_HEADERS = {
  immutable: 'public, max-age=31536000, immutable',
  oneYear: 'public, max-age=31536000',
} as const

interface CompressionResult {
  originalSize: number
  compressedSize: number
  compressionRatio: number
  method: string
  success: boolean
  timestamp: number
}

interface CompressionStats {
  totalFiles: number
  totalOriginalSize: number
  totalCompressedSize: number
  averageCompressionRatio: number
  methodStats: Record<string, number>
}

class PWACompression {
  private config: CompressionConfig
  private compressionStats: Map<string, CompressionResult> = new Map()
  private isInitialized = false

  constructor(config: Partial<CompressionConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config }
    this.isInitialized = true
  
  }

  /**
   * Obtiene la configuración actual
   */
  getConfig(): CompressionConfig {
    return { ...this.config }
  }

  /**
   * Comprime una respuesta basada en su tipo de contenido
   */
  async compressResponse(response: Response, url: string): Promise<Response> {
    if (!response) return response

    const contentType = response.headers.get('content-type') || ''
    const contentLength = parseInt(response.headers.get('content-length') || '0')

    // Omitir compresión para archivos pequeños
    if (contentLength < this.config.compressionThreshold) {
      return response
    }

    try {
      const handlers: Record<string, () => Promise<Response>> = {
        'text/html': () => this.compressHTML(response, url),
        'application/json': () => this.compressJSON(response, url),
        'text/css': () => this.compressCSS(response, url),
        'application/javascript': () => this.compressJS(response, url),
        'text/javascript': () => this.compressJS(response, url),
        'image/': () => this.optimizeImage(response, url),
      }

      for (const [type, handler] of Object.entries(handlers)) {
        if (contentType.includes(type)) {
          return await handler()
        }
      }
    } catch (error) {
      logger.warn(`${compressionLogPrefix} Error comprimiendo ${url}:`, error)
    }

    return response
  }

  /**
   * Comprime HTML minificando comentarios y espacios
   */
  private async compressHTML(response: Response, url: string): Promise<Response> {
    if (!this.config.enableTextCompression) return response

    try {
      const html = await response.text()
      const originalSize = html.length

      const compressed = this.minifyHTML(html)

      const compressedSize = compressed.length
      const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: 'HTML',
        success: true,
      })

      return this.createCompressedResponse(compressed, response, compressionRatio)
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en HTML:`, error)
      return response
    }
  }

  /**
   * Minifica HTML
   */
  private minifyHTML(html: string): string {
    let compressed = html

    // Nivel básico
    if (this.config.compressionLevel !== 'low') {
      compressed = compressed
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/\s+/g, ' ')
        .replace(/>\s+</g, '><')
        .trim()
    }

    // Nivel alto
    if (this.config.compressionLevel === 'high') {
      compressed = compressed
        .replace(/\s(type="text\/(css|javascript)")(?=\s|>)/g, '')
        .replace(
          /\s(checked|selected|disabled|readonly|multiple|autofocus|autoplay|controls|defer|hidden|loop|muted|open|required|reversed)="[^"]*"/g,
          ' $1'
        )
    }

    return compressed
  }

  /**
   * Comprime JSON minificando espacios
   */
  private async compressJSON(response: Response, url: string): Promise<Response> {
    if (!this.config.enableJsonMinification) return response

    try {
      const text = await response.text()
      const originalSize = text.length

      // Parse y stringify para minificar
      const parsed = JSON.parse(text)
      const compressed = JSON.stringify(parsed)

      const compressedSize = compressed.length
      const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: 'JSON',
        success: true,
      })

      return this.createCompressedResponse(compressed, response, compressionRatio)
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en JSON:`, error)
      return response
    }
  }

  /**
   * Comprime CSS minificando comentarios y espacios
   */
  private async compressCSS(response: Response, url: string): Promise<Response> {
    if (!this.config.enableCssMinification) return response

    try {
      const css = await response.text()
      const originalSize = css.length

      const compressed = this.minifyCSS(css)

      const compressedSize = compressed.length
      const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: 'CSS',
        success: true,
      })

      return this.createCompressedResponse(compressed, response, compressionRatio)
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en CSS:`, error)
      return response
    }
  }

  /**
   * Minifica CSS
   */
  private minifyCSS(css: string): string {
    let compressed = css
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([{}:;,>+~])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim()

    if (this.config.compressionLevel === 'high') {
      compressed = compressed
        .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/gi, '#$1$2$3')
        .replace(/\b0(px|em|rem|%|vh|vw|pt|pc|in|cm|mm|ex|ch|vmin|vmax)\b/g, '0')
        .replace(/margin:0 0 0 0/g, 'margin:0')
        .replace(/padding:0 0 0 0/g, 'padding:0')
    }

    return compressed
  }

  /**
   * Comprime JavaScript minificando comentarios y espacios
   */
  private async compressJS(response: Response, url: string): Promise<Response> {
    if (!this.config.enableJsMinification) return response

    try {
      const js = await response.text()
      const originalSize = js.length

      const compressed = this.minifyJS(js)

      const compressedSize = compressed.length
      const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: 'JavaScript',
        success: true,
      })

      return this.createCompressedResponse(compressed, response, compressionRatio)
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en JavaScript:`, error)
      return response
    }
  }

  /**
   * Minifica JavaScript
   */
  private minifyJS(js: string): string {
    if (this.config.compressionLevel === 'low') return js

    return js
      .replace(/\/\/.*$/gm, '')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ')
      .replace(/\s*([=+\-*/%<>!&|^~?:;,(){}[\]])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim()
  }

  /**
   * Crea una respuesta comprimida
   */
  private createCompressedResponse(
    content: string,
    originalResponse: Response,
    compressionRatio: number
  ): Response {
    return new Response(content, {
      status: originalResponse.status,
      statusText: originalResponse.statusText,
      headers: new Headers({
        ...Object.fromEntries(originalResponse.headers.entries()),
        'content-length': content.length.toString(),
        'x-compression-ratio': compressionRatio.toFixed(2),
      }),
    })
  }

  /**
   * Comprime una imagen usando browser-image-compression
   */
  async compressImage(file: File): Promise<File> {
    if (!this.config.enableImageOptimization) return file
    if (!file) throw new Error(`${compressionLogPrefix} File es requerido`)

    try {
      const compressedFile = await compressImageLazy(file, IMAGE_COMPRESSION_OPTIONS)

      const originalSize = file.size
      const compressedSize = compressedFile.size
      const compressionRatio = ((originalSize - compressedSize) / originalSize) * 100

      this.recordCompressionStats(file.name, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: 'WebP',
        success: true,
      })

     

      return compressedFile
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error comprimiendo imagen:`, error)
      return file
    }
  }

  /**
   * Optimiza imágenes agregando headers de cache
   */
  private async optimizeImage(response: Response, url: string): Promise<Response> {
    if (!this.config.enableImageOptimization) return response

    try {
      const originalSize = parseInt(response.headers.get('content-length') || '0')

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize: originalSize,
        compressionRatio: 0,
        method: 'Image cache',
        success: true,
      })

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: new Headers({
          ...Object.fromEntries(response.headers.entries()),
          'cache-control': CACHE_CONTROL_HEADERS.immutable,
          'x-image-optimized': 'true',
        }),
      })
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error optimizando imagen:`, error)
      return response
    }
  }

  /**
   * Registra estadísticas de compresión
   */
  private recordCompressionStats(url: string, stats: Omit<CompressionResult, 'timestamp'>): void {
    const fullStats: CompressionResult = { ...stats, timestamp: Date.now() }
    this.compressionStats.set(url, fullStats)

    // Mantener solo las últimas 1000 entradas
    if (this.compressionStats.size > 1000) {
      const firstKey = this.compressionStats.keys().next().value
      if (firstKey !== undefined) {
        this.compressionStats.delete(firstKey)
      }
    }
  }

  /**
   * Obtiene estadísticas agregadas de compresión
   */
  getCompressionStats(): CompressionStats {
    const stats = Array.from(this.compressionStats.values())

    if (stats.length === 0) {
      return {
        totalFiles: 0,
        totalOriginalSize: 0,
        totalCompressedSize: 0,
        averageCompressionRatio: 0,
        methodStats: {},
      }
    }

    const totalFiles = stats.length
    const totalOriginalSize = stats.reduce((sum, stat) => sum + stat.originalSize, 0)
    const totalCompressedSize = stats.reduce((sum, stat) => sum + stat.compressedSize, 0)
    const averageCompressionRatio =
      stats.reduce((sum, stat) => sum + stat.compressionRatio, 0) / totalFiles

    const methodStats = stats.reduce(
      (acc, stat) => {
        acc[stat.method] = (acc[stat.method] || 0) + 1
        return acc
      },
      {} as Record<string, number>
    )

    return {
      totalFiles,
      totalOriginalSize,
      totalCompressedSize,
      averageCompressionRatio,
      methodStats,
    }
  }

  /**
   * Limpia todas las estadísticas registradas
   */
  clearStats(): void {
    this.compressionStats.clear()
   
  }

  /**
   * Actualiza la configuración de compresión
   */
  updateConfig(newConfig: Partial<CompressionConfig>): void {
    this.config = { ...this.config, ...newConfig }
  
  }
}

/**
 * Instancia singleton de compresión
 */
let compressionInstance: PWACompression | null = null

/**
 * Obtiene la instancia singleton de PWACompression
 */
export function getPWACompression(
  config?: Partial<CompressionConfig>
): PWACompression {
  if (!compressionInstance) {
    compressionInstance = new PWACompression(config)
  }
  return compressionInstance
}

/**
 * Hook de React para usar compresión en componentes
 */
export function usePWACompression() {
  const compression = getPWACompression()

  return useMemo(
    () => ({
      getStats: () => compression.getCompressionStats(),
      clearStats: () => compression.clearStats(),
      updateConfig: (config: Partial<CompressionConfig>) =>
        compression.updateConfig(config),
    }),
    []
  )
}

export default PWACompression
