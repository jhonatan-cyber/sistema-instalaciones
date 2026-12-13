import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { RefreshControl } from "../../components/app-refresh-control";
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout";
import { InstallationScreenHeader } from "./installation-screen-header";
import { InstallationSheets } from "./installation-sheets";
import { InstallationRecordCard } from "./installation-record-card";
import {
  InstallationCalendar,
  InstallationStatusStats,
} from "./installation-calendar";
import { createStyles } from "./installations-view-styles";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useTheme, useThemeStyles } from "../../theme-provider";
import type { MobileInstallationStatusUpdate } from "../../lib/mobile-modules-api";
import type {
  MobileModuleDefinition,
  MobileModuleRecord,
} from "./module-view-model";
import { useMobileInstallationsView } from "./use-mobile-installations-view";

export function MobileInstallationsView({
  definition,
  records,
  isLoading,
  isRefreshing,
  error,
  onReload,
  onCreate,
  onReschedule,
  onDelete,
  onStatusUpdate,
  token,
}: {
  definition: MobileModuleDefinition;
  records: MobileModuleRecord[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  onReload: () => void;
  onCreate?: () => void;
  onReschedule?: (record: MobileModuleRecord) => void;
  onDelete?: (record: MobileModuleRecord) => void;
  onStatusUpdate: (
    record: MobileModuleRecord,
    update: MobileInstallationStatusUpdate,
  ) => Promise<void>;
  token: string | null;
}) {
  const { colors } = useTheme();
  const styles = useThemeStyles(createStyles);
  const insets = useSafeAreaInsets();
  const {
    captureWarrantyPhoto,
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
    selectWarrantyPhoto,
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
  } = useMobileInstallationsView({
    error,
    isLoading,
    onStatusUpdate,
    records,
    token,
  });

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: getAppTabBarContentPadding(insets.bottom) },
        ]}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onReload}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={selectedDate || onCreate ? [1] : undefined}
      >
        <InstallationScreenHeader
          dayRecordCount={dayRecords.length}
          description={definition.description}
          onBackToCalendar={() => setSelectedDateKey(null)}
          onCreate={onCreate}
          selectedDate={selectedDate}
          title={definition.title}
        />
        <View style={selectedDate ? styles.dayContent : styles.listHeader}>
          {selectedDate ? (
            <>
              <InstallationStatusStats stats={stats} />
              {error ? (
                <Text accessibilityRole="alert" style={styles.inlineError}>
                  {error}
                </Text>
              ) : null}
              {isLoading && records.length === 0 ? (
                <ActivityIndicator
                  color={colors.accent}
                  style={styles.initialLoading}
                />
              ) : null}
              {dayRecords.length === 0 && !isLoading ? (
                <View style={styles.emptyDay}>
                  <Text style={styles.emptyDayTitle}>No hay instalaciones</Text>
                  <Text style={styles.emptyDayCopy}>
                    No se encontraron instalaciones programadas para esta fecha.
                  </Text>
                </View>
              ) : null}
              <View style={styles.dayRecords}>
                {dayRecords.map((record) => (
                  <InstallationRecordCard
                    key={record.id}
                    onSelect={() => setSelectedRecord(record)}
                    record={record}
                  />
                ))}
              </View>
            </>
          ) : (
            <>
              <InstallationStatusStats stats={stats} />
              {error ? (
                <Text accessibilityRole="alert" style={styles.inlineError}>
                  {error}
                </Text>
              ) : null}
              {isLoading && records.length === 0 ? (
                <ActivityIndicator
                  color={colors.accent}
                  style={styles.initialLoading}
                />
              ) : null}

              <InstallationCalendar
                dateCounts={dateCounts}
                month={month}
                onNavigateMonth={navigateMonth}
                onSelectDate={selectCalendarDate}
                onToday={() => {
                  const now = new Date();
                  setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  selectCalendarDate(now);
                }}
                selectedDateKey={selectedDateKey}
                todayDateKey={todayDateKey}
              />
            </>
          )}
        </View>
      </ScrollView>

      <InstallationSheets
        completionError={completionError}
        completionNotes={completionNotes}
        completionRecord={completionRecord}
        isCompleting={isCompleting}
        isLoadingProducts={isLoadingProducts}
        isUpdatingRecordId={isUpdatingRecordId}
        onCancelCompletion={closeCompletion}
        onCapturePhoto={captureWarrantyPhoto}
        onChangeNotes={setCompletionNotes}
        onChangeQuantity={(productId, quantity) =>
          setProductQuantities((current) => ({
            ...current,
            [productId]: quantity,
          }))
        }
        onCloseDetails={() => setSelectedRecord(null)}
        onCompleteInstallation={completeInstallation}
        onDelete={onDelete}
        onOpenCompletion={openCompletion}
        onRemovePhoto={() => setWarrantyPhoto(null)}
        onRequestCancellation={requestCancellation}
        onReschedule={onReschedule}
        onSelectPhoto={() => void selectWarrantyPhoto()}
        onStatusUpdate={updateStatus}
        productQuantities={productQuantities}
        products={vehicleProducts}
        selectedRecord={selectedRecord}
        warrantyPhoto={warrantyPhoto}
      />
    </SafeAreaView>
  );
}
