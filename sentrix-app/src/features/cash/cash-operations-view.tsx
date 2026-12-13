import { useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";
import { RefreshControl } from "../../components/app-refresh-control";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { AppFab } from "../../components/app-fab";
import {
  AppFormActions,
  AppFormSheet,
} from "../../components/app-form-sheet.tsx";
import { AppIconButton } from "../../components/app-icon-button";
import { AppListCard } from "../../components/app-list-card";
import {
  AppScrollRevealGroup,
  AppScrollRevealItem,
  AppScrollRevealScrollView,
} from "../../components/app-scroll-reveal";
import { AppSearchInput } from "../../components/app-search-input";
import { AppSelect } from "../../components/app-select";
import { AppTextInput } from "../../components/app-text-input";
import { ScreenHeader } from "../../components/screen-header";
import { CashOperationsSkeleton } from "../../components/skeleton-loader";
import { getAppTabBarContentPadding } from "../../components/app-tab-bar-layout";
import { CashDateRangeSelector } from "./cash-date-range-selector";
import {
  cashAmount,
  getCashHistoryStats,
  getCashRecordIncome,
  getCashRecordListBalances,
  parseCashCountInput,
  parseCashWithdrawalAmount,
} from "./cash-record-view-model";
import { useTheme, useThemeStyles } from "../../theme-provider";
import type {
  MobileBranch,
  MobileCashClosurePreview,
  MobileCashRecord,
  MobileCashSale,
  MobileCashWithdrawalInput,
} from "../../types/mobile";

const currency = new Intl.NumberFormat("es-BO", {
  style: "currency",
  currency: "BOB",
  maximumFractionDigits: 2,
});

export function CashOperationsView({
  historyBranches,
  cashHistoryBranchId,
  openingBranches,
  openingBranchId,
  openingBranchError,
  isLoadingOpeningBranches,
  branchName,
  cashRecords,
  cashHistoryError,
  cashHistoryStartDate,
  cashHistoryEndDate,
  cashHistorySearch,
  cashError,
  cashNotice,
  isLoading,
  isRefreshing,
  isWorking,
  openingBalance,
  openingNotes,
  responsibleName,
  onOpeningBranchChange,
  onCashHistoryBranchChange,
  onCashHistorySearchChange,
  onOpeningNotesChange,
  onPrepareOpenCash,
  onCashHistoryDateRangeChange,
  onRefresh,
  onOpeningBalanceChange,
  onOpenCash,
  onCloseCash,
  onGetCashClosurePreview,
  onGetCashRecordSales,
  onDownloadCashReport,
  onCreateCashWithdrawal,
}: {
  historyBranches: MobileBranch[];
  cashHistoryBranchId: string | null;
  openingBranches: MobileBranch[];
  openingBranchId: string | null;
  openingBranchError: string | null;
  isLoadingOpeningBranches: boolean;
  branchName: string;
  cashRecords: MobileCashRecord[];
  cashHistoryError: string | null;
  cashHistoryStartDate: string | null;
  cashHistoryEndDate: string | null;
  cashHistorySearch: string;
  cashError: string | null;
  cashNotice: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isWorking: boolean;
  openingBalance: string;
  openingNotes: string;
  responsibleName: string;
  onOpeningBranchChange: (branchId: string) => void;
  onCashHistoryBranchChange: (branchId: string | null) => void;
  onCashHistorySearchChange: (search: string) => void;
  onOpeningNotesChange: (value: string) => void;
  onPrepareOpenCash: () => void;
  onCashHistoryDateRangeChange: (
    startDate: string | null,
    endDate: string | null,
  ) => void;
  onRefresh: () => void;
  onOpeningBalanceChange: (value: string) => void;
  onOpenCash: () => Promise<boolean>;
  onCloseCash: (
    cashRecord: MobileCashRecord,
    finalCashCount: number,
  ) => Promise<boolean>;
  onGetCashClosurePreview: (
    cashRecordId: string,
  ) => Promise<MobileCashClosurePreview>;
  onGetCashRecordSales: (cashRecordId: string) => Promise<MobileCashSale[]>;
  onDownloadCashReport: (cashRecord: MobileCashRecord) => Promise<void>;
  onCreateCashWithdrawal: (
    cashRecord: MobileCashRecord,
    input: Omit<MobileCashWithdrawalInput, "idempotencyKey">,
  ) => Promise<boolean>;
}) {
  const { colors } = useTheme();
  const styles = useThemeStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [expandedCashRecordId, setExpandedCashRecordId] = useState<
    string | null
  >(null);
  const [cashRecordSales, setCashRecordSales] = useState<
    Record<string, MobileCashSale[]>
  >({});
  const [cashSalesLoadingId, setCashSalesLoadingId] = useState<string | null>(
    null,
  );
  const [cashSalesError, setCashSalesError] = useState<{
    id: string;
    message: string;
  } | null>(null);
  const [reportDownloadingId, setReportDownloadingId] = useState<string | null>(
    null,
  );
  const [visibleCashRecordCount, setVisibleCashRecordCount] = useState(10);
  const canLoadMoreCashRecords = useRef(true);
  const [isOpenCashFormVisible, setIsOpenCashFormVisible] = useState(false);
  const [openingDateTime, setOpeningDateTime] = useState(getBoliviaDateTime);
  const [cashRecordToClose, setCashRecordToClose] =
    useState<MobileCashRecord | null>(null);
  const [expectedCash, setExpectedCash] = useState<number | null>(null);
  const [isLoadingExpectedCash, setIsLoadingExpectedCash] = useState(false);
  const [expectedCashError, setExpectedCashError] = useState<string | null>(
    null,
  );
  const cashClosurePreviewRequestId = useRef(0);
  const [cashRecordForWithdrawal, setCashRecordForWithdrawal] =
    useState<MobileCashRecord | null>(null);
  const [finalCashCount, setFinalCashCount] = useState("");
  const [withdrawalAmount, setWithdrawalAmount] = useState("");
  const [withdrawalReason, setWithdrawalReason] = useState("");
  const [withdrawalNotes, setWithdrawalNotes] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);

  function toggleCashRecordDetails(cashRecordId: string) {
    if (expandedCashRecordId === cashRecordId) {
      setExpandedCashRecordId(null);
      return;
    }
    setExpandedCashRecordId(cashRecordId);
    if (cashRecordSales[cashRecordId] || cashSalesLoadingId === cashRecordId)
      return;

    setCashSalesLoadingId(cashRecordId);
    setCashSalesError(null);
    void onGetCashRecordSales(cashRecordId)
      .then((sales) =>
        setCashRecordSales((current) => ({
          ...current,
          [cashRecordId]: sales,
        })),
      )
      .catch((error: unknown) =>
        setCashSalesError({
          id: cashRecordId,
          message:
            error instanceof Error
              ? error.message
              : "No se pudieron cargar las ventas de caja.",
        }),
      )
      .finally(() =>
        setCashSalesLoadingId((current) =>
          current === cashRecordId ? null : current,
        ),
      );
  }

  async function downloadCashReport(cashRecord: MobileCashRecord) {
    setReportDownloadingId(cashRecord.id);
    try {
      await onDownloadCashReport(cashRecord);
    } catch {
      return;
    } finally {
      setReportDownloadingId(null);
    }
  }

  const cashHistoryStats = useMemo(
    () => getCashHistoryStats(cashRecords),
    [cashRecords],
  );
  async function handleOpenCash() {
    const opened = await onOpenCash();
    if (opened) setIsOpenCashFormVisible(false);
  }

  function showCloseCashForm(record: MobileCashRecord) {
    setActionError(null);
    setFinalCashCount("");
    setExpectedCash(null);
    setExpectedCashError(null);
    setCashRecordToClose(record);

    const requestId = ++cashClosurePreviewRequestId.current;
    if (record.id.startsWith("offline:")) {
      setIsLoadingExpectedCash(false);
      setExpectedCashError(
        "El efectivo esperado estará disponible al sincronizar la caja.",
      );
      return;
    }

    setIsLoadingExpectedCash(true);
    void onGetCashClosurePreview(record.id)
      .then((preview) => {
        if (cashClosurePreviewRequestId.current !== requestId) return;
        if (!Number.isFinite(preview.expectedCash)) {
          throw new Error("El servidor devolvió un monto esperado inválido.");
        }
        setExpectedCash(preview.expectedCash);
      })
      .catch((error: unknown) => {
        if (cashClosurePreviewRequestId.current !== requestId) return;
        setExpectedCashError(
          error instanceof Error
            ? error.message
            : "No se pudo consultar el efectivo esperado.",
        );
      })
      .finally(() => {
        if (cashClosurePreviewRequestId.current === requestId)
          setIsLoadingExpectedCash(false);
      });
  }

  function hideCloseCashForm() {
    cashClosurePreviewRequestId.current += 1;
    setCashRecordToClose(null);
    setExpectedCash(null);
    setIsLoadingExpectedCash(false);
    setExpectedCashError(null);
  }

  async function handleCloseCash() {
    if (!cashRecordToClose) return;
    const finalCount = parseCashCountInput(finalCashCount);
    if (finalCount === null) {
      setActionError("Ingresa un conteo final válido.");
      return;
    }

    setActionError(null);
    if (await onCloseCash(cashRecordToClose, finalCount)) hideCloseCashForm();
  }

  function showCashWithdrawalForm(record: MobileCashRecord) {
    setActionError(null);
    setWithdrawalAmount("");
    setWithdrawalReason("");
    setWithdrawalNotes("");
    setCashRecordForWithdrawal(record);
  }

  async function handleCreateCashWithdrawal() {
    if (!cashRecordForWithdrawal) return;
    const amount = parseCashWithdrawalAmount(withdrawalAmount);
    if (amount === null) {
      setActionError("Ingresa un monto de retiro válido.");
      return;
    }
    if (!withdrawalReason.trim()) {
      setActionError("Ingresa el motivo del retiro.");
      return;
    }

    setActionError(null);
    const created = await onCreateCashWithdrawal(cashRecordForWithdrawal, {
      amount,
      reason: withdrawalReason.trim(),
      notes: withdrawalNotes.trim() || undefined,
    });
    if (created) setCashRecordForWithdrawal(null);
  }

  function handleCashHistoryScroll(
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const isNearBottom =
      contentOffset.y + layoutMeasurement.height >= contentSize.height - 180;

    if (!isNearBottom) {
      canLoadMoreCashRecords.current = true;
      return;
    }
    if (
      !canLoadMoreCashRecords.current ||
      visibleCashRecordCount >= cashRecords.length
    )
      return;

    canLoadMoreCashRecords.current = false;
    setVisibleCashRecordCount(
      Math.min(visibleCashRecordCount + 10, cashRecords.length),
    );
  }

  function showOpenCashForm() {
    setOpeningDateTime(getBoliviaDateTime());
    setIsOpenCashFormVisible(true);
    onPrepareOpenCash();
  }

  if (isLoading && cashRecords.length === 0) {
    return <CashOperationsSkeleton />;
  }

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppScrollRevealScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: getAppTabBarContentPadding(insets.bottom) },
        ]}
        refreshControl={
          <RefreshControl
            colors={[colors.accent]}
            onRefresh={onRefresh}
            refreshing={isRefreshing}
            tintColor={colors.accent}
          />
        }
        onScroll={handleCashHistoryScroll}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Caja"
          subtitle="Control de caja e historial de la sucursal."
        />
        <View style={styles.historyStats}>
          <View style={styles.historyStat}>
            <Text style={styles.historyStatLabel}>Ingresos</Text>
            <Text style={styles.historyStatValue}>
              {currency.format(cashHistoryStats.totalIncome)}
            </Text>
          </View>
          <View style={styles.historyStat}>
            <Text style={styles.historyStatLabel}>Egresos</Text>
            <Text style={styles.historyStatValue}>
              {currency.format(cashHistoryStats.totalExpenses)}
            </Text>
          </View>
          <View style={styles.historyStat}>
            <Text style={styles.historyStatLabel}>Balance neto</Text>
            <Text style={styles.historyStatValue}>
              {currency.format(
                cashHistoryStats.totalIncome - cashHistoryStats.totalExpenses,
              )}
            </Text>
          </View>
        </View>
        {cashError &&
        !isOpenCashFormVisible &&
        !cashRecordToClose &&
        !cashRecordForWithdrawal ? (
          <Text style={styles.error}>{cashError}</Text>
        ) : null}
        {cashNotice ? <Text style={styles.notice}>{cashNotice}</Text> : null}

        <View style={styles.historyFilters}>
          <AppSearchInput
            accessibilityLabel="Buscar por caja, sucursal o estado"
            onChangeText={(search) => {
              setExpandedCashRecordId(null);
              setVisibleCashRecordCount(10);
              canLoadMoreCashRecords.current = true;
              onCashHistorySearchChange(search);
            }}
            placeholder="Buscar caja, sucursal o estado"
            returnKeyType="search"
            value={cashHistorySearch}
          />
          {cashHistoryError ? (
            <Text style={styles.error}>{cashHistoryError}</Text>
          ) : null}
          <AppSelect
            accessibilityLabel="Filtrar historial por sucursal"
            centered
            labelAtStart
            label="Sucursal"
            onSelect={(value) => {
              setExpandedCashRecordId(null);
              setVisibleCashRecordCount(10);
              canLoadMoreCashRecords.current = true;
              onCashHistoryBranchChange(value === "all" ? null : value);
            }}
            options={[
              { value: "all", label: "Todas las sucursales" },
              ...historyBranches.map((branch) => ({
                value: branch.id,
                label: branch.name,
              })),
            ]}
            selectedValue={cashHistoryBranchId ?? "all"}
          />
          <CashDateRangeSelector
            centered
            endDate={cashHistoryEndDate}
            labelAtStart
            onChange={(startDate, endDate) => {
              setExpandedCashRecordId(null);
              setVisibleCashRecordCount(10);
              canLoadMoreCashRecords.current = true;
              onCashHistoryDateRangeChange(startDate, endDate);
            }}
            startDate={cashHistoryStartDate}
          />
        </View>

        {cashRecords.length === 0 && !cashHistoryError ? (
          <Text style={styles.loadingHint}>
            No hay registros con estos filtros.
          </Text>
        ) : null}
        <AppScrollRevealGroup style={styles.historyList}>
          {cashRecords.slice(0, visibleCashRecordCount).map((record, index) => {
            const isOpen = isOpenCashRecord(record);
            const isExpanded = expandedCashRecordId === record.id;
            const recordIncome = getCashRecordIncome(record);
            const { openingBalance, expectedBalance, closingBalance } =
              getCashRecordListBalances(record);

            return (
              <AppScrollRevealItem index={index} key={record.id}>
                <AppListCard style={styles.historyRecord}>
                  <View style={styles.historyRecordHeader}>
                    <View style={styles.historyRecordCopy}>
                      <Text style={styles.historyRecordTitle} numberOfLines={1}>
                        {record.cashCode
                          ? `Caja ${record.cashCode}`
                          : `Caja del ${formatCashDate(record.date)}`}
                      </Text>
                      <Text style={styles.historyRecordDate} numberOfLines={1}>
                        {record.branchName || branchName} ·{" "}
                        {formatCashDate(record.date)}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.historyStatus,
                        isOpen
                          ? styles.historyStatusOpen
                          : styles.historyStatusClosed,
                      ]}
                    >
                      {isOpen ? "Abierta" : "Cerrada"}
                    </Text>
                  </View>
                  <View style={styles.historyRecordTotals}>
                    <View style={styles.historyRecordTotal}>
                      <Text style={styles.historyDetailLabel}>
                        Saldo inicial
                      </Text>
                      <Text style={styles.historyDetailValue}>
                        {currency.format(openingBalance)}
                      </Text>
                    </View>
                    <View style={styles.historyRecordTotal}>
                      <Text style={styles.historyDetailLabel}>Ingresos</Text>
                      <Text style={styles.historyDetailValue}>
                        {currency.format(recordIncome)}
                      </Text>
                    </View>
                    <View style={styles.historyRecordTotal}>
                      <Text style={styles.historyDetailLabel}>Egresos</Text>
                      <Text style={styles.historyDetailValue}>
                        {currency.format(cashAmount(record.cashExpenses))}
                      </Text>
                    </View>
                    <View style={styles.historyRecordTotal}>
                      <Text style={styles.historyDetailLabel}>
                        {isOpen ? "Saldo esperado" : "Conteo final"}
                      </Text>
                      <Text style={styles.historyDetailValue}>
                        {currency.format(
                          isOpen ? expectedBalance : closingBalance,
                        )}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.historyRecordActions}>
                    <AppIconButton
                      accessibilityLabel={
                        isExpanded ? "Ocultar detalle" : "Ver detalle"
                      }
                      iconName={{
                        ios: isExpanded ? "eye.slash" : "eye",
                        android: isExpanded ? "visibility_off" : "visibility",
                        web: isExpanded ? "visibility_off" : "visibility",
                      }}
                      onPress={() => toggleCashRecordDetails(record.id)}
                      tone="purple"
                    />
                    {!isOpen ? (
                      <AppIconButton
                        accessibilityLabel="Descargar informe PDF de caja"
                        disabled={reportDownloadingId === record.id}
                        iconName={{
                          ios: "doc.text",
                          android: "picture_as_pdf",
                          web: "picture_as_pdf",
                        }}
                        onPress={() => void downloadCashReport(record)}
                        tone="accent"
                      />
                    ) : null}
                    {isOpen ? (
                      <>
                        <AppIconButton
                          accessibilityLabel="Cerrar caja"
                          disabled={isWorking}
                          iconName={{
                            ios: "lock.fill",
                            android: "lock",
                            web: "lock",
                          }}
                          onPress={() => showCloseCashForm(record)}
                          tone="warning"
                        />
                        <AppIconButton
                          accessibilityLabel="Retirar efectivo"
                          disabled={isWorking}
                          iconName={{
                            ios: "banknote",
                            android: "payments",
                            web: "payments",
                          }}
                          onPress={() => showCashWithdrawalForm(record)}
                          tone="danger"
                        />
                      </>
                    ) : null}
                  </View>
                  {isExpanded ? (
                    <View style={styles.historyDetails}>
                      <HistoryValue
                        label="Saldo inicial"
                        value={currency.format(openingBalance)}
                      />
                      <HistoryValue
                        label="Efectivo"
                        value={currency.format(cashAmount(record.cashIncome))}
                      />
                      <HistoryValue
                        label="QR"
                        value={currency.format(cashAmount(record.qrIncome))}
                      />
                      <HistoryValue
                        label="Tarjeta"
                        value={currency.format(cashAmount(record.cardIncome))}
                      />
                      <HistoryValue
                        label="Transferencia"
                        value={currency.format(
                          cashAmount(record.transferIncome),
                        )}
                      />
                      <HistoryValue
                        label="Egresos"
                        value={currency.format(cashAmount(record.cashExpenses))}
                      />
                      {!isOpen ? (
                        <>
                          <HistoryValue
                            label="Saldo esperado"
                            value={currency.format(expectedBalance)}
                          />
                          <HistoryValue
                            label="Diferencia"
                            value={currency.format(
                              closingBalance - expectedBalance,
                            )}
                          />
                        </>
                      ) : null}
                      {record.notes ? (
                        <Text style={styles.historyNote}>{record.notes}</Text>
                      ) : null}
                      <Text style={styles.historyDetailTitle}>
                        Ventas asociadas
                      </Text>
                      {cashSalesLoadingId === record.id ? (
                        <Text style={styles.loadingHint}>Cargando ventas…</Text>
                      ) : null}
                      {cashSalesError?.id === record.id ? (
                        <Text style={styles.error}>
                          {cashSalesError.message}
                        </Text>
                      ) : null}
                      {cashSalesLoadingId !== record.id &&
                      cashSalesError?.id !== record.id &&
                      cashRecordSales[record.id]?.length === 0 ? (
                        <Text style={styles.loadingHint}>
                          No hay ventas asociadas a esta caja.
                        </Text>
                      ) : null}
                      {cashRecordSales[record.id]?.map((sale) => (
                        <View key={sale.id} style={styles.cashSale}>
                          <HistoryValue
                            label={sale.clientName || "Venta sin cliente"}
                            value={currency.format(cashAmount(sale.total))}
                          />
                          <Text style={styles.cashSaleMeta}>
                            {sale.items.length} producto
                            {sale.items.length === 1 ? "" : "s"} ·{" "}
                            {sale.paymentMethod}
                          </Text>
                          {sale.items.map((item, index) => (
                            <Text
                              key={item.id ?? `${item.productId}-${index}`}
                              style={styles.cashSaleItem}
                            >
                              {item.quantity} ×{" "}
                              {item.productName ||
                                item.product?.name ||
                                "Producto"}
                            </Text>
                          ))}
                        </View>
                      ))}
                    </View>
                  ) : null}
                </AppListCard>
              </AppScrollRevealItem>
            );
          })}
        </AppScrollRevealGroup>
        {isLoading ? (
          <Text style={styles.loadingHint}>Actualizando información…</Text>
        ) : null}
      </AppScrollRevealScrollView>
      <AppFab accessibilityLabel="Nueva caja" onPress={showOpenCashForm} />
      <AppFormSheet
        closeDisabled={isWorking}
        footer={
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setIsOpenCashFormVisible(false)}
            onSubmit={() => void handleOpenCash()}
            submitDisabled={
              isLoadingOpeningBranches ||
              !openingBranchId ||
              !openingBranches.some((branch) => branch.id === openingBranchId)
            }
            submitting={isWorking}
            submittingLabel="Abriendo…"
            submitLabel="Abrir caja"
          />
        }
        onClose={() => setIsOpenCashFormVisible(false)}
        subtitle={
          openingBranches.find((branch) => branch.id === openingBranchId)
            ?.name || "Datos de apertura"
        }
        title="Nueva caja"
        visible={isOpenCashFormVisible}
      >
        <View style={styles.formFields}>
          <Text style={styles.cardBody}>
            Registra los datos para abrir una caja.
          </Text>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Fecha y hora</Text>
            <AppTextInput
              accessibilityLabel="Fecha y hora actuales"
              editable={false}
              value={`${openingDateTime.date} · ${openingDateTime.time}`}
              variant="subtle"
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Responsable</Text>
            <AppTextInput
              accessibilityLabel="Responsable"
              editable={false}
              value={responsibleName}
              variant="subtle"
            />
          </View>
          <View style={styles.formField}>
            {openingBranches.length ? (
              <>
                <Text style={styles.fieldLabel}>Sucursal</Text>
                <AppSelect
                  accessibilityLabel="Seleccionar sucursal sin caja abierta"
                  label="Sucursal"
                  onSelect={onOpeningBranchChange}
                  options={openingBranches.map((branch) => ({
                    value: branch.id,
                    label: branch.name,
                  }))}
                  selectedValue={openingBranchId}
                  showLabel={false}
                />
              </>
            ) : null}
            {isLoadingOpeningBranches ? (
              <Text style={styles.cardBody}>Verificando cajas abiertas…</Text>
            ) : null}
            {openingBranchError ? (
              <Text style={styles.error}>{openingBranchError}</Text>
            ) : null}
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Saldo inicial</Text>
            <AppTextInput
              accessibilityLabel="Saldo inicial de caja"
              keyboardType="decimal-pad"
              onChangeText={onOpeningBalanceChange}
              placeholder="Saldo inicial"
              variant="subtle"
              value={openingBalance}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Notas</Text>
            <AppTextInput
              accessibilityLabel="Notas de apertura"
              multiline
              numberOfLines={4}
              onChangeText={onOpeningNotesChange}
              placeholder="Notas"
              style={styles.notesInput}
              textAlignVertical="top"
              variant="subtle"
              value={openingNotes}
            />
          </View>
        </View>
        {cashError ? <Text style={styles.error}>{cashError}</Text> : null}
      </AppFormSheet>
      <AppFormSheet
        closeDisabled={isWorking}
        footer={
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={hideCloseCashForm}
            onSubmit={() => void handleCloseCash()}
            submitDisabled={!finalCashCount.trim() || isWorking}
            submitting={isWorking}
            submittingLabel="Cerrando…"
            submitLabel="Cerrar caja"
          />
        }
        onClose={hideCloseCashForm}
        subtitle={cashRecordToClose?.branchName || "Conteo final de efectivo"}
        title="Cerrar caja"
        visible={Boolean(cashRecordToClose)}
      >
        <View style={styles.formFields}>
          <Text style={styles.cardBody}>
            Ingresa el efectivo contado para cerrar la caja.
          </Text>
          <View style={styles.expectedCashCard}>
            <View style={styles.expectedCashCopy}>
              <Text style={styles.expectedCashLabel}>Efectivo esperado</Text>
              <Text style={styles.expectedCashHint}>
                Calculado con los movimientos registrados en caja.
              </Text>
            </View>
            <Text style={styles.expectedCashValue}>
              {isLoadingExpectedCash
                ? "Calculando…"
                : expectedCash === null
                  ? "No disponible"
                  : currency.format(expectedCash)}
            </Text>
          </View>
          {expectedCashError ? (
            <Text style={styles.error}>{expectedCashError}</Text>
          ) : null}
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Conteo final</Text>
            <AppTextInput
              accessibilityLabel="Conteo final de efectivo"
              keyboardType="decimal-pad"
              onChangeText={setFinalCashCount}
              placeholder="Monto contado"
              variant="subtle"
              value={finalCashCount}
            />
          </View>
          {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
          {cashError ? <Text style={styles.error}>{cashError}</Text> : null}
        </View>
      </AppFormSheet>
      <AppFormSheet
        closeDisabled={isWorking}
        footer={
          <AppFormActions
            cancelDisabled={isWorking}
            onCancel={() => setCashRecordForWithdrawal(null)}
            onSubmit={() => void handleCreateCashWithdrawal()}
            submitDisabled={
              !withdrawalAmount.trim() || !withdrawalReason.trim() || isWorking
            }
            submitting={isWorking}
            submittingLabel="Registrando…"
            submitLabel="Registrar retiro"
          />
        }
        onClose={() => setCashRecordForWithdrawal(null)}
        subtitle={
          cashRecordForWithdrawal?.branchName || "Movimiento de efectivo"
        }
        title="Retiro de efectivo"
        visible={Boolean(cashRecordForWithdrawal)}
      >
        <View style={styles.formFields}>
          <Text style={styles.cardBody}>
            El servidor validará el efectivo disponible antes de registrar el
            retiro.
          </Text>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Monto</Text>
            <AppTextInput
              accessibilityLabel="Monto del retiro"
              keyboardType="decimal-pad"
              onChangeText={setWithdrawalAmount}
              placeholder="Monto a retirar"
              variant="subtle"
              value={withdrawalAmount}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Motivo</Text>
            <AppTextInput
              accessibilityLabel="Motivo del retiro"
              onChangeText={setWithdrawalReason}
              placeholder="Motivo del retiro"
              variant="subtle"
              value={withdrawalReason}
            />
          </View>
          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Notas</Text>
            <AppTextInput
              accessibilityLabel="Notas del retiro"
              multiline
              numberOfLines={3}
              onChangeText={setWithdrawalNotes}
              placeholder="Notas (opcional)"
              style={styles.notesInput}
              textAlignVertical="top"
              variant="subtle"
              value={withdrawalNotes}
            />
          </View>
          {actionError ? <Text style={styles.error}>{actionError}</Text> : null}
          {cashError ? <Text style={styles.error}>{cashError}</Text> : null}
        </View>
      </AppFormSheet>
    </SafeAreaView>
  );
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { paddingHorizontal: 20 },
    card: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      gap: 12,
      padding: 16,
    },
    cardTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
    cardBody: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    balance: { color: colors.accentInk, fontSize: 23, fontWeight: "700" },
    primaryButtonLabel: {
      color: colors.accentText,
      fontSize: 12,
      fontWeight: "700",
    },
    error: { color: colors.danger, fontSize: 11, lineHeight: 17 },
    historyFilters: { gap: 14, marginBottom: 16 },
    historyStats: { flexDirection: "row", gap: 8, marginBottom: 16 },
    historyStat: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      flex: 1,
      gap: 4,
      padding: 10,
    },
    historyStatLabel: { color: colors.muted, fontSize: 10 },
    historyStatValue: { color: colors.text, fontSize: 13, fontWeight: "700" },
    historyList: { gap: 10 },
    historyRecord: { gap: 12, padding: 14 },
    historyRecordActions: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      justifyContent: "flex-start",
    },
    notice: {
      color: colors.accentInk,
      fontSize: 11,
      lineHeight: 17,
      marginBottom: 12,
    },
    historyRecordHeader: {
      alignItems: "flex-start",
      flexDirection: "row",
      gap: 8,
      justifyContent: "space-between",
    },
    historyRecordCopy: { flex: 1, gap: 4 },
    historyRecordTitle: { color: colors.text, fontSize: 12, fontWeight: "700" },
    historyRecordDate: { color: colors.muted, fontSize: 10 },
    historyStatus: {
      borderRadius: 999,
      fontSize: 9,
      overflow: "hidden",
      paddingHorizontal: 8,
      paddingVertical: 5,
    },
    historyStatusOpen: {
      backgroundColor: colors.accentSurface,
      color: colors.accentInk,
      fontWeight: "700",
    },
    historyStatusClosed: {
      backgroundColor: colors.background,
      color: colors.muted,
      fontWeight: "600",
    },
    historyRecordTotals: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    historyRecordTotal: { flexBasis: "45%", flexGrow: 1, gap: 4 },
    historyDetails: {
      borderTopColor: colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      gap: 8,
      paddingTop: 10,
    },
    historyDetailTitle: {
      color: colors.text,
      fontSize: 11,
      fontWeight: "700",
      marginTop: 8,
    },
    historyDetailLabel: { color: colors.muted, fontSize: 9 },
    historyDetailValue: { color: colors.text, fontSize: 10, fontWeight: "600" },
    historyNote: { color: colors.muted, fontSize: 10, lineHeight: 16 },
    cashSale: {
      borderTopColor: colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      gap: 5,
      paddingTop: 8,
    },
    cashSaleMeta: { color: colors.muted, fontSize: 9 },
    cashSaleItem: { color: colors.text, fontSize: 10, paddingLeft: 8 },
    loadingHint: {
      color: colors.muted,
      fontSize: 10,
      marginTop: 16,
      textAlign: "center",
    },
    formFields: { gap: 14 },
    formField: { gap: 7 },
    fieldLabel: { color: colors.text, fontSize: 12, fontWeight: "600" },
    expectedCashCard: {
      alignItems: "center",
      backgroundColor: colors.accentSurface,
      borderColor: colors.border,
      borderRadius: 14,
      borderWidth: 1,
      flexDirection: "row",
      gap: 12,
      justifyContent: "space-between",
      padding: 14,
    },
    expectedCashCopy: { flex: 1, gap: 4, minWidth: 0 },
    expectedCashLabel: { color: colors.text, fontSize: 12, fontWeight: "700" },
    expectedCashHint: { color: colors.muted, fontSize: 10, lineHeight: 15 },
    expectedCashValue: {
      color: colors.accentInk,
      fontSize: 16,
      fontWeight: "700",
      textAlign: "right",
    },
    notesInput: { height: 96, paddingTop: 12 },
  });
}

function isOpenCashRecord(record: MobileCashRecord) {
  return record.status === "open" || (!record.status && !record.closedAt);
}

function formatCashDate(value: string) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00`)
    : new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("es-BO", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function getBoliviaDateTime() {
  const now = new Date();
  const timeZone = "America/La_Paz";
  return {
    date: new Intl.DateTimeFormat("es-BO", {
      timeZone,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(now),
    time: new Intl.DateTimeFormat("es-BO", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(now),
  };
}

function HistoryValue({ label, value }: { label: string; value: string }) {
  const styles = useThemeStyles(createStyles);
  return (
    <View style={styles.historyRecordHeader}>
      <Text style={styles.historyDetailLabel}>{label}</Text>
      <Text style={styles.historyDetailValue}>{value}</Text>
    </View>
  );
}
