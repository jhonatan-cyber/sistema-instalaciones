import { useEffect, useMemo, useState } from "react";
import * as ImagePicker from "expo-image-picker";
import type { ImagePickerAsset } from "expo-image-picker";
import { Alert, Platform } from "react-native";
import { useAppToast } from "../../components/app-toast";
import { uploadMobileInstallationPhoto } from "../../lib/mobile-api";
import {
  getMobileInstallationVehicleProducts,
  type MobileInstallationStatusUpdate,
  type MobileInstallationVehicleProduct,
} from "../../lib/mobile-modules-api";
import type { MobileModuleRecord } from "./module-view-model";
import {
  getInstallationDateKey,
  formatDate,
  getSource,
  parseDateKey,
} from "./installations-view-model";
import {
  buildMobileUsedProducts,
  getAvailableVehicleProducts,
  getMobileInstallationClientName,
  getMobileInstallationCompletionError,
  getMobileInstallationDateCounts,
  getMobileInstallationStatusStats,
  getMobileInstallationsForDate,
} from "./mobile-installations-view-model";

type InstallationActionStatus = MobileInstallationStatusUpdate["status"];

export function useMobileInstallationsView({
  error,
  isLoading,
  onStatusUpdate,
  records,
  token,
}: {
  error: string | null;
  isLoading: boolean;
  onStatusUpdate: (
    record: MobileModuleRecord,
    update: MobileInstallationStatusUpdate,
  ) => Promise<void>;
  records: MobileModuleRecord[];
  token: string | null;
}) {
  const { showToast } = useAppToast();
  const [todayDateKey] = useState(() => getInstallationDateKey(new Date()));
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [selectedRecord, setSelectedRecord] =
    useState<MobileModuleRecord | null>(null);
  const [completionRecord, setCompletionRecord] =
    useState<MobileModuleRecord | null>(null);
  const [vehicleProducts, setVehicleProducts] = useState<
    MobileInstallationVehicleProduct[]
  >([]);
  const [productQuantities, setProductQuantities] = useState<
    Record<string, number>
  >({});
  const [completionNotes, setCompletionNotes] = useState("");
  const [warrantyPhoto, setWarrantyPhoto] = useState<ImagePickerAsset | null>(
    null,
  );
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [isUpdatingRecordId, setIsUpdatingRecordId] = useState<string | null>(
    null,
  );
  const [completionError, setCompletionError] = useState<string | null>(null);

  const dateCounts = useMemo(() => getMobileInstallationDateCounts(records), [records]);
  const dayRecords = useMemo(
    () => getMobileInstallationsForDate(records, selectedDateKey),
    [records, selectedDateKey],
  );
  const stats = useMemo(
    () => getMobileInstallationStatusStats(dayRecords),
    [dayRecords],
  );

  function openCompletion(record: MobileModuleRecord) {
    setSelectedRecord(null);
    setVehicleProducts([]);
    setProductQuantities({});
    setCompletionNotes("");
    setWarrantyPhoto(null);
    setCompletionError(null);
    setIsLoadingProducts(Boolean(token && record.recordId));
    if (!token || !record.recordId) {
      setCompletionError(
        "Inicia sesión nuevamente para consultar los productos del vehículo.",
      );
    }
    setCompletionRecord(record);
  }

  function closeCompletion() {
    setCompletionRecord(null);
    setIsLoadingProducts(false);
  }

  useEffect(() => {
    let active = true;
    const installationId = completionRecord?.recordId;
    if (!completionRecord || !token || !installationId) return;

    void getMobileInstallationVehicleProducts(token, installationId)
      .then((products) => {
        if (active) {
          setVehicleProducts(getAvailableVehicleProducts(products));
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setCompletionError(
            loadError instanceof Error
              ? loadError.message
              : "No se pudieron cargar los productos del vehículo.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingProducts(false);
      });

    return () => {
      active = false;
    };
  }, [completionRecord, token]);

  function navigateMonth(direction: -1 | 1) {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + direction, 1),
    );
  }

  function selectCalendarDate(date: Date) {
    const key = getInstallationDateKey(date);
    if (!key) return;
    if (!dateCounts.has(key)) {
      if (isLoading) return;
      if (error) {
        showToast(
          "No se pudo consultar la agenda. Intenta actualizarla.",
          "error",
        );
        return;
      }
      showToast(
        `No hay instalaciones ni visitas técnicas programadas para el ${formatDate(date)}.`,
      );
      return;
    }
    setSelectedDateKey(key);
  }

  async function updateStatus(
    record: MobileModuleRecord,
    status: InstallationActionStatus,
  ) {
    if (!record.recordId) return;
    setIsUpdatingRecordId(record.id);
    try {
      await onStatusUpdate(record, { status });
      setSelectedRecord(null);
    } catch {
      return;
    } finally {
      setIsUpdatingRecordId(null);
    }
  }

  function requestCancellation(record: MobileModuleRecord) {
    Alert.alert(
      "Cancelar instalación",
      `¿Quieres cancelar la instalación de ${getMobileInstallationClientName(record)}?`,
      [
        { text: "Volver", style: "cancel" },
        {
          text: "Cancelar instalación",
          style: "destructive",
          onPress: () => void updateStatus(record, "cancelada"),
        },
      ],
    );
  }

  async function selectWarrantyPhoto() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });
      if (result.canceled) return;
      setEvidencePhoto(result.assets[0]);
    } catch (pickerError) {
      setCompletionError(
        pickerError instanceof Error
          ? pickerError.message
          : "No se pudo seleccionar la foto.",
      );
    }
  }

  async function captureWarrantyPhoto() {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setCompletionError(
          "Concede permiso para usar la cámara y tomar evidencia.",
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        quality: 0.85,
      });
      if (result.canceled) return;
      setEvidencePhoto(result.assets[0]);
    } catch (pickerError) {
      setCompletionError(
        pickerError instanceof Error
          ? pickerError.message
          : "No se pudo tomar la foto.",
      );
    }
  }

  function setEvidencePhoto(asset?: ImagePickerAsset) {
    if (!asset) return;
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      setCompletionError("La foto debe pesar menos de 5 MB.");
      return;
    }
    setWarrantyPhoto(asset);
    setCompletionError(null);
  }

  async function completeInstallation() {
    if (!completionRecord || !completionRecord.recordId) return;
    const source = getSource(completionRecord);
    const isTechnicalVisit = source.serviceType === "technical_visit";
    const usedProducts = buildMobileUsedProducts(vehicleProducts, productQuantities);
    const completionValidationError = getMobileInstallationCompletionError({
      record: completionRecord,
      usedProductCount: usedProducts.length,
      notes: completionNotes,
      hasToken: Boolean(token),
    });
    if (completionValidationError) {
      setCompletionError(completionValidationError);
      return;
    }
    if (!token) return;

    setIsCompleting(true);
    setCompletionError(null);
    try {
      let warrantyPhotoUrl: string | undefined;
      if (warrantyPhoto) {
        const formData = new FormData();
        const fileName =
          warrantyPhoto.fileName ||
          `installation-${completionRecord.recordId}.jpg`;
        if (warrantyPhoto.file) {
          formData.append("file", warrantyPhoto.file, fileName);
        } else if (Platform.OS === "web") {
          const image = await (await fetch(warrantyPhoto.uri)).blob();
          formData.append("file", image, fileName);
        } else {
          formData.append("file", {
            uri: warrantyPhoto.uri,
            name: fileName,
            type: warrantyPhoto.mimeType || "image/jpeg",
          } as unknown as Blob);
        }
        formData.append("installationId", completionRecord.recordId);
        formData.append(
          "clientName",
          getMobileInstallationClientName(completionRecord),
        );
        formData.append(
          "type",
          isTechnicalVisit ? "visita-tecnica" : "garantia-instalacion",
        );
        warrantyPhotoUrl = (
          await uploadMobileInstallationPhoto(token, formData)
        ).url;
      }

      await onStatusUpdate(completionRecord, {
        status: "completada",
        completedAt: new Date().toISOString(),
        notes: completionNotes.trim(),
        usedProducts,
        ...(warrantyPhotoUrl ? { warrantyPhotoUrl } : {}),
      });
      setCompletionRecord(null);
      setSelectedRecord(null);
    } catch (saveError) {
      setCompletionError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo finalizar la instalación.",
      );
    } finally {
      setIsCompleting(false);
    }
  }

  const selectedDate = selectedDateKey ? parseDateKey(selectedDateKey) : null;

  return {
    closeCompletion,
    completeInstallation,
    completionError,
    completionNotes,
    completionRecord,
    dateCounts,
    dayRecords,
    isCompleting,
    isLoadingProducts,
    isUpdatingRecordId,
    month,
    navigateMonth,
    openCompletion,
    productQuantities,
    requestCancellation,
    selectCalendarDate,
    selectedDate,
    selectedDateKey,
    selectedRecord,
    setCompletionNotes,
    setMonth,
    setProductQuantities,
    setSelectedDateKey,
    setSelectedRecord,
    setWarrantyPhoto,
    stats,
    todayDateKey,
    updateStatus,
    vehicleProducts,
    warrantyPhoto,
    captureWarrantyPhoto,
    selectWarrantyPhoto,
  };
}
