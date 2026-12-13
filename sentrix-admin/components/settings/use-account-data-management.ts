import { useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import type { PrivacySecuritySettings } from "./privacy-security-settings-model";

export function useAccountDataManagement(settings: PrivacySecuritySettings) {
  const { user } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/users/export-data");
      let userData = {};

      if (response.ok) {
        userData = await response.json();
      } else {
        userData = {
          profile: {
            id: user?.id,
            firstName: user?.firstName,
            lastName: user?.lastName,
            email: user?.email,
            ci: user?.ci,
            address: user?.address,
            phone: user?.phone,
            image: user?.image,
            status: user?.status,
            roleId: user?.roleId,
            createdAt: user?.createdAt,
          },
          settings: settings,
          exportDate: new Date().toISOString(),
          version: "1.0",
        };
      }

      const blob = new Blob([JSON.stringify(userData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `user-data-export-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Datos exportados exitosamente", {
        description: "Tu informacion personal ha sido descargada",
      });
    } catch {
      toast.error("Error al exportar datos");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) {
      toast.error("Usuario no autenticado");
      return;
    }

    const password = prompt("Para eliminar tu cuenta, ingresa tu contrasena:");
    if (!password) {
      return;
    }

    const confirmation = prompt(
      "Escribe 'DELETE_MY_ACCOUNT' para confirmar la eliminacion permanente:",
    );
    if (confirmation !== "DELETE_MY_ACCOUNT") {
      toast.error("Confirmacion incorrecta. La eliminacion ha sido cancelada.");
      return;
    }

    setIsDeleting(true);
    try {
      const response = await fetch("/api/users/delete-account", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password: password,
          confirmation: confirmation,
        }),
      });

      if (response.ok) {
        toast.success("Cuenta eliminada", {
          description: "Tu cuenta ha sido eliminada permanentemente",
        });
        localStorage.removeItem("currentUser");
        setTimeout(() => {
          window.location.href = "/login";
        }, 2000);
      } else {
        const error = await response.json();
        toast.error("Error al eliminar cuenta", {
          description: error.error || "No se pudo eliminar la cuenta",
        });
      }
    } catch {
      toast.error("Error al eliminar cuenta");
    } finally {
      setIsDeleting(false);
    }
  };

  return { handleDeleteAccount, handleExportData, isDeleting, isExporting };
}
