"use client";

import { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

export interface ModalAction {
  label: string;
  onClick?: () => void;
  type?: "button" | "submit";
  variant?:
    | "default"
    | "destructive"
    | "outline"
    | "secondary"
    | "ghost"
    | "link";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  form?: string;
  icon?: ReactNode;
}

interface ModalLayoutProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;

  // Acciones flexibles
  actions?: ModalAction[];

  // Props legacy para compatibilidad
  onSubmit?: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
  formId?: string;

  // Configuración de tamaño y estilo
  maxWidth?:
    | "auto"
    | "xs"
    | "sm"
    | "md"
    | "lg"
    | "xl"
    | "2xl"
    | "3xl"
    | "4xl"
    | "5xl"
    | "6xl"
    | "7xl"
    | "full";
  height?: "auto" | "sm" | "md" | "lg" | "xl" | "full";

  // Configuración del header
  headerStyle?: "default" | "gradient" | "simple" | "none";
  headerColor?: "primary" | "secondary" | "success" | "warning" | "danger";

  // Configuración del footer
  footerStyle?: "default" | "centered" | "spread" | "none";
  footerDirection?: "row" | "column";

  // Configuración del scroll
  scrollable?: boolean;
  maxScrollHeight?: string;
  scrollClassName?: string;

  // Clases personalizadas
  className?: string;
  contentClassName?: string;
  headerClassName?: string;
  footerClassName?: string;

  // Atributo data-modal para identificación
  dataModal?: string;

  // Control de cierre del modal
  closeOnClickOutside?: boolean;
  closeOnEscape?: boolean;
}

