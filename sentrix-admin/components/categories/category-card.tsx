"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  MoreVertical,
  Power,
  PowerOff,
  Pencil,
  Trash2,
  Layers,
  Plus,
  ChevronDown,
  ChevronRight,
} from "lucide-react"
import type { Category } from "@/lib/types"
import { useState } from "react"

interface CategoryCardProps {
  category: Category
  onClick?: () => void
  onEdit?: (category: Category) => void
  onDelete?: (category: Category) => void
  onToggleActive?: (category: Category, active: boolean) => void
  onAddSubcategory?: (category: Category) => void
  onEditSubcategory?: (subcategory: Category) => void
  onDeleteSubcategory?: (subcategory: Category) => void
  showActions?: boolean
  className?: string
}

export function CategoryCard({
  category,
  onClick,
  onEdit,
  onDelete,
  onToggleActive,
  onAddSubcategory,
  showActions = false,
  className,
}: CategoryCardProps) {
const color = category.color || "#6b7280"
  const directProductCount = category._count?.products ?? 0
  const subcategories = category.children || []
  const hasSubcategories = subcategories.length > 0
  const subcategoryCount = hasSubcategories ? subcategories.length : 0
  const subcategoryProductCount = subcategories.reduce(
    (sum, subcategory) => sum + (subcategory._count?.products ?? 0),
    0,
  )
  const productCount = directProductCount + subcategoryProductCount
  const [showSubcategories, setShowSubcategories] = useState(false)

  const isSubcategory = Boolean(category.parentId && category.parent)

  return (
    <Card
      onClick={onClick}
      className={`group border transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${
        !category.active
          ? "opacity-75 bg-slate-50/80 dark:bg-black border-slate-300 dark:border-zinc-800"
          : isSubcategory
            ? "bg-linear-to-br from-amber-50 to-amber-100/60 dark:from-black dark:to-black border-amber-300/70 dark:border-amber-700/60"
            : "bg-linear-to-br from-white to-slate-50/80 dark:from-black dark:to-black border-slate-200 dark:border-zinc-800"
      } ${onClick ? "cursor-pointer" : ""} ${className || ""}`}
    >
      <CardContent className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div
              className={`shrink-0 h-12 w-12 rounded-xl shadow-sm flex items-center justify-center text-white font-bold text-lg group-hover:scale-105 group-hover:shadow-md transition-all relative ${isSubcategory ? "h-10 w-10 text-sm" : ""}`}
              style={{ backgroundColor: color }}
              aria-hidden
            >
              {category.name ? category.name.charAt(0).toUpperCase() : "C"}
              {hasSubcategories && (
                <div className="absolute -top-1 -right-1 h-4 w-4 bg-amber-500 rounded-full flex items-center justify-center">
                  <Layers className="h-2.5 w-2.5 text-white" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              {isSubcategory && category.parent && (
                <p className="text-xs text-amber-700 dark:text-amber-300 font-medium mb-1">
                  Subcategoria de: {category.parent.name}
                </p>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <h3 className="font-semibold text-sm truncate text-slate-800 dark:text-slate-100" title={category.name}>
                    {category.name}
                  </h3>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-72 break-words">
                  {category.name}
                </TooltipContent>
              </Tooltip>
              <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                {category.description || "Sin descripcion"}
              </p>
            </div>
          </div>

          {showActions && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Más acciones"
                  className="h-8 w-8 shrink-0 hover:bg-slate-100 dark:hover:bg-zinc-900"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {!isSubcategory && (
                  <DropdownMenuItem onClick={() => onAddSubcategory?.(category)} className="text-emerald-600">
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar subcategoria
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => onEdit?.(category)} className="text-blue-600">
                  <Pencil className="h-4 w-4 mr-2" />
                  Editar
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onToggleActive?.(category, !category.active)}
                  className={category.active ? "text-amber-600" : "text-emerald-600"}
                >
                  {category.active ? (
                    <>
                      <PowerOff className="h-4 w-4 mr-2" />
                      Desactivar
                    </>
                  ) : (
                    <>
                      <Power className="h-4 w-4 mr-2" />
                      Activar
                    </>
                  )}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete?.(category)} className="text-red-600">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={category.active ? "default" : "secondary"}
            className={
              category.active
                ? "bg-emerald-500 hover:bg-emerald-600 text-xs"
                : "bg-slate-400 dark:bg-slate-600 text-xs text-white"
            }
          >
            {category.active ? <Power className="h-3 w-3 mr-1" /> : <PowerOff className="h-3 w-3 mr-1" />}
            {category.active ? "Activa" : "Inactiva"}
          </Badge>

          {hasSubcategories && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-7 px-2.5 border-amber-500/70 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20"
              onClick={(e) => {
                e.stopPropagation()
                setShowSubcategories(!showSubcategories)
              }}
            >
              {showSubcategories ? <ChevronDown className="h-3 w-3 mr-1" /> : <ChevronRight className="h-3 w-3 mr-1" />}
              <Layers className="h-3 w-3 mr-1" />
              {subcategoryCount} subcategoria{subcategoryCount !== 1 ? "s" : ""}
            </Button>
          )}
        </div>

        {hasSubcategories && showSubcategories && (
          <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-700">
            {subcategories.map((sub) => (
              <div
                key={sub.id}
                className="flex items-center gap-2 bg-white/70 dark:bg-zinc-950 rounded-lg p-2 text-sm border border-slate-200/70 dark:border-zinc-800"
              >
                <div
                  className="h-6 w-6 rounded flex items-center justify-center text-white text-xs font-bold shrink-0"
                  style={{ backgroundColor: color }}
                >
                  {sub.name.charAt(0).toUpperCase()}
                </div>
                <span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-200" title={sub.name}>
                  {sub.name}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700">
          <div className="rounded-lg border border-slate-200/70 dark:border-zinc-800 bg-white/70 dark:bg-black p-2">
            <p className="text-[11px] text-muted-foreground">Productos</p>
            <p className="text-lg font-bold text-primary">{productCount}</p>
          </div>
          <div className="rounded-lg border border-slate-200/70 dark:border-zinc-800 bg-white/70 dark:bg-black p-2">
            <p className="text-[11px] text-muted-foreground">Subcategorias</p>
            <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{subcategoryCount}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
