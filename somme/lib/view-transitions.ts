/**
 * View Transitions Manager
 * Usa View Transition API con fallback elegante
 */

export interface ViewTransitionOptions {
  name?: string
}

export interface ViewTransitionState {
  isSupported: boolean
}

export interface ViewTransitionResult {
  finished?: Promise<void>
  ready?: Promise<void>
  updateCallbackDone?: Promise<void>
}

type UpdateCallback = () => void | Promise<void>

class ViewTransitionsManager {
  private static instance: ViewTransitionsManager
  private isSupported = false

  private constructor() {
    this.initialize()
  }

  static getInstance(): ViewTransitionsManager {
    if (!ViewTransitionsManager.instance) {
      ViewTransitionsManager.instance = new ViewTransitionsManager()
    }
    return ViewTransitionsManager.instance
  }

  private initialize(): void {
    if (typeof document === 'undefined') return
    this.isSupported = typeof document.startViewTransition === 'function'
  }

  getState(): ViewTransitionState {
    return {
      isSupported: this.isSupported,
    }
  }

  async start(update: UpdateCallback, options: ViewTransitionOptions = {}): Promise<ViewTransitionResult | null> {
    if (typeof document === 'undefined') return null

    if (!this.isSupported) {
      await update()
      return null
    }

    const transition = document.startViewTransition(async () => {
      await update()
    })

    if (options.name) {
      // Informa el nombre de transición para CSS
      document.documentElement.setAttribute('data-view-transition', options.name)
    }

    return transition as ViewTransitionResult
  }

  clearName(): void {
    if (typeof document === 'undefined') return
    document.documentElement.removeAttribute('data-view-transition')
  }
}

export const viewTransitionsManager = ViewTransitionsManager.getInstance()