export function ModalLayout({
  open,
  onOpenChange,
  title,
  description,
  icon,
  children,

  // Acciones
  actions,

  // Legacy props
  onSubmit,
  onCancel,
  submitLabel = "Guardar",
  cancelLabel = "Cancelar",
  isSubmitting = false,
  formId,

  // Configuración
  maxWidth = "auto",
  height = "auto",
  headerStyle = "gradient",
  headerColor = "primary",
  footerStyle = "default",
  footerDirection = "row",
  scrollable = true,
  maxScrollHeight = "calc(90vh - 180px)",
  scrollClassName = "",

  // Clases personalizadas
  className = "",
  contentClassName = "",
  headerClassName = "",
  footerClassName = "",

  // Atributo data-modal
  dataModal,

  // Control de cierre
  closeOnClickOutside = true,
  closeOnEscape = true,
}: ModalLayoutProps) {
  // Configuración de tamaños
  const maxWidthClasses = {
    auto: "w-[95vw] max-w-xl",
    xs: "w-[95vw] max-w-xs",
    sm: "w-[95vw] max-w-sm",
    md: "w-[95vw] max-w-md",
    lg: "w-[95vw] max-w-lg",
    xl: "w-[95vw] max-w-xl",
    "2xl": "w-[95vw] max-w-2xl",
    "3xl": "w-[95vw] max-w-3xl",
    "4xl": "w-[95vw] max-w-4xl",
    "5xl": "w-[95vw] max-w-5xl",
    "6xl": "w-[95vw] max-w-6xl",
    "7xl": "w-[95vw] max-w-7xl",
    full: "w-screen h-screen",
  };

  const heightClasses = {
    auto: "h-auto sm:h-auto",
    sm: "h-[80vh] sm:max-h-[600px]",
    md: "h-[80vh] sm:max-h-[700px]",
    lg: "h-[80vh] sm:max-h-[800px]",
    xl: "h-[95vh] sm:max-h-[900px]",
    full: "h-screen",
  };

  // Configuración de colores del header
  const headerColorClasses = {
    primary: "from-primary to-primary/90 text-primary-foreground",
    secondary: "from-secondary to-secondary/90 text-secondary-foreground",
    success: "from-green-600 to-green-700 text-white",
    warning: "from-yellow-600 to-yellow-700 text-white",
    danger: "from-red-600 to-red-700 text-white",
  };

  // Configuración de estilos del header
  const getHeaderClasses = () => {
    const baseClasses = "px-4 py-3 shrink-0 sm:-mx-6 sm:-mt-6 rounded-t-lg";

    switch (headerStyle) {
      case "gradient":
        return `bg-gradient-to-r ${headerColorClasses[headerColor]} ${baseClasses}`;
      case "simple":
        return `border-b ${baseClasses}`;
      case "none":
        return "hidden";
      default:
        return `bg-gradient-to-r ${headerColorClasses[headerColor]} ${baseClasses}`;
    }
  };

  // Configuración de estilos del footer
  const getFooterClasses = () => {
    const baseClasses = "border-t px-4 py-3";
    const directionClasses =
      footerDirection === "column" ? "flex-col" : "flex-col sm:flex-row";

    switch (footerStyle) {
      case "centered":
        return `flex ${directionClasses} justify-center gap-2 ${baseClasses}`;
      case "spread":
        return `flex ${directionClasses} justify-between gap-2 ${baseClasses}`;
      case "none":
        return "hidden";
      default:
        return `flex ${directionClasses} justify-center gap-2 ${baseClasses}`;
    }
  };

  // Generar acciones (legacy + nuevas)
  const finalActions: ModalAction[] = actions || [
    {
      label: cancelLabel,
      onClick: onCancel || (() => onOpenChange(false)),
      variant: "outline",
      disabled: isSubmitting,
      className:
        "min-w-[120px] rounded-full w-full sm:w-auto order-last sm:order-first",
    },
    {
      label: submitLabel,
      onClick: !formId ? onSubmit : undefined,
      type: formId ? "submit" : "button",
      form: formId,
      disabled: isSubmitting,
      loading: isSubmitting,
      className:
        "min-w-[120px] bg-green-600 hover:bg-green-700 rounded-full w-full sm:w-auto",
    },
  ];

  // Función para manejar el cierre del modal
  const handleOpenChange = (newOpen: boolean) => {
    // Si se está intentando cerrar el modal pero no se permite
    if (!newOpen && (!closeOnClickOutside || !closeOnEscape)) {
      return; // No hacer nada, mantener el modal abierto
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} modal={true}>
      <DialogContent
        className={`${className} ${maxWidthClasses[maxWidth]} ${heightClasses[height]} max-h-[90vh] sm:max-h-[85vh] min-h-0 overflow-clip flex flex-col p-0 m-0`}
        data-modal={dataModal}
        showCloseButton={closeOnClickOutside || closeOnEscape}
        onPointerDownOutside={
          closeOnClickOutside ? undefined : (e) => e.preventDefault()
        }
        onEscapeKeyDown={closeOnEscape ? undefined : (e) => e.preventDefault()}
      >
        {/* Header */}
        {headerStyle !== "none" && (
          <div className={`${getHeaderClasses()} ${headerClassName}`}>
            <div className="flex items-center gap-2 px-4 pt-2">
              {icon && (
                <div
                  className={`p-1.5 rounded-lg ${
                    headerStyle === "gradient"
                      ? "bg-primary-foreground/20"
                      : "bg-muted"
                  }`}
                >
                  {icon}
                </div>
              )}
              <div>
                <DialogTitle className="text-lg font-semibold">
                  {title}
                </DialogTitle>
                {description && (
                  <p
                    className={`text-xs ${
                      headerStyle === "gradient"
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground"
                    }`}
                  >
                    {description}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Content - Scrollable area */}
        {scrollable ? (
          <div
            className={`modal-body-scroll flex-1 min-h-0 overflow-y-auto overflow-x-hidden ${scrollClassName}`}
            style={maxScrollHeight ? { maxHeight: maxScrollHeight } : undefined}
          >
            <div className={`px-6 py-4 ${contentClassName}`}>{children}</div>
          </div>
        ) : (
          <div className={`flex-1 px-6 py-4 ${contentClassName}`}>{children}</div>
        )}

        {/* Footer */}
        {footerStyle !== "none" && finalActions.length > 0 && (
          <div className={`${getFooterClasses()} shrink-0 ${footerClassName}`}>
            {finalActions.map((action, index) => (
              <Button
                key={index}
                type={action.type || "button"}
                form={action.form}
                variant={action.variant || "default"}
                onClick={action.onClick}
                disabled={action.disabled || action.loading}
                className={action.className || "min-w-[120px]"}
              >
                {action.loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Cargando...
                  </>
                ) : (
                  <>
                    {action.icon && action.icon}
                    {action.label}
                  </>
                )}
              </Button>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
