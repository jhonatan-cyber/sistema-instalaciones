"use client";

import { useState, useMemo } from "react";
import { Control } from "react-hook-form";
import { VehicleInput } from "@/modules/vehicles/application/validations/vehicle";
import { User as UserIcon, Search, CheckCircle2, XCircle, AlertTriangle, Users } from "lucide-react";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import type { UserWithAssignment } from "@/lib/types";

interface OperatorSelectorProps {
  control: Control<VehicleInput>;
  users: UserWithAssignment[];
}

function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

function SectionHeader({
  icon: Icon,
  label,
  count,
  variant,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count: number;
  variant: "current" | "available" | "other";
}) {
  const colors = {
    current: "text-emerald-600 dark:text-emerald-400",
    available: "text-muted-foreground",
    other: "text-amber-600 dark:text-amber-400",
  };

  return (
    <div className="flex items-center gap-2 mb-1 px-1">
      <Icon className={`h-4 w-4 ${colors[variant]}`} />
      <span className={`text-xs font-semibold uppercase tracking-wider ${colors[variant]}`}>
        {label}
      </span>
      <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0 h-5">
        {count}
      </Badge>
    </div>
  );
}

export function OperatorSelector({ control, users }: OperatorSelectorProps) {
  const [search, setSearch] = useState("");

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const term = search.toLowerCase();
    return users.filter(({ user }) =>
      user.firstName.toLowerCase().includes(term) ||
      user.lastName.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term) ||
      (user.role && user.role.toLowerCase().includes(term)) ||
      (user.branch?.name && user.branch.name.toLowerCase().includes(term))
    );
  }, [users, search]);

  const currentAssigned = useMemo(
    () => filteredUsers.filter((u) => u.isAssignedToCurrent),
    [filteredUsers],
  );
  const available = useMemo(
    () => filteredUsers.filter((u) => !u.isAssignedToCurrent && !u.currentVehicleId),
    [filteredUsers],
  );
  const assignedToOthers = useMemo(
    () => filteredUsers.filter((u) => !u.isAssignedToCurrent && u.currentVehicleId),
    [filteredUsers],
  );

  const allFilteredIds = useMemo(() => filteredUsers.map((u) => u.user.id), [filteredUsers]);

  return (
    <FormField
      control={control}
      name="operatorIds"
      render={({ field }) => {
        const allSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => field.value?.includes(id));
        const noneSelected = !field.value || field.value.length === 0;

        const handleSelectAll = () => {
          field.onChange(allFilteredIds);
        };

        const handleDeselectAll = () => {
          field.onChange([]);
        };

        return (
          <FormItem>
            <div className="mb-3">
              <FormLabel className="text-base">Encargados del Vehículo</FormLabel>
              <p className="text-sm text-muted-foreground mt-1">
                Selecciona uno o más usuarios encargados de este vehículo.
              </p>
            </div>

            {/* Search + Bulk Actions */}
            <div className="space-y-2 mb-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  type="search"
                  placeholder="Buscar por nombre, email, rol o sucursal..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-9 text-sm"
                />
              </div>

              {filteredUsers.length > 0 && (
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleSelectAll}
                    disabled={allSelected}
                  >
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Seleccionar todos
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={handleDeselectAll}
                    disabled={noneSelected}
                  >
                    <XCircle className="h-3 w-3 mr-1" />
                    Deseleccionar todos
                  </Button>
                </div>
              )}
            </div>

            {filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 border rounded-lg bg-muted/30">
                {search ? (
                  <>
                    <Search className="h-10 w-10 mb-3 text-muted-foreground/40" />
                    <p className="text-sm font-medium text-muted-foreground">
                      No se encontraron usuarios
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Intenta con otro término de búsqueda
                    </p>
                  </>
                ) : (
                  <>
                    <Users className="h-10 w-10 mb-3 text-muted-foreground/40" />
                    <p className="text-sm font-medium text-muted-foreground">
                      No hay usuarios registrados
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Crea usuarios primero para poder asignarlos como encargados
                    </p>
                  </>
                )}
              </div>
            ) : (
              <div className="p-3 space-y-2">
                  {/* Sección: Encargados actuales */}
                  {currentAssigned.length > 0 && (
                    <>
                      <SectionHeader
                        icon={CheckCircle2}
                        label="Encargados actuales"
                        count={currentAssigned.length}
                        variant="current"
                      />
                      <div className="space-y-1">
                        {currentAssigned.map(({ user }) => (
                          <UserCard
                            key={user.id}
                            user={user}
                            checked={field.value?.includes(user.id) ?? false}
                            onCheckedChange={(checked) =>
                              checked
                                ? field.onChange([...(field.value || []), user.id])
                                : field.onChange((field.value || []).filter((v) => v !== user.id))
                            }
                            highlight="current"
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Sección: Disponibles */}
                  {available.length > 0 && (
                    <>
                      {currentAssigned.length > 0 && <Separator className="my-2" />}
                      <SectionHeader
                        icon={UserIcon}
                        label="Disponibles"
                        count={available.length}
                        variant="available"
                      />
                      <div className="space-y-1">
                        {available.map(({ user }) => (
                          <UserCard
                            key={user.id}
                            user={user}
                            checked={field.value?.includes(user.id) ?? false}
                            onCheckedChange={(checked) =>
                              checked
                                ? field.onChange([...(field.value || []), user.id])
                                : field.onChange((field.value || []).filter((v) => v !== user.id))
                            }
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {/* Sección: Asignados a otros vehículos */}
                  {assignedToOthers.length > 0 && (
                    <>
                      {(currentAssigned.length > 0 || available.length > 0) && (
                        <Separator className="my-2" />
                      )}
                      <SectionHeader
                        icon={AlertTriangle}
                        label="Asignados a otros vehículos"
                        count={assignedToOthers.length}
                        variant="other"
                      />
                      <p className="text-xs text-muted-foreground px-1 mb-1">
                        Seleccionar un usuario de esta sección lo reasignará a este vehículo.
                      </p>
                      <div className="space-y-1">
                        {assignedToOthers.map(({ user, currentVehicleName }) => (
                          <div key={user.id}>
                            <UserCard
                              user={user}
                              checked={field.value?.includes(user.id) ?? false}
                              onCheckedChange={(checked) =>
                                checked
                                  ? field.onChange([...(field.value || []), user.id])
                                  : field.onChange((field.value || []).filter((v) => v !== user.id))
                              }
                              extraInfo={
                                currentVehicleName && (
                                  <span className="text-[10px] text-amber-600 dark:text-amber-400 flex items-center gap-1 mt-0.5">
                                    <AlertTriangle className="h-3 w-3" />
                                    Actualmente en: {currentVehicleName}
                                  </span>
                                )
                              }
                              highlight="other"
                            />
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
            )}

            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}

/* ── UserCard interno ── */

interface UserCardProps {
  user: UserWithAssignment["user"];
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  extraInfo?: React.ReactNode;
  highlight?: "current" | "other";
}

function UserCard({ user, checked, onCheckedChange, extraInfo, highlight }: UserCardProps) {
  const initials = getInitials(user.firstName, user.lastName);

  const borderClass =
    highlight === "current"
      ? "border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20"
      : highlight === "other"
        ? "border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20"
        : "border-border hover:bg-accent/50";

  return (
    <label
      className={`flex items-center gap-3 p-2.5 rounded-md border cursor-pointer transition-colors ${borderClass} ${
        checked ? "ring-1 ring-primary/30" : ""
      }`}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="mt-0.5 shrink-0"
      />
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarImage src={user.image || undefined} alt={`${user.firstName} ${user.lastName}`} />
        <AvatarFallback className="text-xs font-medium">{initials}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-medium text-sm truncate">
            {user.firstName} {user.lastName}
          </span>
          {user.role && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 leading-none">
              {user.role}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {user.branch?.name && (
            <span className="text-[11px] text-muted-foreground">{user.branch.name}</span>
          )}
          {extraInfo}
        </div>
      </div>
      {checked && (
        <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
      )}
    </label>
  );
}
