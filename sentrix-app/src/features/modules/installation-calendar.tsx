import { Text, View, Pressable } from "react-native";
import { AppButton } from "../../components/app-button";
import { useTheme, useThemeStyles } from "../../theme-provider";
import { createStyles } from "./installations-view-styles";
import {
  capitalize,
  formatDate,
  getInstallationCalendarDays,
  getInstallationDateKey,
  type InstallationDisplayStatus,
} from "./installations-view-model";

export function InstallationStatusStats({
  stats,
}: {
  stats: Record<InstallationDisplayStatus, number>;
}) {
  const styles = useThemeStyles(createStyles);
  const { colors } = useTheme();

  return (
    <View style={styles.statsRow}>
      <StatusStat
        label="Pendientes"
        value={stats.pendiente + stats.programada + stats.sin_instalacion}
        color={colors.warning}
      />
      <StatusStat
        label="En curso"
        value={stats["en-progreso"]}
        color={colors.info}
      />
      <StatusStat
        label="Completadas"
        value={stats.completada}
        color={colors.accentInk}
      />
      <StatusStat
        label="Canceladas"
        value={stats.cancelada}
        color={colors.danger}
      />
    </View>
  );
}

export function InstallationCalendar({
  dateCounts,
  month,
  onNavigateMonth,
  onSelectDate,
  onToday,
  selectedDateKey,
  todayDateKey,
}: {
  dateCounts: Map<string, number>;
  month: Date;
  onNavigateMonth: (offset: 1 | -1) => void;
  onSelectDate: (date: Date) => void;
  onToday: () => void;
  selectedDateKey: string | null;
  todayDateKey: string | null;
}) {
  const styles = useThemeStyles(createStyles);
  const monthLabel = month.toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
  });
  const calendarDays = getInstallationCalendarDays(month);
  const calendarWeeks = Array.from(
    { length: calendarDays.length / 7 },
    (_, index) => calendarDays.slice(index * 7, (index + 1) * 7),
  );

  return (
    <View style={styles.calendarSection}>
      <View style={styles.calendarHeading}>
        <View style={styles.calendarHeadingCopy}>
          <Text style={styles.sectionTitle}>Calendario de instalaciones</Text>
        </View>
        <AppButton
          onPress={onToday}
          hitSlop={4}
          size="compact"
          style={styles.calendarControl}
          variant="secondary"
        >
          <Text style={styles.calendarControlLabel}>Hoy</Text>
        </AppButton>
      </View>
      <View style={styles.monthNavigation}>
        <AppButton
          hitSlop={4}
          onPress={() => onNavigateMonth(-1)}
          size="compact"
          style={styles.calendarControl}
          variant="secondary"
        >
          <Text style={styles.calendarControlLabel}>Anterior</Text>
        </AppButton>
        <Text accessibilityRole="header" style={styles.monthTitle}>
          {capitalize(monthLabel)}
        </Text>
        <AppButton
          hitSlop={4}
          onPress={() => onNavigateMonth(1)}
          size="compact"
          style={styles.calendarControl}
          variant="secondary"
        >
          <Text style={styles.calendarControlLabel}>Siguiente</Text>
        </AppButton>
      </View>
      <View style={styles.calendarGrid}>
        <View style={styles.weekdayRow}>
          {["L", "M", "X", "J", "V", "S", "D"].map((label, index) => (
            <Text key={`weekday-${index}`} style={styles.weekday}>
              {label}
            </Text>
          ))}
        </View>
        <View style={styles.calendarWeeks}>
          {calendarWeeks.map((week, weekIndex) => (
            <View key={`week-${weekIndex}`} style={styles.calendarWeek}>
              {week.map((date, dayIndex) => {
                if (!date)
                  return (
                    <View
                      key={`blank-${weekIndex}-${dayIndex}`}
                      style={styles.calendarDayEmpty}
                    />
                  );
                const key = getInstallationDateKey(date);
                const count = key ? (dateCounts.get(key) ?? 0) : 0;
                const selected = key === selectedDateKey;
                const isToday = key === todayDateKey;
                return (
                  <Pressable
                    accessibilityLabel={`${formatDate(date)}${count ? `, ${count} instalaciones` : ""}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    hitSlop={3}
                    key={key}
                    onPress={() => onSelectDate(date)}
                    style={[
                      styles.calendarDay,
                      selected && styles.calendarDaySelected,
                      isToday && !selected && styles.calendarDayToday,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calendarDayNumber,
                        selected && styles.calendarDayNumberSelected,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                    {count ? (
                      <View
                        style={[
                          styles.calendarCount,
                          selected && styles.calendarCountSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.calendarCountLabel,
                            selected && styles.calendarCountLabelSelected,
                          ]}
                        >
                          {count > 9 ? "9+" : count}
                        </Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

function StatusStat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  const styles = useThemeStyles(createStyles);
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text numberOfLines={1} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}
