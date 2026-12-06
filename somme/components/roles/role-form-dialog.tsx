"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield } from "lucide-react";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { z } from "zod";
import type { Role } from "@/lib/types";
import { capitalizeWords } from "@/lib/format-utils";
import { useCreateRole, useUpdateRole } from "@/hooks/roles/use-role";
import { logger } from "@/lib/server/logger";
const roleSchema = z.object({
  name: z
    .string()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(50, "Máximo 50 caracteres"),
  description: z.string().max(200, "Máximo 200 caracteres").optional(),
  permissions: z
    .array(z.string())
    .min(1, "Debe seleccionar al menos un permiso"),
  // status se manejará internamente como siempre "active"
});

type RoleFormValues = z.infer<typeof roleSchema>;

const AVAILABLE_PERMISSIONS = [
  // Dashboard
  { id: "dashboard:view", label: "Ver Dashboard", module: "Dashboard" },

  // Ventas
  { id: "sales:view", label: "Ver Ventas", module: "Ventas" },
  { id: "sales:create", label: "Crear Venta", module: "Ventas" },
  { id: "sales:edit", label: "Editar Venta", module: "Ventas" },
  { id: "sales:delete", label: "Eliminar Venta", module: "Ventas" },

  // Instalaciones
  {
    id: "installations:view",
    label: "Ver Instalaciones",
    module: "Instalaciones",
  },
  {
    id: "installations:create",
    label: "Crear Instalación",
    module: "Instalaciones",
  },
  {
    id: "installations:edit",
    label: "Editar Instalación",
    module: "Instalaciones",
  },
  {
    id: "installations:delete",
    label: "Eliminar Instalación",
    module: "Instalaciones",
  },
  {
    id: "installations:details",
    label: "Ver Detalles",
    module: "Instalaciones",
  },

  // Asistencia
  { id: "attendance:view", label: "Ver Asistencia", module: "Asistencia" },
  { id: "attendance:create", label: "Marcar Asistencia", module: "Asistencia" },
  { id: "attendance:edit", label: "Editar Asistencia", module: "Asistencia" },

  // Usuarios
  { id: "users:view", label: "Ver Usuarios", module: "Usuarios" },
  { id: "users:create", label: "Crear Usuario", module: "Usuarios" },
  { id: "users:edit", label: "Editar Usuario", module: "Usuarios" },
  { id: "users:delete", label: "Eliminar Usuario", module: "Usuarios" },

  // Roles
  { id: "roles:view", label: "Ver Roles", module: "Roles" },
  { id: "roles:create", label: "Crear Rol", module: "Roles" },
  { id: "roles:edit", label: "Editar Rol", module: "Roles" },
  { id: "roles:delete", label: "Eliminar Rol", module: "Roles" },

  // Clientes
  { id: "clients:view", label: "Ver Clientes", module: "Clientes" },
  { id: "clients:create", label: "Crear Cliente", module: "Clientes" },
  { id: "clients:edit", label: "Editar Cliente", module: "Clientes" },
  { id: "clients:delete", label: "Eliminar Cliente", module: "Clientes" },

  // Proveedores
  { id: "suppliers:view", label: "Ver Proveedores", module: "Proveedores" },
  { id: "suppliers:create", label: "Crear Proveedor", module: "Proveedores" },
  { id: "suppliers:edit", label: "Editar Proveedor", module: "Proveedores" },
  {
    id: "suppliers:delete",
    label: "Eliminar Proveedor",
    module: "Proveedores",
  },

  // Productos
  { id: "products:view", label: "Ver Productos", module: "Productos" },
  { id: "products:create", label: "Crear Producto", module: "Productos" },
  { id: "products:edit", label: "Editar Producto", module: "Productos" },
  { id: "products:delete", label: "Eliminar Producto", module: "Productos" },

  // Inventario
  { id: "inventory:view", label: "Ver Inventario", module: "Inventario" },
  { id: "inventory:edit", label: "Editar Inventario", module: "Inventario" },

  // Compras
  { id: "purchases:view", label: "Ver Compras", module: "Compras" },
  { id: "purchases:create", label: "Crear Compra", module: "Compras" },
  { id: "purchases:edit", label: "Editar Compra", module: "Compras" },
  { id: "purchases:delete", label: "Eliminar Compra", module: "Compras" },

  // Kits de Instalación
  {
    id: "installation_kits:view",
    label: "Ver Kits de Instalación",
    module: "Kits de Instalación",
  },
  {
    id: "installation_kits:create",
    label: "Crear Kit de Instalación",
    module: "Kits de Instalación",
  },
  {
    id: "installation_kits:edit",
    label: "Editar Kit de Instalación",
    module: "Kits de Instalación",
  },
  {
    id: "installation_kits:delete",
    label: "Eliminar Kit de Instalación",
    module: "Kits de Instalación",
  },
  {
    id: "settings:view",
    label: "Ver Configuraciones",
    module: "Configuraciones",
  },
  {
    id: "settings:edit",
    label: "Editar precios y tienda",
    module: "Configuraciones",
  },
];

