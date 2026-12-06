/**
 * File System Access Manager
 * Guarda/lee archivos con File System Access API y fallback web
 */

export interface FileSaveOptions {
  suggestedName?: string
  mimeType?: string
  extension?: string
  description?: string
}

export interface FilePickOptions {
  multiple?: boolean
  accept?: string
}

export interface FileSystemState {
  isSupported: boolean
  canPickDirectory: boolean
}

// ponytail: tipos mínimos de File System Access API (no está en lib.dom)
interface FileSystemFileHandle {
  getFile(): Promise<File>
  createWritable(): Promise<{
    write(data: Blob): Promise<void>
    close(): Promise<void>
  }>
}

interface FileSystemWindow extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string
    types?: unknown[]
  }) => Promise<FileSystemFileHandle>
  showOpenFilePicker?: (options?: { multiple?: boolean }) => Promise<FileSystemFileHandle[]>
  showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>
}

class FileSystemManager {
  private static instance: FileSystemManager
  private isSupported = false
  private canPickDirectory = false

  private constructor() {
    this.initialize()
  }

  static getInstance(): FileSystemManager {
    if (!FileSystemManager.instance) {
      FileSystemManager.instance = new FileSystemManager()
    }
    return FileSystemManager.instance
  }

  private initialize(): void {
    if (typeof window === 'undefined') return

    this.isSupported = typeof (window as FileSystemWindow).showSaveFilePicker === 'function'
    this.canPickDirectory = typeof (window as FileSystemWindow).showDirectoryPicker === 'function'
  }

  getState(): FileSystemState {
    return {
      isSupported: this.isSupported,
      canPickDirectory: this.canPickDirectory,
    }
  }

  private buildTypes(options?: FileSaveOptions) {
    if (!options?.mimeType) return undefined

    const extension = options.extension ? `.${options.extension.replace('.', '')}` : undefined

    return [
      {
        description: options.description || 'Archivo',
        accept: {
          [options.mimeType]: extension ? [extension] : [],
        },
      },
    ]
  }

  private async fallbackDownload(content: Blob | string, fileName: string): Promise<void> {
    const blob = typeof content === 'string' ? new Blob([content], { type: 'text/plain' }) : content
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  async saveFile(content: Blob | string, options: FileSaveOptions = {}): Promise<void> {
    if (typeof window === 'undefined') return

    const suggestedName = options.suggestedName || 'archivo.txt'

    if (this.isSupported) {
      const handle = await (window as FileSystemWindow).showSaveFilePicker?.({
        suggestedName,
        types: this.buildTypes(options),
      })
      if (!handle) return
      const writable = await handle.createWritable()
      if (typeof content === 'string') {
        await writable.write(new Blob([content], { type: options.mimeType || 'text/plain' }))
      } else {
        await writable.write(content)
      }
      await writable.close()
      return
    }

    await this.fallbackDownload(content, suggestedName)
  }

  async saveText(text: string, options: FileSaveOptions = {}): Promise<void> {
    await this.saveFile(text, { ...options, mimeType: options.mimeType || 'text/plain' })
  }

  private async fallbackPickFile(options?: FilePickOptions): Promise<File | null> {
    return new Promise((resolve) => {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = options?.accept || '*/*'
      if (options?.multiple) {
        input.multiple = true
      }
      input.onchange = () => {
        const file = input.files?.[0] || null
        resolve(file)
      }
      input.click()
    })
  }

  async pickFile(options: FilePickOptions = {}): Promise<File | null> {
    if (typeof window === 'undefined') return null

    const showOpenFilePicker = (window as FileSystemWindow).showOpenFilePicker
    if (typeof showOpenFilePicker === 'function') {
      const [handle] = await showOpenFilePicker({
        multiple: false,
      })
      const file = await handle.getFile()
      return file
    }

    return await this.fallbackPickFile(options)
  }

  async pickFiles(options: FilePickOptions = {}): Promise<File[]> {
    if (typeof window === 'undefined') return []

    const showOpenFilePicker = (window as FileSystemWindow).showOpenFilePicker
    if (typeof showOpenFilePicker === 'function') {
      const handles = await showOpenFilePicker({
        multiple: true,
      })
      const files = await Promise.all(handles.map((h) => h.getFile()))
      return files
    }

    const file = await this.fallbackPickFile({ ...options, multiple: true })
    return file ? [file] : []
  }

  async pickDirectory(): Promise<FileSystemDirectoryHandle | null> {
    if (!this.canPickDirectory) return null
    return (await (window as FileSystemWindow).showDirectoryPicker?.()) ?? null
  }

  async readFileAsText(file: File): Promise<string> {
    return await file.text()
  }
}

export const fileSystemManager = FileSystemManager.getInstance()
