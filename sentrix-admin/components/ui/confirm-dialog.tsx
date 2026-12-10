"use client";

import { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle, Trash2, Power } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  variant?: "danger" | "warning" | "success" | "info";
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  isLoading?: boolean;
  children?: ReactNode;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  icon,
  variant = "danger",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
  isLoading = false,
  children,
}: ConfirmDialogProps) {
  const variantConfig = {
    danger: {
      gradient: "from-red-600 to-red-700",
      text: "text-white",
      button: "bg-red-600 hover:bg-red-700",
      iconBg: "bg-white/20",
      defaultIcon: <Trash2 className="h-5 w-5" />,
    },
    warning: {
      gradient: "from-yellow-600 to-yellow-700",
      text: "text-white",
      button: "bg-yellow-600 hover:bg-yellow-700",
      iconBg: "bg-white/20",
      defaultIcon: <Power className="h-5 w-5" />,
    },
    success: {
      gradient: "from-green-600 to-green-700",
      text: "text-white",
      button: "bg-green-600 hover:bg-green-700",
      iconBg: "bg-white/20",
      defaultIcon: <AlertTriangle className="h-5 w-5" />,
    },
    info: {
      gradient: "from-primary to-primary/90",
      text: "text-primary-foreground",
      button: "bg-primary hover:bg-primary/90",
      iconBg: "bg-primary-foreground/20",
      defaultIcon: <AlertTriangle className="h-5 w-5" />,
    },
  };

  const config = variantConfig[variant];
  const Icon = icon || config.defaultIcon;

  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  const handleConfirm = () => {
    onConfirm?.();
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="w-full max-w-[calc(100%-1rem)] sm:max-w-md p-0 overflow-hidden rounded-lg z-[50]">
        {/* Header con gradiente */}
        <div
          className={`bg-gradient-to-r ${config.gradient} ${config.text} px-4 py-4 sm:-mx-0 sm:-mt-0 rounded-t-lg`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${config.iconBg}`}>{Icon}</div>
            <div>
              <AlertDialogTitle className="text-lg font-semibold">
                {title}
              </AlertDialogTitle>
              <AlertDialogDescription
                className={description ? "text-xs opacity-80" : "sr-only"}
              >
                {description || "Confirma que deseas continuar con esta acción."}
              </AlertDialogDescription>
            </div>
          </div>
        </div>

        {/* Content */}
        {children && (
          <div className="px-4 py-4 text-sm text-muted-foreground">
            {children}
          </div>
        )}

        {/* Footer con botones centrados */}
        <div className="flex flex-col sm:flex-row justify-center gap-2 px-4 py-3 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading}
            className="min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={variant === "danger" ? "destructive" : "default"}
            onClick={handleConfirm}
            disabled={isLoading}
            className={`min-w-[120px] rounded-full w-full sm:w-auto ${
              variant !== "danger" ? config.button : ""
            }`}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Cargando...
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
