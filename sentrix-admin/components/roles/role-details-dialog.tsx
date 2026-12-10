"use client";

import Image from "next/image";
import { ModalLayout } from "@/components/ui/modal-layout";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  FileText,
  Lock,
  Users,
  Calendar,
  CheckCircle2,
} from "lucide-react";
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils";
import type { Role } from "@/lib/types";
import type { RoleWithUsers } from "@/types/roles";
import type { User } from "@/lib/types";
import { useRole } from "@/hooks/roles/use-role";

interface RoleDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roleDetails: Role | null;
  isLoadingDetails?: boolean;
}

export function RoleDetailsDialog({
  open,
  onOpenChange,
  roleDetails,
}: RoleDetailsDialogProps) {
  // Usar el hook useRole para obtener los detalles completos del rol
  const { data: fullRoleData, isLoading: isLoadingFullData } = useRole(
    roleDetails?.id || ""
  );

  const isLoading = isLoadingFullData;
  const roleData = fullRoleData || null;

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={
        roleDetails ? capitalizeWords(roleDetails.name) : "Detalles del rol"
      }
      description="Información detallada del rol del sistema"
      icon={<Shield className="h-5 w-5" />}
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
      {isLoading ? (
        <LoadingState />
      ) : roleData ? (
        <RoleDetailsContent role={roleData} />
      ) : null}
    </ModalLayout>
  );
}

function LoadingState() {
  return (
    <div className="py-12 text-center">
      <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-3"></div>
      <p className="text-sm text-muted-foreground">Cargando detalles...</p>
    </div>
  );
}

function RoleDetailsContent({ role }: { role: RoleWithUsers }) {
  // Asegurar que permissions sea siempre un array
  const permissions = Array.isArray(role.permissions) ? role.permissions : [];

  return (
    <div className="space-y-6 pt-4 pb-4">
      <GeneralInfo role={role} />
      <PermissionsSection permissions={permissions} />
      <UsersSection users={role.users as User[] | undefined} userCount={role._count?.users || 0} />
      <SystemInfo role={role} />
    </div>
  );
}

function GeneralInfo({ role }: { role: RoleWithUsers }) {
  return (
    <Section
      icon={<FileText className="h-5 w-5 text-primary" />}
      title="Información General"
    >
      <div className="grid grid-cols-2 gap-4 pl-7">
        <InfoField label="Nombre del Rol" value={capitalizeWords(role.name)} />
        <StatusBadge status={role.status || "active"} />
        <div className="col-span-2">
          <InfoField
            label="Descripción"
            value={
              role.description
                ? capitalizeFirst(role.description)
                : "Sin descripción"
            }
          />
        </div>
      </div>
    </Section>
  );
}

