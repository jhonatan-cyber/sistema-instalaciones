import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import {
  DEFAULT_PRIVACY_SETTINGS,
  normalizePrivacySettings,
} from "./privacy-security-settings-model";
import type {
  PrivacySecuritySettings,
  UpdatePrivacySetting,
} from "./privacy-security-settings-model";

export function usePrivacyPreferences() {
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [show2FADialog, setShow2FADialog] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [twoFactorSecret, setTwoFactorSecret] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [, setIsSettingUp2FA] = useState(false);
  const [settings, setSettings] = useState<PrivacySecuritySettings>({
    ...DEFAULT_PRIVACY_SETTINGS,
  });

  const updateSetting: UpdatePrivacySetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleEnable2FA = async () => {
    if (!user) return;

    setIsSettingUp2FA(true);
    try {
      const response = await fetch("/api/users/enable-2fa", {
        method: "POST",
      });

      if (response.ok) {
        const result = await response.json();
        setTwoFactorSecret(result.data.secret);
        setQrCodeUrl(result.data.qrCode);
        setShow2FADialog(true);
      } else {
        const error = await response.json();
        toast.error("Error al configurar 2FA", {
          description: error.error || "No se pudo iniciar la configuracion",
        });
      }
    } catch {
      toast.error("Error al configurar 2FA");
    } finally {
      setIsSettingUp2FA(false);
    }
  };

  const handleVerify2FA = async () => {
    if (!user || !verificationCode) return;

    try {
      const response = await fetch("/api/users/enable-2fa", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: verificationCode,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        updateSetting("twoFactorEnabled", true);
        setShow2FADialog(false);
        setVerificationCode("");
        setTwoFactorSecret("");
        setQrCodeUrl("");
        toast.success("2FA Habilitado", {
          description:
            result.message ||
            "La autenticacion de dos factores ha sido habilitada",
        });
      } else {
        const error = await response.json();
        toast.error("Error al verificar codigo", {
          description: error.error || "Codigo de verificacion incorrecto",
        });
      }
    } catch {
      toast.error("Error al verificar codigo");
    }
  };

  const handleDisable2FA = async () => {
    if (!user) return;

    const password = prompt("Para deshabilitar 2FA, ingresa tu contrasena:");
    if (!password) return;

    try {
      const response = await fetch("/api/users/enable-2fa", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          password: password,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        updateSetting("twoFactorEnabled", false);
        toast.success("2FA Deshabilitado", {
          description:
            result.message ||
            "La autenticacion de dos factores ha sido deshabilitada",
        });
      } else {
        const error = await response.json();
        toast.error("Error al deshabilitar 2FA", {
          description: error.error || "No se pudo deshabilitar 2FA",
        });
      }
    } catch {
      toast.error("Error al deshabilitar 2FA");
    }
  };

  useEffect(() => {
    const loadSettings = async () => {
      if (!user) return;

      try {
        const response = await fetch("/api/users/privacy-settings");

        if (response.ok) {
          const result = await response.json();
          if (result.data) {
            const normalized = normalizePrivacySettings(result.data);
            setSettings(normalized);
            localStorage.setItem(
              "privacySecuritySettings",
              JSON.stringify(normalized),
            );
          }
        } else {
          const savedSettings = localStorage.getItem("privacySecuritySettings");
          if (savedSettings) {
            setSettings(normalizePrivacySettings(JSON.parse(savedSettings)));
          }
        }
      } catch {
        const savedSettings = localStorage.getItem("privacySecuritySettings");
        if (savedSettings) {
          setSettings(normalizePrivacySettings(JSON.parse(savedSettings)));
        }
      }
    };

    loadSettings();
  }, [user]);

  const handleSaveSettings = async () => {
    if (!user) {
      toast.error("Usuario no autenticado");
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/users/privacy-settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        const result = await response.json();
        localStorage.setItem(
          "privacySecuritySettings",
          JSON.stringify(settings),
        );
        toast.success("Configuraciones de seguridad guardadas", {
          description:
            result.message ||
            "Tus preferencias de privacidad y seguridad han sido actualizadas",
        });
      } else {
        const error = await response.json();
        toast.error("Error al guardar configuraciones", {
          description:
            error.error || "No se pudieron guardar las configuraciones",
        });
      }
    } catch {
      toast.error("Error al guardar configuraciones");
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    const onSaveAll = () => {
      void handleSaveSettings();
    };
    window.addEventListener("settings-save-all", onSaveAll);
    return () => window.removeEventListener("settings-save-all", onSaveAll);
  });

  const handleResetSettings = () => {
    const reset = { ...DEFAULT_PRIVACY_SETTINGS };
    setSettings(reset);
    localStorage.setItem("privacySecuritySettings", JSON.stringify(reset));
    toast.success("Configuracion restablecida");
  };

  return {
    handleDisable2FA,
    handleEnable2FA,
    handleResetSettings,
    handleSaveSettings,
    handleVerify2FA,
    isSaving,
    qrCodeUrl,
    setShow2FADialog,
    setVerificationCode,
    settings,
    show2FADialog,
    twoFactorSecret,
    updateSetting,
    verificationCode,
  };
}
