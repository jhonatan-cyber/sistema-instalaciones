import { Skeleton } from "@/components/ui/skeleton"

function CategoryCardSkeleton() {
  return (
    <div className="rounded-xl border-2 bg-white p-4 space-y-4 dark:bg-slate-900 dark:border-slate-700">
      <div className="flex items-start gap-3">
        <Skeleton className="h-12 w-12 rounded-lg shrink-0" />
        <div className="flex-1 space-y-2 pt-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>

      <div className="flex items-center justify-between pt-2 border-t dark:border-slate-700">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-6 w-10 rounded-full" />
      </div>
    </div>
  )
}

export function InventoryPageSkeleton() {
  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2 w-full sm:w-auto">
          <Skeleton className="h-8 w-36" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <Skeleton className="h-10 w-full sm:w-40 rounded-full" />
          <Skeleton className="h-10 w-full sm:w-36 rounded-full" />
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <Skeleton className="h-10 flex-1 rounded-full" />
          <Skeleton className="h-10 w-full lg:w-40 rounded-full" />
          <Skeleton className="h-10 w-full lg:w-40 rounded-full" />
        </div>

        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-32 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 12 }).map((_, index) => (
          <CategoryCardSkeleton key={index} />
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 pt-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-9 rounded-full" />
        <Skeleton className="h-9 w-9 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
    </div>
  )
}
