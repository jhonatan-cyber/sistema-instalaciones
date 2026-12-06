"use client";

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

interface ConfirmToggleDialogProps {
  open: boolean;
  active: boolean; // next state
  title?: string;
  description?: React.ReactNode;
  confirmLabelActive?: string;
  confirmLabelInactive?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function ConfirmToggleDialog({
  open,
  active,
  onOpenChange,
  title,
  description,
  confirmLabelActive = "Activar",
  confirmLabelInactive = "Desactivar",
  cancelLabel = "Cancelar",
  isLoading,
  onConfirm,
}: ConfirmToggleDialogProps) {
  const heading = title ?? (active ? "Activar registro" : "Desactivar registro");
  const confirmLabel = active ? confirmLabelActive : confirmLabelInactive;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{heading}</AlertDialogTitle>
          {description && (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter className="flex! flex-row! justify-stretch! sm:justify-center! items-center! gap-3">
          <AlertDialogCancel className="rounded-full flex-1 sm:flex-initial">
            {cancelLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isLoading}
            className={
              active
                ? "bg-emerald-600 text-white hover:bg-emerald-700 rounded-full flex-1 sm:flex-initial"
                : "bg-amber-500 text-white hover:bg-amber-600 rounded-full flex-1 sm:flex-initial"
            }
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
