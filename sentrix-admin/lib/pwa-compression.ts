import { logger } from "@/lib/server/logger";
import { useMemo } from "react";
import {
  minifyCSS,
  minifyHTML,
  minifyJavaScript,
  minifyJSON,
} from "./pwa-compression-format";
import { compressPWAImage } from "./pwa-image-compression";
const compressionLogPrefix = "🗜️ [COMPRESSION]";

interface CompressionConfig {
  enableTextCompression: boolean;
  enableImageOptimization: boolean;
  enableJsonMinification: boolean;
  enableCssMinification: boolean;
  enableJsMinification: boolean;
  compressionLevel: "low" | "medium" | "high";
  maxCacheSize: number;
  compressionThreshold: number;
}

const DEFAULT_CONFIG: CompressionConfig = {
  enableTextCompression: true,
  enableImageOptimization: true,
  enableJsonMinification: true,
  enableCssMinification: true,
  enableJsMinification: true,
  compressionLevel: "medium",
  maxCacheSize: 50 * 1024 * 1024,
  compressionThreshold: 1024,
} as const;


const CACHE_CONTROL_HEADERS = {
  immutable: "public, max-age=31536000, immutable",
  oneYear: "public, max-age=31536000",
} as const;

interface CompressionResult {
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  method: string;
  success: boolean;
  timestamp: number;
}

interface CompressionStats {
  totalFiles: number;
  totalOriginalSize: number;
  totalCompressedSize: number;
  averageCompressionRatio: number;
  methodStats: Record<string, number>;
}

class PWACompression {
  private config: CompressionConfig;
  private compressionStats: Map<string, CompressionResult> = new Map();
  private isInitialized = false;

  constructor(config: Partial<CompressionConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.isInitialized = true;
  }

  getConfig(): CompressionConfig {
    return { ...this.config };
  }

  async compressResponse(response: Response, url: string): Promise<Response> {
    if (!response) return response;

    const contentType = response.headers.get("content-type") || "";
    const contentLength = parseInt(
      response.headers.get("content-length") || "0",
    );

    if (contentLength < this.config.compressionThreshold) {
      return response;
    }

    try {
      const handlers: Record<string, () => Promise<Response>> = {
        "text/html": () => this.compressHTML(response, url),
        "application/json": () => this.compressJSON(response, url),
        "text/css": () => this.compressCSS(response, url),
        "application/javascript": () => this.compressJS(response, url),
        "text/javascript": () => this.compressJS(response, url),
        "image/": () => this.optimizeImage(response, url),
      };

      for (const [type, handler] of Object.entries(handlers)) {
        if (contentType.includes(type)) {
          return await handler();
        }
      }
    } catch (error) {
      logger.warn(`${compressionLogPrefix} Error comprimiendo ${url}:`, error);
    }

    return response;
  }

  private async compressHTML(
    response: Response,
    url: string,
  ): Promise<Response> {
    if (!this.config.enableTextCompression) return response;

    try {
      const html = await response.text();
      const originalSize = html.length;

      const compressed = minifyHTML(html, this.config.compressionLevel);

      const compressedSize = compressed.length;
      const compressionRatio =
        ((originalSize - compressedSize) / originalSize) * 100;

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: "HTML",
        success: true,
      });

