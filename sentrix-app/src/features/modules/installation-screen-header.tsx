import { Text, View } from "react-native";
import { AppButton } from "../../components/app-button";
import { ScreenHeader } from "../../components/screen-header";
import { useThemeStyles } from "../../theme-provider";
import { createStyles } from "./installations-view-styles";
import { formatDate } from "./installations-view-model";

export function InstallationScreenHeader({
  description,
  onBackToCalendar,
  onCreate,
  selectedDate,
  title,
  dayRecordCount,
}: {
  description: string;
  onBackToCalendar: () => void;
  onCreate?: () => void;
  selectedDate: Date | null;
  title: string;
  dayRecordCount: number;
}) {
  const styles = useThemeStyles(createStyles);

  return (
    <>
      <ScreenHeader
        title={selectedDate ? "Instalaciones del día" : title}
        subtitle={
          selectedDate
            ? `${formatDate(selectedDate)} · ${dayRecordCount} ${dayRecordCount === 1 ? "instalación programada" : "instalaciones programadas"}`
            : description
        }
      />
      {selectedDate ? (
        <View style={styles.stickyActionBar}>
          <AppButton onPress={onBackToCalendar} style={styles.createButton}>
            <Text style={styles.primaryButtonLabel}>Volver al calendario</Text>
          </AppButton>
        </View>
      ) : onCreate ? (
        <View style={styles.stickyActionBar}>
          <AppButton onPress={onCreate} style={styles.createButton}>
            <Text style={styles.primaryButtonLabel}>Programar instalación</Text>
          </AppButton>
        </View>
      ) : null}
    </>
  );
}
