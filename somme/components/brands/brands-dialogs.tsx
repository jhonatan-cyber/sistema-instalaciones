"use client";

import { BrandFormDialog } from "@/components/brands/brand-form-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2 } from "lucide-react";
import type { Brand } from "@/lib/types";

interface BrandsDialogsProps {
  formOpen: boolean;
  onFormOpenChange: (open: boolean) => void;
  selectedBrand: Brand | null;
  onFormSuccess: () => void;
  deleteDialogOpen: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleteConfirm: () => void;
  brandToDelete: Brand | null;
  toggleDialogOpen: boolean;
  onToggleDialogOpenChange: (open: boolean) => void;
  onToggleConfirm: () => void;
  isToggling: boolean;
  nextActive: boolean;
  brandToToggle: Brand | null;
}

export function BrandsDialogs({
  formOpen,
  onFormOpenChange,
  selectedBrand,
  onFormSuccess,
  deleteDialogOpen,
  onDeleteDialogOpenChange,
  onDeleteConfirm,
  brandToDelete,
  toggleDialogOpen,
  onToggleDialogOpenChange,
  onToggleConfirm,
  isToggling,
  nextActive,
  brandToToggle,
}: BrandsDialogsProps) {
  return (
    <>
      {/* Form Dialog */}
      <BrandFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        brand={selectedBrand}
        onSuccess={onFormSuccess}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={onDeleteDialogOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar marca?</AlertDialogTitle>
            <AlertDialogDescription>
              {brandToDelete
                ? `Estás a punto de eliminar "${brandToDelete.name}". Si tiene productos asociados, se desactivarán junto con la marca.`
                : "¿Estás seguro de que deseas eliminar esta marca?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={onDeleteConfirm}>
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Toggle Active Confirmation */}
      <AlertDialog open={toggleDialogOpen} onOpenChange={onToggleDialogOpenChange}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {nextActive ? "¿Activar marca?" : "¿Desactivar marca?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {brandToToggle
                ? nextActive
                  ? `La marca "${brandToToggle.name}" será activada.`
                  : `La marca "${brandToToggle.name}" será desactivada. Si tiene productos asociados, también se desactivarán.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={onToggleConfirm} disabled={isToggling}>
              {isToggling && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {nextActive ? "Activar" : "Desactivar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
