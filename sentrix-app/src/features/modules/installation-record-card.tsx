import { Pressable, Text, View } from "react-native";
import type { MobileModuleRecord } from "./module-view-model";
import { useTheme, useThemeStyles } from "../../theme-provider";
import { createStyles } from "./installations-view-styles";
import {
  getClientName,
  getInstallationStatusLabel,
  getInstallerNames,
  getRecordStatus,
  getScheduleLabel,
  getServiceTypeLabel,
  getSource,
  getString,
  normalizeInstallationStatus,
} from "./installations-view-model";

export function InstallationRecordCard({
  record,
  onSelect,
}: {
  record: MobileModuleRecord;
  onSelect: () => void;
}) {
  const styles = useThemeStyles(createStyles);
  const { colors } = useTheme();
  const source = getSource(record);
  const status = normalizeInstallationStatus(getRecordStatus(record));
  const statusColor =
    status === "cancelada"
      ? colors.danger
      : status === "completada"
        ? colors.accentInk
        : status === "en-progreso"
          ? colors.info
          : colors.warning;
  const recordReference = record.recordId ?? record.id;
  const address = getString(source.clientAddress);
  const workToDo = getString(source.workToDo);

  return (
    <Pressable
      accessibilityHint="Abre el detalle de la instalación"
      accessibilityLabel={`${getClientName(source)}, ${getInstallationStatusLabel(status)}, ${getScheduleLabel(source)}`}
      accessibilityRole="button"
      onPress={onSelect}
      style={styles.recordCard}
    >
      <View style={styles.recordMain}>
        <View style={styles.recordHeading}>
          <View style={styles.recordTitleGroup}>
            <Text numberOfLines={1} style={styles.recordTitle}>
              {getClientName(source)}
            </Text>
            <Text style={styles.recordReference}>
              #{recordReference.slice(-6).toUpperCase()} ·{" "}
              {getServiceTypeLabel(source.serviceType)}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              {
                borderColor: statusColor,
                backgroundColor: colors.accentSurface,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.statusBadgeLabel, { color: statusColor }]}
            >
              {getInstallationStatusLabel(status)}
            </Text>
          </View>
        </View>
        <View style={styles.recordInfoGrid}>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Teléfono</Text>
            <Text numberOfLines={1} style={styles.infoValue}>
              {getString(source.clientPhone) || "Sin teléfono"}
            </Text>
          </View>
          <View style={styles.infoCell}>
            <Text style={styles.infoLabel}>Técnico</Text>
            <Text numberOfLines={1} style={styles.infoValue}>
              {getInstallerNames(source)}
            </Text>
          </View>
          <View style={[styles.infoCell, styles.infoCellFull]}>
            <Text style={styles.infoLabel}>Horario</Text>
            <Text style={styles.infoValue}>{getScheduleLabel(source)}</Text>
          </View>
          {address ? (
            <View style={[styles.infoCell, styles.infoCellFull]}>
              <Text style={styles.infoLabel}>Dirección</Text>
              <Text numberOfLines={2} style={styles.infoValue}>
                {address}
              </Text>
            </View>
          ) : null}
        </View>
        {workToDo ? (
          <View style={styles.workSummary}>
            <Text style={styles.infoLabel}>Trabajo por realizar</Text>
            <Text numberOfLines={3} style={styles.workSummaryText}>
              {workToDo}
            </Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