function PermissionsSection({ permissions }: { permissions: string[] }) {
  // Asegurar que permissions sea un array válido
  const validPermissions = Array.isArray(permissions)
    ? permissions.filter((p) => p && typeof p === "string" && p.includes(":"))
    : [];

  // Agrupar permisos por módulo para mejor visualización
  const groupedPermissions = validPermissions.reduce(
    (acc, permission) => {
      const [module, action] = permission.split(":");
      if (module && action) {
        if (!acc[module]) {
          acc[module] = [];
        }
        acc[module].push(action);
      }
      return acc;
    },
    {} as Record<string, string[]>,
  );

  return (
    <Section
      icon={<Lock className="h-5 w-5 text-primary" />}
      title="Permisos"
      badge={validPermissions.length}
    >
      <div className="pl-7">
        {validPermissions.length > 0 ? (
          <div className="space-y-4">
            {/* Mostrar permisos agrupados por módulo */}
            {Object.entries(groupedPermissions).map(([module, actions]) => (
              <div key={module} className="space-y-2">
                <h4 className="text-sm font-medium text-foreground capitalize">
                  {module.replace(/([A-Z])/g, " $1").trim()}
                </h4>
                <div className="flex flex-wrap gap-1">
                  {actions.map((action) => (
                    <Badge
                      key={`${module}:${action}`}
                      variant="outline"
                      className="text-xs"
                    >
                      {action}
                    </Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground italic">
            Este rol no tiene permisos asignados
          </p>
        )}
      </div>
    </Section>
  );
}

function UsersSection({
  users,
  userCount,
}: {
  users?: User[];
  userCount: number;
}) {
  return (
    <Section
      icon={<Users className="h-5 w-5 text-primary" />}
      title="Usuarios Asociados"
    >
      <div className="space-y-3 pl-7">
        {users && users.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground mb-2">
              Lista de usuarios:
            </p>
            {users.map((user) => (
              <UserCard key={user.id} user={user} />
            ))}
          </div>
        ) : userCount > 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Hay {userCount} usuario(s) con este rol, pero no se pudieron
            cargar los detalles.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground italic">
            No hay usuarios asignados a este rol
          </p>
        )}
      </div>
    </Section>
  );
}

function SystemInfo({ role }: { role: RoleWithUsers }) {
  return (
    <Section
      icon={<Calendar className="h-5 w-5 text-primary" />}
      title="Información del Sistema"
    >
      <div className="grid grid-cols-2 gap-4 pl-7">
        <InfoField
          label="Fecha de Creación"
          value={formatDateRole(role.createdAt)}
        />
        <InfoField
          label="ID del Rol"
          value={
            <span className="text-xs font-mono text-muted-foreground break-all">
              {role.id}
            </span>
          }
        />
      </div>
    </Section>
  );
}

function Section({
  icon,
  title,
  badge,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h3 className="font-semibold text-foreground">
          {title}
          {badge !== undefined && (
            <Badge variant="outline" className="ml-2 text-xs">
              {badge}
            </Badge>
          )}
        </h3>
      </div>
      {children}
    </div>
  );
}

function InfoField({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-1">{label}</p>
      <p className="text-sm text-foreground">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isActive = status === "active";
  return (
    <InfoField
      label="Estado"
      value={
        <Badge
          variant={isActive ? "default" : "secondary"}
          className={`text-xs font-semibold flex items-center gap-1 w-fit ${
            isActive
              ? "bg-green-500 hover:bg-green-600 text-white"
              : "bg-gray-500 hover:bg-gray-600 text-white"
          }`}
        >
          {isActive && <CheckCircle2 className="h-3 w-3" />}
          {isActive ? "Activo" : "Inactivo"}
        </Badge>
      }
    />
  );
}

function UserCard({ user }: { user: User }) {
  const isActive = (user.status || "active") === "active";

  return (
    <div className="flex items-center gap-3 p-4 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
      <div className="flex-shrink-0 h-12 w-12 rounded-full overflow-hidden bg-primary/10 flex items-center justify-center">
        {user.image ? (
          <Image
            src={user.image}
            alt={`${user.firstName} ${user.lastName}`}
            width={48}
            height={48}
            className="h-full w-full object-cover"
            onError={(e) => {
              // Si la imagen falla al cargar, mostrar las iniciales
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              const parent = target.parentElement;
              if (parent) {
                parent.innerHTML = `
                  <span class="text-primary font-semibold text-sm">
                    ${user.firstName.charAt(0).toUpperCase()}${user.lastName.charAt(0).toUpperCase()}
                  </span>
                `;
              }
            }}
          />
        ) : (
          <span className="text-primary font-semibold text-sm">
            {user.firstName.charAt(0).toUpperCase()}
            {user.lastName.charAt(0).toUpperCase()}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">
          {user.firstName} {user.lastName}
        </p>
        <p className="text-xs text-muted-foreground truncate mt-0.5">
          {user.email}
        </p>
      </div>
      <Badge
        variant={isActive ? "default" : "secondary"}
        className={`text-xs ${
          isActive
            ? "bg-green-500 hover:bg-green-600 text-white"
            : "bg-gray-500 hover:bg-gray-600 text-white"
        }`}
      >
        {isActive ? "Activo" : "Inactivo"}
      </Badge>
    </div>
  );
}

// ponytail: local helper preserves es-ES locale and month-long format
function formatDateRole(dateString?: string | Date) {
  return new Date(dateString || new Date()).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