      return this.createCompressedResponse(
        compressed,
        response,
        compressionRatio,
      );
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en HTML:`, error);
      return response;
    }
  }

  private async compressJSON(
    response: Response,
    url: string,
  ): Promise<Response> {
    if (!this.config.enableJsonMinification) return response;

    try {
      const text = await response.text();
      const originalSize = text.length;

      const compressed = minifyJSON(text);

      const compressedSize = compressed.length;
      const compressionRatio =
        ((originalSize - compressedSize) / originalSize) * 100;

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: "JSON",
        success: true,
      });

      return this.createCompressedResponse(
        compressed,
        response,
        compressionRatio,
      );
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en JSON:`, error);
      return response;
    }
  }

  private async compressCSS(
    response: Response,
    url: string,
  ): Promise<Response> {
    if (!this.config.enableCssMinification) return response;

    try {
      const css = await response.text();
      const originalSize = css.length;

      const compressed = minifyCSS(css, this.config.compressionLevel);

      const compressedSize = compressed.length;
      const compressionRatio =
        ((originalSize - compressedSize) / originalSize) * 100;

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: "CSS",
        success: true,
      });

      return this.createCompressedResponse(
        compressed,
        response,
        compressionRatio,
      );
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en CSS:`, error);
      return response;
    }
  }

  private async compressJS(response: Response, url: string): Promise<Response> {
    if (!this.config.enableJsMinification) return response;

    try {
      const js = await response.text();
      const originalSize = js.length;

      const compressed = minifyJavaScript(js, this.config.compressionLevel);

      const compressedSize = compressed.length;
      const compressionRatio =
        ((originalSize - compressedSize) / originalSize) * 100;

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize,
        compressionRatio,
        method: "JavaScript",
        success: true,
      });

      return this.createCompressedResponse(
        compressed,
        response,
        compressionRatio,
      );
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error en JavaScript:`, error);
      return response;
    }
  }

  private createCompressedResponse(
    content: string,
    originalResponse: Response,
    compressionRatio: number,
  ): Response {
    return new Response(content, {
      status: originalResponse.status,
      statusText: originalResponse.statusText,
      headers: new Headers({
        ...Object.fromEntries(originalResponse.headers.entries()),
        "content-length": content.length.toString(),
        "x-compression-ratio": compressionRatio.toFixed(2),
      }),
    });
  }

  async compressImage(file: File): Promise<File> {
    return compressPWAImage(
      file,
      this.config.enableImageOptimization,
      this.recordCompressionStats.bind(this),
    );
  }

  private async optimizeImage(
    response: Response,
    url: string,
  ): Promise<Response> {
    if (!this.config.enableImageOptimization) return response;

    try {
      const originalSize = parseInt(
        response.headers.get("content-length") || "0",
      );

      this.recordCompressionStats(url, {
        originalSize,
        compressedSize: originalSize,
        compressionRatio: 0,
        method: "Image cache",
        success: true,
      });

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: new Headers({
          ...Object.fromEntries(response.headers.entries()),
          "cache-control": CACHE_CONTROL_HEADERS.immutable,
          "x-image-optimized": "true",
        }),
      });
    } catch (error) {
      logger.error(`${compressionLogPrefix} Error optimizando imagen:`, error);
      return response;
    }
  }

  private recordCompressionStats(
    url: string,
    stats: Omit<CompressionResult, "timestamp">,
  ): void {
    const fullStats: CompressionResult = { ...stats, timestamp: Date.now() };
    this.compressionStats.set(url, fullStats);

    if (this.compressionStats.size > 1000) {
      const firstKey = this.compressionStats.keys().next().value;
      if (firstKey !== undefined) {
        this.compressionStats.delete(firstKey);
      }
    }
  }

  getCompressionStats(): CompressionStats {
    const stats = Array.from(this.compressionStats.values());

    if (stats.length === 0) {
      return {
        totalFiles: 0,
        totalOriginalSize: 0,
        totalCompressedSize: 0,
        averageCompressionRatio: 0,
        methodStats: {},
      };
    }

    const totalFiles = stats.length;
    const totalOriginalSize = stats.reduce(
      (sum, stat) => sum + stat.originalSize,
      0,
    );
    const totalCompressedSize = stats.reduce(
      (sum, stat) => sum + stat.compressedSize,
      0,
    );
    const averageCompressionRatio =
      stats.reduce((sum, stat) => sum + stat.compressionRatio, 0) / totalFiles;

    const methodStats = stats.reduce(
      (acc, stat) => {
        acc[stat.method] = (acc[stat.method] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    return {
      totalFiles,
      totalOriginalSize,
      totalCompressedSize,
      averageCompressionRatio,
      methodStats,
    };
  }

  clearStats(): void {
    this.compressionStats.clear();
  }

  updateConfig(newConfig: Partial<CompressionConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }
}

let compressionInstance: PWACompression | null = null;

export function getPWACompression(
  config?: Partial<CompressionConfig>,
): PWACompression {
  if (!compressionInstance) {
    compressionInstance = new PWACompression(config);
  }
  return compressionInstance;
}

export function usePWACompression() {
  const compression = getPWACompression();

  return useMemo(
    () => ({
      getStats: () => compression.getCompressionStats(),
      clearStats: () => compression.clearStats(),
      updateConfig: (config: Partial<CompressionConfig>) =>
        compression.updateConfig(config),
    }),
    [],
  );
}

export default PWACompression;
