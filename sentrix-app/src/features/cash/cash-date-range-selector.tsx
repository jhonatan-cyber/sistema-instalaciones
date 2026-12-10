import { useState } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { AppFormActions, AppFormSheet } from "../../components/app-form-sheet.tsx"
import { AppChevron } from "../../components/app-chevron"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { getNextCashDateRangeSelection } from "./cash-date-range"

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function parseDateKey(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day, 12)
}

function formatDate(value: string | null) {
  if (!value) return "Seleccionar"
  return new Intl.DateTimeFormat("es-BO", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T12:00:00Z`))
}

function todayDateKey() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/La_Paz" }).format(new Date())
}

function getCalendarRows(month: Date) {
  const year = month.getFullYear()
  const monthIndex = month.getMonth()
  const firstDay = new Date(year, monthIndex, 1).getDay()
  const dayCount = new Date(year, monthIndex + 1, 0).getDate()
  const cellCount = Math.ceil((firstDay + dayCount) / 7) * 7
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDay + 1
    return day > 0 && day <= dayCount ? day : null
  })

  return Array.from({ length: cellCount / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7))
}

export function CashDateRangeSelector({
  centered = false,
  inlineLabel = false,
  labelAtStart = false,
  showLabel = true,
  startDate,
  endDate,
  onChange,
}: {
  centered?: boolean
  inlineLabel?: boolean
  labelAtStart?: boolean
  showLabel?: boolean
  startDate: string | null
  endDate: string | null
  onChange: (startDate: string | null, endDate: string | null) => void
}) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const [isCalendarVisible, setIsCalendarVisible] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() => parseDateKey(todayDateKey()))
  const [draftStartDate, setDraftStartDate] = useState<string | null>(null)
  const [draftEndDate, setDraftEndDate] = useState<string | null>(null)

  function openPicker() {
    const initialDate = startDate ? parseDateKey(startDate) : parseDateKey(todayDateKey())
    setCalendarMonth(initialDate)
    setDraftStartDate(startDate)
    setDraftEndDate(endDate)
    setIsCalendarVisible(true)
  }

  function selectDate(value: string) {
    const nextRange = getNextCashDateRangeSelection(draftStartDate, draftEndDate, value)
    setDraftStartDate(nextRange.startDate)
    setDraftEndDate(nextRange.endDate)
  }

  function applyDate() {
    if (!draftStartDate) return

    onChange(draftStartDate, draftEndDate ?? draftStartDate)
    setIsCalendarVisible(false)
  }

  const monthLabel = new Intl.DateTimeFormat("es-BO", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)))
  const calendarRows = getCalendarRows(calendarMonth)
  const weekdays = ["D", "L", "M", "M", "J", "V", "S"]

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityLabel={`Seleccionar rango de fechas, ${formatDate(startDate)} a ${formatDate(endDate)}`}
        accessibilityRole="button"
        onPress={openPicker}
        style={[styles.dateField, centered && styles.dateFieldCentered, !showLabel && styles.dateFieldWithoutLabel]}
      >
        {inlineLabel ? (
          <View style={[styles.dateFieldCopyInline, centered && styles.dateFieldCopyInlineCentered]}>
            {showLabel ? <Text style={styles.fieldLabel}>Rango de fechas</Text> : null}
            <Text numberOfLines={1} style={styles.fieldValueInline}>
              {startDate && endDate ? `${formatDate(startDate)} – ${formatDate(endDate)}` : "Seleccionar rango"}
            </Text>
          </View>
        ) : (
          <>
            {showLabel ? <Text style={[styles.fieldLabel, labelAtStart && styles.fieldLabelAtStart, centered && !labelAtStart && styles.centeredText]}>Rango de fechas</Text> : null}
            <Text numberOfLines={1} style={[styles.fieldValue, centered && styles.fieldValueCentered]}>
              {startDate && endDate ? `${formatDate(startDate)} – ${formatDate(endDate)}` : "Seleccionar rango"}
            </Text>
          </>
        )}
      </Pressable>
      {startDate || endDate ? (
        <Pressable accessibilityRole="button" onPress={() => onChange(null, null)} style={[styles.clearButton, centered && styles.clearButtonCentered]}>
          <Text style={styles.clearLabel}>Limpiar fechas</Text>
        </Pressable>
      ) : null}
      <AppFormSheet
        footer={(
          <AppFormActions
            onCancel={() => setIsCalendarVisible(false)}
            onSubmit={applyDate}
            submitDisabled={!draftStartDate}
            submitLabel="Aplicar"
          />
        )}
        onClose={() => setIsCalendarVisible(false)}
        subtitle={draftStartDate && !draftEndDate ? "Selecciona la fecha final del rango." : "Selecciona la fecha de inicio del rango."}
        title="Rango de fechas"
        visible={isCalendarVisible}
      >
        <View style={styles.calendar}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="Mes anterior"
              accessibilityRole="button"
              onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              style={styles.monthButton}
            >
              <AppChevron direction="left" tintColor={colors.text} />
            </Pressable>
            <Text style={styles.monthLabel}>{monthLabel}</Text>
            <Pressable
              accessibilityLabel="Mes siguiente"
              accessibilityRole="button"
              onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              style={styles.monthButton}
            >
              <AppChevron direction="right" tintColor={colors.text} />
            </Pressable>
          </View>
          <View style={styles.calendarRow}>
            {weekdays.map((weekday, index) => (
              <Text key={`${weekday}-${index}`} style={styles.weekday}>{weekday}</Text>
            ))}
          </View>
          {calendarRows.map((week, rowIndex) => (
            <View key={rowIndex} style={styles.calendarRow}>
              {week.map((day, columnIndex) => {
                if (!day) return <View key={`empty-${columnIndex}`} style={styles.dayCell} />
                const value = dateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day, 12))
                const selected = value === draftStartDate || value === draftEndDate
                const inRange = Boolean(draftStartDate && draftEndDate && value > draftStartDate && value < draftEndDate)

                return (
                  <Pressable
                    accessibilityLabel={`${day} ${monthLabel}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    key={value}
                    onPress={() => selectDate(value)}
                    style={[styles.dayCell, inRange && styles.dayCellInRange, selected && styles.dayCellSelected]}
                  >
                    <Text style={[styles.dayLabel, selected && styles.dayLabelSelected]}>
                      {day}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          ))}
          <Text style={styles.calendarHint}>Elige una fecha de inicio y otra de fin. Si seleccionas solo una, se aplicará ese día.</Text>
        </View>
      </AppFormSheet>
    </View>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    container: { gap: 8 },
    dateField: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 9999, borderWidth: 1, flex: 1, gap: 5, paddingHorizontal: 12, paddingVertical: 10 },
    dateFieldCentered: { alignItems: "center" },
    dateFieldCopyInline: { alignItems: "center", flexDirection: "row", gap: 6, minWidth: 0 },
    dateFieldCopyInlineCentered: { justifyContent: "center" },
    dateFieldWithoutLabel: { justifyContent: "center", minHeight: 54 },
    fieldLabel: { color: colors.muted, fontSize: 10, fontWeight: "600" },
    fieldLabelAtStart: { alignSelf: "flex-start" },
    fieldValue: { color: colors.text, fontSize: 12, fontWeight: "600" },
    fieldValueCentered: { textAlign: "center", width: "100%" },
    fieldValueInline: { color: colors.text, flexShrink: 1, fontSize: 12, fontWeight: "600", minWidth: 0 },
    centeredText: { textAlign: "center" },
    clearButton: { alignSelf: "flex-start", paddingVertical: 3 },
    clearButtonCentered: { alignSelf: "center" },
    clearLabel: { color: colors.accentInk, fontSize: 11, fontWeight: "600" },
    calendar: { gap: 10 },
    monthHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
    monthButton: { alignItems: "center", borderColor: colors.border, borderRadius: 10, borderWidth: 1, height: 38, justifyContent: "center", width: 42 },
    monthLabel: { color: colors.text, fontSize: 14, fontWeight: "700", textTransform: "capitalize" },
    calendarRow: { flexDirection: "row", gap: 4 },
    weekday: { color: colors.muted, flex: 1, fontSize: 11, fontWeight: "600", textAlign: "center" },
    dayCell: { alignItems: "center", aspectRatio: 1, flex: 1, justifyContent: "center" },
    dayCellInRange: { backgroundColor: colors.border },
    dayCellSelected: { backgroundColor: colors.accent, borderRadius: 999 },
    dayLabel: { color: colors.text, fontSize: 12 },
    dayLabelSelected: { color: colors.accentText, fontWeight: "700" },
    calendarHint: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  })
}