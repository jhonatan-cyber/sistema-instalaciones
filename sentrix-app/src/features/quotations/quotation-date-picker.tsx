import { useState } from "react"
import { Pressable, Text, View } from "react-native"
import { AppChevron } from "../../components/app-chevron"
import {
  AppFormActions,
  AppFormSheet,
} from "../../components/app-form-sheet.tsx"
import type { ThemeColors } from "../../theme"
import { isQuotationDateBeforeToday } from "./quotation-view-model"
import { formatDate, todayInBolivia } from "./quotation-view-utils"
import type { QuotationViewStyles } from "./quotation-view-styles"

export function QuotationDatePicker({
  colors,
  onChange,
  styles,
  value,
}: {
  colors: ThemeColors
  onChange: (value: string) => void
  styles: QuotationViewStyles
  value: string
}) {
  const [isCalendarVisible, setIsCalendarVisible] = useState(false)
  const [calendarMonth, setCalendarMonth] = useState(() =>
    parseCalendarDate(value || todayInBolivia()),
  )
  const [draftDate, setDraftDate] = useState(value)
  const today = todayInBolivia()
  const monthLabel = new Intl.DateTimeFormat("es-BO", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(
    new Date(
      Date.UTC(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1),
    ),
  )
  const calendarRows = getCalendarRows(calendarMonth)
  const isPreviousMonthDisabled =
    calendarDateKey(
      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1, 12),
    ).slice(0, 7) <= today.slice(0, 7)
  const weekdays = ["D", "L", "M", "M", "J", "V", "S"]

  function openPicker() {
    const selectableValue = isQuotationDateBeforeToday(value, today)
      ? ""
      : value
    setCalendarMonth(parseCalendarDate(selectableValue || today))
    setDraftDate(selectableValue)
    setIsCalendarVisible(true)
  }

  function applyDate() {
    if (!draftDate || isQuotationDateBeforeToday(draftDate)) return
    onChange(draftDate)
    setIsCalendarVisible(false)
  }

  return (
    <>
      <Pressable
        accessibilityLabel={`Seleccionar fecha de vigencia, ${value ? formatDate(value) : "sin seleccionar"}`}
        accessibilityRole="button"
        onPress={openPicker}
        style={styles.datePickerField}
      >
        <Text style={styles.datePickerFieldLabel}>Válida hasta *</Text>
        <Text numberOfLines={1} style={styles.datePickerFieldValue}>
          {value ? formatDate(value) : "Seleccionar fecha"}
        </Text>
      </Pressable>
      <AppFormSheet
        footer={
          <AppFormActions
            onCancel={() => setIsCalendarVisible(false)}
            onSubmit={applyDate}
            submitDisabled={
              !draftDate || isQuotationDateBeforeToday(draftDate, today)
            }
            submitLabel="Aplicar"
          />
        }
        onClose={() => setIsCalendarVisible(false)}
        subtitle="Selecciona la fecha de validez de la cotización."
        title="Fecha de vigencia"
        visible={isCalendarVisible}
      >
        <View style={styles.calendar}>
          <View style={styles.monthHeader}>
            <Pressable
              accessibilityLabel="Mes anterior"
              accessibilityState={{ disabled: isPreviousMonthDisabled }}
              accessibilityRole="button"
              disabled={isPreviousMonthDisabled}
              onPress={() =>
                setCalendarMonth(
                  (month) =>
                    new Date(month.getFullYear(), month.getMonth() - 1, 1),
                )
              }
              style={[
                styles.monthButton,
                isPreviousMonthDisabled && styles.monthButtonDisabled,
              ]}
            >
              <AppChevron direction="left" tintColor={colors.text} />
            </Pressable>
            <Text style={styles.monthLabel}>{monthLabel}</Text>
            <Pressable
              accessibilityLabel="Mes siguiente"
              accessibilityRole="button"
              onPress={() =>
                setCalendarMonth(
                  (month) =>
                    new Date(month.getFullYear(), month.getMonth() + 1, 1),
                )
              }
              style={styles.monthButton}
            >
              <AppChevron direction="right" tintColor={colors.text} />
            </Pressable>
          </View>
          <View style={styles.calendarRow}>
            {weekdays.map((weekday, index) => (
              <Text key={`${weekday}-${index}`} style={styles.weekday}>
                {weekday}
              </Text>
            ))}
          </View>
          {calendarRows.map((week, rowIndex) => (
            <View key={rowIndex} style={styles.calendarRow}>
              {week.map((day, columnIndex) => {
                if (!day)
                  return (
                    <View key={`empty-${columnIndex}`} style={styles.dayCell} />
                  )
                const date = new Date(
                  calendarMonth.getFullYear(),
                  calendarMonth.getMonth(),
                  day,
                  12,
                )
                const dateValue = calendarDateKey(date)
                const selected = dateValue === draftDate
                const disabled = isQuotationDateBeforeToday(dateValue, today)

                return (
                  <Pressable
                    accessibilityLabel={`${day} ${monthLabel}`}
                    accessibilityRole="button"
                    accessibilityState={{ disabled, selected }}
                    disabled={disabled}
                    key={dateValue}
                    onPress={() => setDraftDate(dateValue)}
                    style={[styles.dayCell, selected && styles.dayCellSelected]}
                  >
                    <Text
                      style={[
                        styles.dayLabel,
                        selected && styles.dayLabelSelected,
                        disabled && styles.dayLabelDisabled,
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          ))}
          <Text style={styles.calendarHint}>
            Elige el día hasta el que la cotización será válida.
          </Text>
        </View>
      </AppFormSheet>
    </>
  )
}

function calendarDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function parseCalendarDate(value: string) {
  const [year, month, day] = value.split("-").map(Number)
  return new Date(year, month - 1, day, 12)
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

  return Array.from({ length: cellCount / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7),
  )
}
