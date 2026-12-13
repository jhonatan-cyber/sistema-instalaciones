import type { ImagePickerAsset } from "expo-image-picker";
import { Text, View } from "react-native";
import { AppButton } from "../../components/app-button";
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet";
import { useThemeStyles } from "../../theme-provider";
import type {
  MobileInstallationStatusUpdate,
  MobileInstallationVehicleProduct,
} from "../../lib/mobile-modules-api";
import type { MobileModuleRecord } from "./module-view-model";
import { InstallationCompletionForm } from "./installation-completion-form";
import { InstallationDetails } from "./installation-details";
import { createStyles } from "./installations-view-styles";
import {
  canRescheduleInstallation,
  canRescheduleRecord,
  getClientName,
  getInstallationStatusLabel,
  getRecordStatus,
  getSource,
  getVehicleLabel,
  isInstallationPending,
  normalizeInstallationStatus,
} from "./installations-view-model";

const terminalStatuses = new Set(["completada", "cancelada"]);

export function InstallationSheets({
  completionError,
  completionNotes,
  completionRecord,
  isCompleting,
  isLoadingProducts,
  isUpdatingRecordId,
  onCancelCompletion,
  onCapturePhoto,
  onChangeNotes,
  onChangeQuantity,
  onCloseDetails,
  onCompleteInstallation,
  onDelete,
  onOpenCompletion,
  onRemovePhoto,
  onRequestCancellation,
  onReschedule,
  onSelectPhoto,
  onStatusUpdate,
  productQuantities,
  products,
  selectedRecord,
  warrantyPhoto,
}: {
  completionError: string | null;
  completionNotes: string;
  completionRecord: MobileModuleRecord | null;
  isCompleting: boolean;
  isLoadingProducts: boolean;
  isUpdatingRecordId: string | null;
  onCancelCompletion: () => void;
  onCapturePhoto?: () => void;
  onChangeNotes: (value: string) => void;
  onChangeQuantity: (productId: string, quantity: number) => void;
  onCloseDetails: () => void;
  onCompleteInstallation: () => Promise<void>;
  onDelete?: (record: MobileModuleRecord) => void;
  onOpenCompletion: (record: MobileModuleRecord) => void;
  onRemovePhoto: () => void;
  onRequestCancellation: (record: MobileModuleRecord) => void;
  onReschedule?: (record: MobileModuleRecord) => void;
  onSelectPhoto: () => void;
  onStatusUpdate: (
    record: MobileModuleRecord,
    status: MobileInstallationStatusUpdate["status"],
  ) => Promise<void>;
  productQuantities: Record<string, number>;
  products: MobileInstallationVehicleProduct[];
  selectedRecord: MobileModuleRecord | null;
  warrantyPhoto: ImagePickerAsset | null;
}) {
  const styles = useThemeStyles(createStyles);

  return (
    <>
      <AppFormSheet
        footer={
          selectedRecord ? (
            <View style={styles.detailActions}>
              <View style={styles.detailActionRow}>
                {isInstallationPending(getRecordStatus(selectedRecord)) ? (
                  <AppButton
                    disabled={isUpdatingRecordId === selectedRecord.id}
                    onPress={() =>
                      void onStatusUpdate(selectedRecord, "en-progreso")
                    }
                    style={styles.detailAction}
                  >
                    <Text style={styles.primaryButtonLabel}>Iniciar</Text>
                  </AppButton>
                ) : normalizeInstallationStatus(
                    getRecordStatus(selectedRecord),
                  ) === "en-progreso" ? (
                  <AppButton
                    disabled={isUpdatingRecordId === selectedRecord.id}
                    onPress={() => onOpenCompletion(selectedRecord)}
                    style={styles.detailAction}
                  >
                    <Text style={styles.primaryButtonLabel}>Finalizar</Text>
                  </AppButton>
                ) : null}
                {onReschedule && canRescheduleRecord(selectedRecord) ? (
                  <AppButton
                    onPress={() => {
                      onCloseDetails();
                      onReschedule(selectedRecord);
                    }}
                    style={styles.detailAction}
                    variant="secondary"
                  >
                    <Text style={styles.secondaryButtonLabel}>Reprogramar</Text>
                  </AppButton>
                ) : null}
                {!terminalStatuses.has(
                  normalizeInstallationStatus(getRecordStatus(selectedRecord)),
                ) ? (
                  <AppButton
                    disabled={isUpdatingRecordId === selectedRecord.id}
                    onPress={() => onRequestCancellation(selectedRecord)}
                    style={styles.detailAction}
                    variant="secondary"
                  >
                    <Text style={styles.deleteButtonLabel}>Cancelar</Text>
                  </AppButton>
                ) : null}
                {onDelete &&
                canRescheduleInstallation(getRecordStatus(selectedRecord)) ? (
                  <AppButton
                    onPress={() => {
                      onCloseDetails();
                      onDelete(selectedRecord);
                    }}
                    style={styles.detailAction}
                    variant="secondary"
                  >
                    <Text style={styles.deleteButtonLabel}>Eliminar</Text>
                  </AppButton>
                ) : null}
              </View>
              <AppButton
                onPress={onCloseDetails}
                style={styles.detailCloseAction}
              >
                <Text style={styles.primaryButtonLabel}>Cerrar</Text>
              </AppButton>
            </View>
          ) : null
        }
        onClose={onCloseDetails}
        subtitle={
          selectedRecord
            ? getInstallationStatusLabel(getRecordStatus(selectedRecord))
            : undefined
        }
        title={
          selectedRecord
            ? getClientName(getSource(selectedRecord))
            : "Detalle de instalación"
        }
        visible={Boolean(selectedRecord)}
      >
        {selectedRecord ? (
          <InstallationDetails record={selectedRecord} />
        ) : null}
      </AppFormSheet>

      <AppFormSheet
        closeDisabled={isCompleting}
        footer={
          <AppFormActions
            cancelDisabled={isCompleting}
            onCancel={onCancelCompletion}
            onSubmit={() => void onCompleteInstallation()}
            submitDisabled={isLoadingProducts}
            submitLabel={
              isCompleting ? "Finalizando…" : "Finalizar instalación"
            }
            submitting={isCompleting}
          />
        }
        onClose={onCancelCompletion}
        subtitle={
          completionRecord
            ? `${getClientName(getSource(completionRecord))} · ${getVehicleLabel(getSource(completionRecord))}`
            : undefined
        }
        title={
          completionRecord &&
          getSource(completionRecord).serviceType === "technical_visit"
            ? "Finalizar visita técnica"
            : "Finalizar instalación"
        }
        visible={Boolean(completionRecord)}
      >
        {completionRecord ? (
          <InstallationCompletionForm
            completionError={completionError}
            completionNotes={completionNotes}
            isLoadingProducts={isLoadingProducts}
            isTechnicalVisit={
              getSource(completionRecord).serviceType === "technical_visit"
            }
            onChangeNotes={onChangeNotes}
            onChoosePhoto={onSelectPhoto}
            onTakePhoto={onCapturePhoto}
            onChangeQuantity={onChangeQuantity}
            onRemovePhoto={onRemovePhoto}
            productQuantities={productQuantities}
            products={products}
            warrantyPhoto={warrantyPhoto}
          />
        ) : null}
      </AppFormSheet>
    </>
  );
}
