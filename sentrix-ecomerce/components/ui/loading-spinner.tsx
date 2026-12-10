import { Camera } from "lucide-react"
import { cn } from "@/lib/utils"

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg" | "xl"
  className?: string
  label?: string
  decorative?: boolean
}

export function LoadingSpinner({
  size = "md",
  className,
  label = "Cargando contenido",
  decorative = false,
}: LoadingSpinnerProps) {
  const windowSize = {
    sm: "h-8 w-10",
    md: "h-12 w-14",
    lg: "h-16 w-20",
    xl: "h-24 w-32",
  }

  return (
    <div
      className={cn("flex items-center justify-center", className)}
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : "status"}
      aria-label={decorative ? undefined : label}
    >
      <div
        aria-hidden="true"
        className={cn(
          "relative overflow-hidden rounded-md border-2 border-primary/60 bg-primary/[0.03]",
          windowSize[size],
        )}
      >
        <div className="flex h-[20%] items-center gap-1 border-b border-primary/20 bg-primary/[0.08] px-1">
          <span className="size-1 rounded-full bg-primary/50" />
          <span className="size-1 rounded-full bg-primary/30" />
          <span className="size-1 rounded-full bg-primary/20" />
        </div>
        <div className="absolute inset-x-1 bottom-1 top-1/4">
          <div className="absolute inset-0 grid grid-cols-2 gap-0.5">
            <div className="rounded-sm bg-primary/[0.06]" />
            <div className="rounded-sm bg-primary/[0.06]" />
          </div>
          <Camera
            className="absolute left-1/2 top-1/2 size-[36%] -translate-x-1/2 -translate-y-1/2 text-primary/70"
            strokeWidth={1.7}
          />
          <div className="window-loader__panel window-loader__panel--left absolute inset-y-0 left-0 w-1/2 rounded-sm border border-primary/25 bg-primary/20" />
          <div className="window-loader__panel window-loader__panel--right absolute inset-y-0 right-0 w-1/2 rounded-sm border border-primary/25 bg-primary/20" />
        </div>
      </div>
    </div>
  )
}

export function LoadingScreen({ message }: { message: string }) {
  return (
    <main
      aria-busy="true"
      className="fixed inset-0 z-[100] grid min-h-[100svh] place-items-center bg-background px-6 py-10 text-foreground"
    >
      <div className="flex w-full max-w-xs flex-col items-center text-center">
        <span className="mb-8 text-sm font-semibold tracking-[0.12em]">SENTRIX</span>
        <LoadingSpinner size="xl" decorative />
        <p role="status" aria-live="polite" className="mt-8 text-base font-medium">
          {message}
        </p>
      </div>
    </main>
  )
}

export function LoadingSpinnerCentered({ 
  size = "lg", 
  className 
}: { size?: "sm" | "md" | "lg"; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center py-8", className)}>
      <LoadingSpinner size={size} />
    </div>
  )
}

export function PageLoadingSpinner() {
  return (
    <div className="flex min-h-[200px] items-center justify-center">
      <div className="text-center">
        <LoadingSpinner size="lg" />
        <p className="mt-4 text-sm text-muted-foreground">Cargando contenido...</p>
      </div>
    </div>
  )
}
