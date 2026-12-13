import { Text, View } from "react-native";
import type { MobileModuleRecord } from "./module-view-model";
import { useThemeStyles } from "../../theme-provider";
import { createStyles } from "./installations-view-styles";
import {
  formatDateTime,
  getDetailListItems,
  getInstallerNames,
  getScheduleDateTimeLabel,
  getServiceTypeLabel,
  getSource,
  getString,
  getVehicleLabel,
  type InstallationDetailItem,
} from "./installations-view-model";

export function InstallationDetails({
  record,
}: {
  record: MobileModuleRecord;
}) {
  const styles = useThemeStyles(createStyles);
  const source = getSource(record);
  const kits = getDetailListItems(source.kits);
  const usedProducts = getDetailListItems(source.usedProducts);
  const workRows: [string, string][] = [
    ["Trabajo por realizar", getString(source.workToDo)],
    [
      "Detalle del trabajo",
      getString(source.installationDetails ?? source.detalles),
    ],
    ["Descripción técnica", getString(source.technicalDescription)],
    ["Diagnóstico", getString(source.technicalDiagnosis)],
    ["Notas", getString(source.completionNotes ?? source.notes)],
    [
      "Cargo extra",
      source.extraChargesApplicable === true
        ? getString(source.extraChargesNote) || "Sí"
        : "No",
    ],
  ];
  const activityRows: [string, string][] = [
    ["Iniciada", formatDateTime(source.startedAt)],
    ["Finalizada", formatDateTime(source.completedAt)],
  ];

  return (
    <View style={styles.details}>
      <View style={styles.detailScheduleCard}>
        <Text style={styles.detailServiceType}>
          {getServiceTypeLabel(source.serviceType)}
        </Text>
        <Text style={styles.detailScheduleLabel}>Fecha y hora</Text>
        <Text selectable style={styles.detailSchedule}>
          {getScheduleDateTimeLabel(source)}
        </Text>
      </View>
      <DetailSection
        rows={[
          ["Teléfono", getString(source.clientPhone)],
          ["Documento", getString(source.clientCi)],
          ["Dirección", getString(source.clientAddress)],
        ]}
        title="Cliente"
      />
      <DetailSection
        rows={[
          ["Técnico", getInstallerNames(source)],
          ["Vehículo", getVehicleLabel(source)],
        ]}
        title="Asignación"
      />
      <DetailSection rows={workRows} title="Trabajo" />
      <View style={styles.detailSection}>
        <Text style={styles.detailSectionTitle}>Materiales</Text>
        {kits.length > 0 ? <DetailItemList items={kits} title="Kits" /> : null}
        <DetailItemList
          emptyMessage="Aún no se registran productos."
          items={usedProducts}
          title="Productos utilizados"
        />
      </View>
      <DetailSection rows={activityRows} title="Registro" />
    </View>
  );
}

function DetailSection({
  rows,
  title,
}: {
  rows: [string, string][];
  title: string;
}) {
  const styles = useThemeStyles(createStyles);
  const visibleRows = rows.filter(([, value]) => value);
  if (visibleRows.length === 0) return null;

  return (
    <View style={styles.detailSection}>
      <Text style={styles.detailSectionTitle}>{title}</Text>
      <View>
        {visibleRows.map(([label, value]) => (
          <View key={label} style={styles.detailRow}>
            <Text style={styles.detailLabel}>{label}</Text>
            <Text selectable style={styles.detailValue}>
              {value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function DetailItemList({
  items,
  title,
  emptyMessage,
}: {
  items: InstallationDetailItem[];
  title: string;
  emptyMessage?: string;
}) {
  const styles = useThemeStyles(createStyles);

  return (
    <View style={styles.detailItemGroup}>
      <Text style={styles.detailItemHeading}>{title}</Text>
      {items.length > 0 ? (
        <View>
          {items.map((item, index) => (
            <View
              key={item.id}
              style={[
                styles.detailItemRow,
                index === items.length - 1 && styles.detailItemRowLast,
              ]}
            >
              <View style={styles.detailItemCopy}>
                <Text selectable style={styles.detailItemName}>
                  {item.name}
                </Text>
                {item.code ? (
                  <Text style={styles.detailItemCode}>{item.code}</Text>
                ) : null}
              </View>
              {item.quantity ? (
                <Text style={styles.detailItemQuantity}>× {item.quantity}</Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : emptyMessage ? (
        <Text style={styles.detailEmptyList}>{emptyMessage}</Text>
      ) : null}
    </View>
  );
}