interface RoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: Role | null;
  onSuccess: (roleData?: Role) => void;
}

export function RoleDialog({
  open,
  onOpenChange,
  role,
  onSuccess,
}: RoleDialogProps) {
  const [isLoading, setIsLoading] = useState(false);
  const formId = "role-dialog-form";
  const isEdit = !!role;

  const createRoleMutation = useCreateRole();
  const updateRoleMutation = useUpdateRole();

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name || "",
      description: role?.description || "",
      permissions: role?.permissions || [],
      // status se manejará internamente
    },
  });

  // Efecto para actualizar el formulario cuando los datos del rol cambian
  useEffect(() => {
    if (role) {
      form.reset({
        name: role.name || "",
        description: role.description || "",
        permissions: role.permissions || [],
        // status se manejará internamente
      });
    } else {
      // Si es un rol nuevo (no hay role), resetear con valores por defecto
      form.reset({
        name: "",
        description: "",
        permissions: [],
        // status se manejará internamente
      });
    }
  }, [role, form]);

  const handleSubmit = async (values: RoleFormValues) => {
    try {
      if (isEdit && role?.id) {
        // Actualizar rol existente
        updateRoleMutation.mutate(
          {
            id: role.id,
            data: {
            ...values,
            status: "active", // Siempre activo
          },
          },
          {
            onSuccess: () => {
            onSuccess();
            onOpenChange(false);
            form.reset();
          },
          },
        );
      } else {
        // Crear nuevo rol
        createRoleMutation.mutate(
          {
            ...values,
            status: "active", // Siempre activo
          },
          {
            onSuccess: () => {
            onSuccess();
            onOpenChange(false);
            form.reset();
          },
          },
        );
      }
    } catch (error) {
      logger.error("Error saving role:", error);
    }
  };

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Editar Rol" : "Nuevo Rol"}
      description={
        isEdit
          ? "Modifica los datos del rol"
          : "Crea un nuevo rol en el sistema"
      }
      icon={<Shield className="h-5 w-5" />}
      maxWidth="2xl"
      actions={[
        {
          label: "Cancelar",
          onClick: () => onOpenChange(false),
          variant: "outline",
          disabled: createRoleMutation.isPending || updateRoleMutation.isPending,
          className: "rounded-full",
        },
        {
          label: isEdit ? "Actualizar" : "Crear",
          type: "submit",
          form: formId,
          loading: createRoleMutation.isPending || updateRoleMutation.isPending,
          disabled:
            !form.formState.isValid ||
            createRoleMutation.isPending ||
            updateRoleMutation.isPending,
          className: "rounded-full",
        },
      ]}
    >
      <Form {...form}>
        <form id={formId} onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre del Rol</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="Ej: Vendedor, Administrador"
                    onChange={(e) => {
                      const capitalized = capitalizeWords(e.target.value);
                      field.onChange(capitalized);
                    }}
                  />
                </FormControl>
                <FormDescription>
                  Nombre único que identificará al rol en el sistema
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Descripción</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder="Describe las funciones y responsabilidades de este rol..."
                    rows={3}
                  />
                </FormControl>
                <FormDescription>
                  Proporciona una descripción clara de las funciones de este rol
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="permissions"
            render={() => (
              <FormItem>
                <FormLabel>Permisos</FormLabel>
                <FormDescription>
                  Selecciona los permisos que tendrá este rol en el sistema
                </FormDescription>
                <div className="space-y-4">
                  {Object.entries(
                    AVAILABLE_PERMISSIONS.reduce((acc, permission) => {
                      if (!acc[permission.module]) {
                        acc[permission.module] = [];
                      }
                      acc[permission.module].push(permission);
                      return acc;
                    }, {} as Record<string, typeof AVAILABLE_PERMISSIONS>)
                  ).map(([module, permissions]) => (
                    <div key={module} className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">
                        {module}
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pl-4">
                        {permissions.map((permission) => (
                          <FormField
                            key={permission.id}
                            control={form.control}
                            name="permissions"
                            render={({ field }) => (
                              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(permission.id)}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([
                                            ...field.value,
                                            permission.id,
                                          ])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value: string) => value !== permission.id
                                            )
                                          );
                                    }}
                                  />
                                </FormControl>
                                <FormLabel className="text-sm font-normal">
                                  {permission.label}
                                </FormLabel>
                              </FormItem>
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ModalLayout>
  );
}
