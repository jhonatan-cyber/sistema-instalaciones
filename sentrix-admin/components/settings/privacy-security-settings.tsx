import { AccountSecurityCard } from "./account-security-card";
import { ActiveSessionsCard } from "./active-sessions-card";
import { DataManagementCard } from "./data-management-card";
import { PrivacySettingsCard } from "./privacy-settings-card";
import { TwoFactorSetupDialog } from "./two-factor-setup-dialog";
import { Button } from "@/components/ui/button";
import { Shield } from "lucide-react";
import { useActiveSessions } from "./use-active-sessions";
import { useAccountDataManagement } from "./use-account-data-management";
import { usePrivacyPreferences } from "./use-privacy-preferences";

export function PrivacySecuritySettings() {
  const preferences = usePrivacyPreferences();
  const sessions = useActiveSessions(preferences.settings.sessionManagement);
  const accountData = useAccountDataManagement(preferences.settings);
  const {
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
  } = preferences;
  const {
    activeSessions,
    handleRevokeAllSessions,
    handleRevokeSession,
    isLoadingSessions,
  } = sessions;
  const { handleDeleteAccount, handleExportData, isDeleting, isExporting } =
    accountData;

  return (
    <div className="space-y-6">
      <AccountSecurityCard
        onDisable2FA={handleDisable2FA}
        onEnable2FA={handleEnable2FA}
        settings={settings}
        updateSetting={updateSetting}
      />

      <PrivacySettingsCard settings={settings} updateSetting={updateSetting} />

      {settings.sessionManagement ? (
        <ActiveSessionsCard
          activeSessions={activeSessions}
          isLoadingSessions={isLoadingSessions}
          onRevokeAll={handleRevokeAllSessions}
          onRevokeSession={handleRevokeSession}
        />
      ) : null}

      <DataManagementCard
        isDeleting={isDeleting}
        isExporting={isExporting}
        onDeleteAccount={handleDeleteAccount}
        onExportData={handleExportData}
        settings={settings}
        updateSetting={updateSetting}
      />

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={handleResetSettings}
          className="rounded-full"
        >
          Restablecer
        </Button>
        <Button
          onClick={handleSaveSettings}
          disabled={isSaving}
          className="rounded-full"
        >
          {isSaving ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Guardando...
            </>
          ) : (
            <>
              <Shield className="mr-2 h-4 w-4" />
              Guardar Configuracion
            </>
          )}
        </Button>
      </div>

      <TwoFactorSetupDialog
        onOpenChange={setShow2FADialog}
        onVerificationCodeChange={setVerificationCode}
        onVerify={handleVerify2FA}
        open={show2FADialog}
        qrCodeUrl={qrCodeUrl}
        twoFactorSecret={twoFactorSecret}
        verificationCode={verificationCode}
      />
    </div>
  );
}
