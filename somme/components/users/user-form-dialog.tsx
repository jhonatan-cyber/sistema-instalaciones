"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  Loader2,
  CheckCircle2,
  AlertCircle,
  Upload,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModalLayout } from "@/components/ui/modal-layout";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import { Role, User, Branch } from "@/lib/types";
import { capitalizeWords, capitalizeFirst } from "@/lib/format-utils";
import { apiFetchJson } from "@/lib/api-config";
import { logger } from "@/lib/server/logger";

const userSchema = z.object({
  ci: z.string().min(1, "El CI es requerido"),
  firstName: z.string().min(1, "El nombre es requerido"),
  lastName: z.string().min(1, "El apellido es requerido"),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Email inválido"),
  password: z
    .string()
    .refine(
      (value) => value === "" || /^(?=.*[A-Za-z])(?=.*\d).{10,}$/.test(value),
      "Usa al menos 10 caracteres, letras y números",
    )
    .optional(),
  roleId: z
    .union([z.string().min(1, "El rol es requerido"), z.literal(""), z.null()])
    .optional(),
  branchId: z
    .union([
      z.string().min(1, "La sucursal es requerida"),
      z.literal("none"),
      z.literal(""),
      z.null(),
    ])
    .optional(),
  image: z.string().optional(),
});

interface UserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user?: User | null;
  onSuccess: (userData?: User) => void;
}

