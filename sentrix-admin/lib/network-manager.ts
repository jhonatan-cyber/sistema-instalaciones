import { logger } from "@/lib/server/logger";











export type ConnectionType = 'wifi' | '4g' | '3g' | 'slow-2g' | '2g' | 'ethernet' | 'unknown'

export interface NetworkStatus {
  isOnline: boolean
  connectionType: ConnectionType
  downlink?: number
  effectiveType?: '4g' | '3g' | '2g' | 'slow-2g'
  rtt?: number
  saveData?: boolean
  timestamp: number
}

type NetworkConnectionInfo = {
  effectiveType?: '4g' | '3g' | '2g' | 'slow-2g'
  downlink?: number
  rtt?: number
  saveData?: boolean
  addEventListener?: (type: string, listener: () => void) => void
}

export interface QueuedAction {
  id: string
  name: string
  execute: () => Promise<unknown>
  retry?: number
  maxRetries?: number
  createdAt: number
  priority?: 'high' | 'normal' | 'low'
}

export interface QueueExecutionResult {
  id: string
  name: string
  success: boolean
  error?: Error
  executedAt: number
}

type StatusListener = (status: NetworkStatus) => void
type QueueListener = (action: QueuedAction) => void




class NetworkManager {
  private statusListeners: Set<StatusListener> = new Set()
  private queueListeners: Set<QueueListener> = new Set()
  private currentStatus: NetworkStatus = {
    isOnline: true,
    connectionType: 'unknown',
    timestamp: Date.now(),
  }
  private actionQueue: Map<string, QueuedAction> = new Map()
  private isProcessing = false
  private offline = false

  constructor() {
    this.initializeNetworkListeners()
    this.updateStatus()
  }




  private initializeNetworkListeners(): void {
    if (typeof window === 'undefined') return

    window.addEventListener('online', () => {

      this.updateStatus()
      this.executeQueue()
    })

    window.addEventListener('offline', () => {

      this.offline = true
      this.updateStatus()
    })


    if ('connection' in navigator) {
      (navigator.connection as unknown as NetworkConnectionInfo).addEventListener?.('change', () => {
        this.updateStatus()
      })
    }
  }




  private updateStatus(): void {
    if (typeof window === 'undefined') return

    const isOnline = navigator.onLine ?? true
    this.offline = !isOnline

    let connectionType: ConnectionType = 'unknown'
    let effectiveType: '4g' | '3g' | '2g' | 'slow-2g' | undefined
    let downlink: number | undefined
    let rtt: number | undefined
    let saveData: boolean | undefined

    if ('connection' in navigator) {
      const conn = (navigator.connection as unknown as NetworkConnectionInfo)
      effectiveType = conn.effectiveType
      downlink = conn.downlink
      rtt = conn.rtt
      saveData = conn.saveData


      switch (effectiveType) {
        case '4g':
          connectionType = '4g'
          break
        case '3g':
          connectionType = '3g'
          break
        case '2g':
          connectionType = '2g'
          break
        case 'slow-2g':
          connectionType = 'slow-2g'
          break
      }
    }


    if (connectionType === 'unknown') {
      if (isOnline) {
        connectionType = 'ethernet'
      }
    }

    this.currentStatus = {
      isOnline,
      connectionType,
      downlink,
      effectiveType,
      rtt,
      saveData,
      timestamp: Date.now(),
    }

    this.notifyStatusListeners(this.currentStatus)
  }




  getStatus(): NetworkStatus {
    if (typeof window !== 'undefined' && !this.currentStatus) {
      this.updateStatus()
    }
    return this.currentStatus
  }




  isSlowConnection(): boolean {
    const status = this.getStatus()
    return (
      status.connectionType === 'slow-2g' ||
      status.connectionType === '2g' ||
      status.connectionType === '3g' ||
      (status.rtt ?? 0) > 100 ||
      (status.downlink ?? 10) < 1
    )
  }




