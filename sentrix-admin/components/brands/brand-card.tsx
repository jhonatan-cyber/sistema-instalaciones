"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Pencil,
  Trash2
} from "lucide-react"
import Image from "next/image"
import type { Brand } from "@/lib/types"
import { toPublicUploadPath } from "@/lib/upload-paths"

interface BrandCardProps {
  brand: Brand
  onClick?: () => void
  onEdit?: (brand: Brand) => void
  onDelete?: (brand: Brand) => void
  onToggleActive?: (brand: Brand, active: boolean) => void
  showActions?: boolean
  className?: string
}

export function BrandCard({
  brand,
  onClick,
  onEdit,
  onDelete,
  
  showActions = false,
  className
}: BrandCardProps) {
  const [isHovered, setIsHovered] = useState(false)
  const logoPath = toPublicUploadPath(brand.logo) ?? brand.logo

  const handleImageClick = (e: React.MouseEvent) => {
    if (logoPath) {
      e.stopPropagation()
      window.open(logoPath, '_blank')
    }
  }

  return (
    <>
      <div
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className={`relative group w-[225px] h-[225px] flex-shrink-0 ${!brand.active ? "opacity-50" : ""} ${onClick ? "cursor-pointer" : ""} ${className || ""}`}
      >
        {/* Imagen o nombre de la marca */}
        <div 
          className={`w-full h-full flex items-center justify-center ${brand.logo ? "cursor-zoom-in" : ""}`}
          onClick={handleImageClick}
        >
          {logoPath ? (
            <Image
              src={logoPath}
              alt={brand.name}
              width={225}
              height={225}
              className="object-contain"
            />
          ) : (
            <div className="flex flex-col items-center text-center">
              <span className="text-xl font-semibold text-slate-700 dark:text-slate-200">
                {brand.name}
              </span>
            </div>
          )}
        </div>

        {/* Botones de acciones al hover */}
        {showActions && isHovered && (
          <div className="absolute top-2 right-2 flex gap-1 z-10">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Editar marca"
              className="h-9 w-9 bg-white/90 dark:bg-slate-800/90 hover:bg-blue-50 dark:hover:bg-blue-900/50 shadow-md"
              onClick={(e) => {
                e.stopPropagation()
                onEdit?.(brand)
              }}
            >
              <Pencil className="h-4 w-4 text-blue-600" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Eliminar marca"
              className="h-9 w-9 bg-white/90 dark:bg-slate-800/90 hover:bg-red-50 dark:hover:bg-red-900/50 shadow-md"
              onClick={(e) => {
                e.stopPropagation()
                onDelete?.(brand)
              }}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </div>
        )}

        {/* Indicador de estado activo/inactivo */}
        {!brand.active && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-slate-500/80 text-white text-[8px] px-2 py-0.5 rounded-full">
            Inactiva
          </div>
        )}
      </div>
    </>
  )
}