export function UserDialog({
  open,
  onOpenChange,
  user,
  onSuccess,
}: UserDialogProps) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRolesLoading, setIsRolesLoading] = useState(false);
  const [isBranchesLoading, setIsBranchesLoading] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      ci: "",
      firstName: "",
      lastName: "",
      address: "",
      phone: "",
      email: "",
      password: "",
      roleId: "",
      branchId: "none",
      image: "",
    },
  });

  useEffect(() => {
    const fetchRoles = async () => {
      setIsRolesLoading(true);
      try {
        const response = await apiFetchJson<{data: Role[], pagination: unknown}>("/api/roles");
        logger.info("📋 Roles recibidos:", response);
        setRoles(response.data || []);
      } catch (error) {
        logger.error("❌ Error cargando roles:", error);
        toast.error("Error al cargar roles", {
          description:
            error instanceof Error ? error.message : "Error de conexión",
        });
      } finally {
        setIsRolesLoading(false);
      }
    };

    const fetchBranches = async () => {
      setIsBranchesLoading(true);
      try {
        const data = await apiFetchJson<Branch[]>("/api/branches");
        logger.info("🏢 Branches recibidos:", data);
        setBranches(data);
      } catch (error) {
        logger.error("❌ Error cargando branches:", error);
        toast.error("Error al cargar sucursales", {
          description:
            error instanceof Error ? error.message : "Error de conexión",
        });
      } finally {
        setIsBranchesLoading(false);
      }
    };

    if (open) {
      fetchRoles();
      fetchBranches();
    }
  }, [open]);

  useEffect(() => {
    if (user) {
      form.reset({
        ci: user.ci,
        firstName: user.firstName,
        lastName: user.lastName,
        address: user.address || "",
        phone: user.phone || "",
        email: user.email,
        password: "",
        roleId: user.roleId || "",
        branchId: user.branchId || "none",
        image: user.image || "",
      });
      setPreviewImage(user.image || null);
    } else {
      form.reset({
        ci: "",
        firstName: "",
        lastName: "",
        address: "",
        phone: "",
        email: "",
        password: "",
        roleId: "",
        branchId: "none",
        image: "",
      });
      setPreviewImage(null);
    }
  }, [user, form, open]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("La imagen no debe superar los 5MB");
        return;
      }
      if (!file.type.startsWith("image/")) {
        toast.error("Por favor seleccione una imagen válida");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPreviewImage(base64String);
        form.setValue("image", base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (values: z.infer<typeof userSchema>) => {
    setIsLoading(true);
    try {
      if (!user && (!values.roleId || values.roleId.trim() === "")) {
        toast.error("El rol es requerido", {
          description: "Debes seleccionar un rol para el usuario",
        });
        setIsLoading(false);
        return;
      }

      const url = user ? `/api/users/${user.id}` : "/api/users";
      const method = user ? "PUT" : "POST";

      const payload = {
        ...values,
        password: values.password || undefined,
        roleId:
          values.roleId && values.roleId.trim() !== "" ? values.roleId : null,
        branchId:
          values.branchId && values.branchId !== "none"
            ? values.branchId
            : null,
      };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al guardar usuario");
      }

      const userData = await response.json();

      toast.success(
        user
          ? "Usuario actualizado exitosamente"
          : "Usuario creado exitosamente",
        {
          description: `${values.firstName} ${values.lastName}`,
          icon: <CheckCircle2 className="h-5 w-5" />,
        }
      );
      onSuccess(userData);
      onOpenChange(false);
    } catch (error) {
      toast.error("Error al guardar usuario", {
        description: (error as Error).message,
        icon: <AlertCircle className="h-5 w-5" />,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getInitials = () => {
    const firstName = form.watch("firstName");
    const lastName = form.watch("lastName");
    return (
      `${firstName?.charAt(0) || ""}${lastName?.charAt(0) || ""}`.toUpperCase() ||
      "U"
    );
  };

  const isEditMode = Boolean(user);
  const formId = "user-dialog-form";

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar usuario" : "Nuevo usuario"}
      description={
        isEditMode
          ? "Modifica la información del usuario"
          : "Crea un nuevo usuario para el sistema"
      }
      icon={<UserPlus className="h-5 w-5" />}
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      formId={formId}
      isSubmitting={isLoading}
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={isLoading ? "Guardando..." : "Guardar"}
      cancelLabel="Cancelar"
    >
      <div className="space-y-5">
        <Form {...form}>
          <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 md:grid-cols-[1fr_140px] gap-6">
              <div className="space-y-5">
                <FormField
                  control={form.control}
                  name="ci"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>C.I.</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ej: 12345678"
                          className="h-10 rounded-full"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Se usará como contraseña inicial del usuario.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="firstName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre(s)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Carlos Alejandro"
                          className="h-10 rounded-full"
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            const capitalized = value
                              .split(" ")
                              .map((word) =>
                                word ? capitalizeWords(word) : ""
                              )
                              .join(" ");
                            field.onChange(capitalized);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="lastName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Apellido(s)</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Pérez García"
                          className="h-10 rounded-full"
                          {...field}
                          onChange={(e) => {
                            const value = e.target.value;
                            const capitalized = value
                              .split(" ")
                              .map((word) =>
                                word ? capitalizeWords(word) : ""
                              )
                              .join(" ");
                            field.onChange(capitalized);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex flex-col items-center space-y-2">
                <FormLabel className="text-sm font-medium">Foto</FormLabel>
                <div className="w-full aspect-square max-w-[120px] bg-muted rounded-xl border-2 border-dashed border-muted-foreground/30 flex items-center justify-center overflow-hidden">
                  <Avatar className="w-full h-full rounded-xl">
                    {previewImage && (
                      <AvatarImage
                        src={previewImage}
                        className="object-cover"
                      />
                    )}
                    <AvatarFallback className="text-2xl font-bold bg-muted text-muted-foreground rounded-xl">
                      {getInitials()}
                    </AvatarFallback>
                  </Avatar>
                </div>
                <label
                  htmlFor="image-upload"
                  className="w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-primary text-primary-foreground rounded-md cursor-pointer hover:bg-primary/90 transition-colors text-xs font-medium"
                >
                  <Upload size={14} />
                  Seleccionar
                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                </label>
                <p className="text-xs text-muted-foreground text-center">
                  JPG, PNG, WEBP
                  <br />
                  Máx. 5MB
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dirección</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Zona, calle y número"
                        className="h-10 rounded-full"
                        {...field}
                        onChange={(e) => {
                          const value = e.target.value;
                          const capitalized = capitalizeFirst(value);
                          field.onChange(capitalized);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Teléfono</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+591 70000000"
                        className="h-10 rounded-full"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Correo</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        placeholder="usuario@empresa.com"
                        className="h-10 rounded-full"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Se utilizará para ingresar y recibir notificaciones.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nueva contraseña (opcional)</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        autoComplete="new-password"
                        className="h-10 rounded-full"
                        {...field}
                        value={field.value ?? ""}
                      />
                    </FormControl>
                    <FormDescription>
                      Al menos 10 caracteres, letras y números. Al restablecerla
                      se cerrarán las sesiones del usuario.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="roleId"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel>Rol</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value || undefined}
                      value={field.value || undefined}
                      disabled={isRolesLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="h-10 rounded-full w-full">
                          <SelectValue
                            placeholder={
                              isRolesLoading
                                ? "Cargando roles..."
                                : "Seleccionar rol"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {Array.isArray(roles) &&
                          roles.map((role) => (
                            <SelectItem key={role.id} value={role.id}>
                              {role.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Controla los permisos y las pantallas disponibles para el
                      usuario.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="branchId"
                render={({ field }) => (
                  <FormItem className="w-full">
                    <FormLabel>Sucursal</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value || undefined}
                      value={field.value || undefined}
                      disabled={isBranchesLoading}
                    >
                      <FormControl>
                        <SelectTrigger className="h-10 rounded-full w-full">
                          <SelectValue
                            placeholder={
                              isBranchesLoading
                                ? "Cargando sucursales..."
                                : "Seleccionar sucursal"
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">
                          Sin sucursal asignada
                        </SelectItem>
                        {Array.isArray(branches) &&
                          branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.id}>
                              {branch.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Sucursal donde trabajará el usuario. Los usuarios no
                      administradores solo pueden operar en su sucursal
                      asignada.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