  shouldSaveData(): boolean {
    const status = this.getStatus()
    return status.saveData === true || this.isSlowConnection()
  }




  queueAction(
    name: string,
    execute: () => Promise<unknown>,
    options?: {
      id?: string
      maxRetries?: number
      priority?: 'high' | 'normal' | 'low'
    }
  ): string {
    const id = options?.id || `${name}-${Date.now()}-${Math.random()}`

    const action: QueuedAction = {
      id,
      name,
      execute,
      retry: 0,
      maxRetries: options?.maxRetries ?? 3,
      createdAt: Date.now(),
      priority: options?.priority ?? 'normal',
    }

    this.actionQueue.set(id, action)
    this.notifyQueueListeners(action)




    if (this.getStatus().isOnline && !this.isProcessing) {
      this.executeQueue()
    }

    return id
  }




  async executeQueue(maxActions?: number): Promise<QueueExecutionResult[]> {
    if (this.isProcessing) {

      return []
    }

    const results: QueueExecutionResult[] = []


    if (this.offline) {

      return results
    }

    this.isProcessing = true

    try {

      const actions = Array.from(this.actionQueue.values()).sort((a, b) => {
        const priorityMap = { high: 0, normal: 1, low: 2 }
        return (priorityMap[a.priority ?? 'normal'] - priorityMap[b.priority ?? 'normal'])
      })

      const toProcess = maxActions ? actions.slice(0, maxActions) : actions

      for (const action of toProcess) {
        try {

          await action.execute()

          results.push({
            id: action.id,
            name: action.name,
            success: true,
            executedAt: Date.now(),
          })

          this.actionQueue.delete(action.id)

        } catch (error) {
          action.retry = (action.retry ?? 0) + 1

          if (action.retry < (action.maxRetries ?? 3)) {


            setTimeout(() => {
              this.executeQueue(1)
            }, 1000 * action.retry)
          } else {
            logger.error(`[Network] ✗ Falló después de ${action.retry} intentos: ${action.name}`)
            results.push({
              id: action.id,
              name: action.name,
              success: false,
              error: error instanceof Error ? error : new Error(String(error)),
              executedAt: Date.now(),
            })
            this.actionQueue.delete(action.id)
          }
        }
      }
    } finally {
      this.isProcessing = false
    }

    return results
  }




  getQueuedActions(): QueuedAction[] {
    return Array.from(this.actionQueue.values())
  }




  getQueueSize(): number {
    return this.actionQueue.size
  }




  clearQueue(): void {
    this.actionQueue.clear()
  }




  removeAction(id: string): boolean {
    const removed = this.actionQueue.delete(id)
    return removed
  }




  onChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener)
    return () => this.statusListeners.delete(listener)
  }




  onQueueChange(listener: QueueListener): () => void {
    this.queueListeners.add(listener)
    return () => this.queueListeners.delete(listener)
  }




  private notifyStatusListeners(status: NetworkStatus): void {
    this.statusListeners.forEach((listener) => {
      try {
        listener(status)
      } catch (error) {
        logger.error('[Network] Error en listener:', error)
      }
    })
  }




  private notifyQueueListeners(action: QueuedAction): void {
    this.queueListeners.forEach((listener) => {
      try {
        listener(action)
      } catch (error) {
        logger.error('[Network] Error en queue listener:', error)
      }
    })
  }




  simulateOffline(duration?: number): void {
    this.offline = true
    this.updateStatus()

    if (duration) {
      setTimeout(() => {
        this.offline = false
        this.updateStatus()
      }, duration)
    }
  }




  destroy(): void {
    this.statusListeners.clear()
    this.queueListeners.clear()
    this.actionQueue.clear()
  }
}



let instance: NetworkManager | undefined

export function getNetworkManager(): NetworkManager {
  if (!instance) {
    instance = new NetworkManager()
  }
  return instance
}
