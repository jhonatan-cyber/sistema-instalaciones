"use client";

import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { UserPermissionsSection } from "@/components/users/user-permissions-section";
import { User as UserIcon, Shield, Calendar } from "lucide-react";
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils";
import { User } from "@/lib/types";

interface UserWithDetails extends User {
  roleDetails?: {
    id: string;
    name: string;
    description?: string | null;
  };
}

interface UserDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userDetails: UserWithDetails | null;
  isLoadingDetails: boolean;
}

export function UserDetailsDialog({
  open,
  onOpenChange,
  userDetails,
  isLoadingDetails,
}: UserDetailsDialogProps) {
  const getInitials = () => {
    if (!userDetails) return "U";
    return `${userDetails.firstName?.charAt(0) || ""}${userDetails.lastName?.charAt(0) || ""}`.toUpperCase();
  };

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={
        userDetails
          ? `${capitalizeWords(userDetails.firstName)} ${capitalizeWords(userDetails.lastName)}`
          : "Detalles del Usuario"
      }
      description={userDetails?.email || "Información completa del usuario"}
      icon={
        userDetails ? (
          <Avatar className="h-8 w-8">
            {userDetails.image && <AvatarImage src={userDetails.image} />}
            <AvatarFallback className="text-xs">{getInitials()}</AvatarFallback>
          </Avatar>
        ) : (
          <UserIcon className="h-5 w-5" />
        )
      }
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      actions={[
        {
          label: "Cerrar",
          onClick: () => onOpenChange(false),
          className:
            "min-w-[120px] bg-primary hover:bg-primary/90 rounded-full w-full sm:w-auto",
        },
      ]}
    >
      {isLoadingDetails ? (
        <div className="py-12 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
          <p className="text-sm text-muted-foreground">Cargando detalles...</p>
        </div>
      ) : userDetails ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pt-4 pb-4">
          <div className="lg:col-span-1 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <UserIcon className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">
                  Información Personal
                </h3>
              </div>
              <div className="space-y-3 pl-7">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    CI
                  </p>
                  <p className="text-sm font-semibold text-foreground font-mono">
                    {userDetails.ci}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Teléfono
                  </p>
                  <p className="text-sm text-foreground">
                    {userDetails.phone || "No especificado"}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Dirección
                  </p>
                  <p className="text-sm text-foreground">
                    {userDetails.address
                      ? capitalizeFirst(userDetails.address)
                      : "No especificada"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">Rol y Estado</h3>
              </div>
              <div className="space-y-3 pl-7">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Rol
                  </p>
                  <Badge
                    variant="outline"
                    className="bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800"
                  >
                    <Shield className="mr-2 h-4 w-4" />
                    {userDetails.roleDetails
                      ? capitalizeWords(userDetails.roleDetails.name)
                      : userDetails.role
                        ? capitalizeWords(userDetails.role)
                        : "Sin rol"}
                  </Badge>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Estado
                  </p>
                  <Badge
                    variant={
                      userDetails.status === "active" ? "default" : "secondary"
                    }
                    className={`${userDetails.status === "active" ? "bg-green-500 hover:bg-green-600" : "bg-gray-500 hover:bg-gray-600"}`}
                  >
                    {userDetails.status === "active" ? "Activo" : "Inactivo"}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-foreground">
                  Información del Sistema
                </h3>
              </div>
              <div className="space-y-3 pl-7">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    Fecha de Creación
                  </p>
                  <p className="text-sm text-foreground">
                    {new Date(userDetails.createdAt).toLocaleDateString(
                      "es-ES",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      },
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">
                    ID del Usuario
                  </p>
                  <p className="text-xs font-mono text-muted-foreground break-all bg-muted px-2 py-1 rounded">
                    {userDetails.id}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <UserPermissionsSection
            role={userDetails.role}
            roleDetails={userDetails.roleDetails}
          />
        </div>
      ) : null}
    </ModalLayout>
  );
}
