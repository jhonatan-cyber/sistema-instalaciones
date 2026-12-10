import { Switch, Text, View } from "react-native"
import { AppButton } from "../../components/app-button"
import { AppIconButton } from "../../components/app-icon-button"
import { AppListCard } from "../../components/app-list-card"
import { AppTextInput } from "../../components/app-text-input"
import type { MobileQuotation } from "../../types/mobile"
import type { ThemeColors } from "../../theme"
import type { QuotationDraft, QuotationItemDraft } from "./quotation-form-model"
import { parseNumber } from "./quotation-form-model"
import type { QuotationViewStyles } from "./quotation-view-styles"
import { formatCurrency } from "./quotation-view-utils"
import { sanitizeQuotationNumberInput } from "./quotation-view-model"

export function QuotationFormProductsStep({
  colors,
  draft,
  editingQuotation,
  onAddItem,
  onOpenProductPicker,
  onRemoveItem,
  onToggleManualItem,
  onUpdateItem,
  styles,
}: {
  colors: ThemeColors
  draft: QuotationDraft
  editingQuotation: MobileQuotation | null
  onAddItem: () => void
  onOpenProductPicker: (index: number) => void
  onRemoveItem: (index: number) => void
  onToggleManualItem: (index: number, isManual: boolean) => void
  onUpdateItem: (index: number, patch: Partial<QuotationItemDraft>) => void
  styles: QuotationViewStyles
}) {
  return (
    <>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Productos</Text>
        <Text style={styles.sectionHint}>
          Agrega productos del catálogo o conceptos manuales.
        </Text>
      </View>
      {draft.items.map((item, index) => (
        <AppListCard
          key={`${editingQuotation?.id ?? "new"}-${index}`}
          style={styles.itemDraftCard}
        >
          <View style={styles.itemDraftHeader}>
            <Text style={styles.itemDraftTitle}>Producto {index + 1}</Text>
            <AppIconButton
              accessibilityLabel={`Quitar producto ${index + 1}`}
              disabled={draft.items.length === 1}
              iconName={{ ios: "trash", android: "delete", web: "delete" }}
              onPress={() => onRemoveItem(index)}
              danger
              style={{ borderWidth: 0 }}
            />
          </View>
          <View style={styles.formField}>
            <View style={styles.clientModeRow}>
              <View style={styles.clientModeCopy}>
                <Text style={styles.fieldLabel}>
                  {item.isManual ? "Ingreso manual" : "Producto del inventario"}
                </Text>
              </View>
              <Switch
                accessibilityLabel={`Ingresar el producto ${index + 1} manualmente, sin registrarlo en el inventario`}
                ios_backgroundColor={colors.border}
                onValueChange={(isManual) =>
                  onToggleManualItem(index, isManual)
                }
                trackColor={{ false: colors.border, true: colors.accent }}
                value={item.isManual}
              />
            </View>
          </View>
          {item.isManual ? (
            <AppTextInput
              accessibilityLabel={`Nombre del producto ${index + 1}`}
              autoCapitalize="sentences"
              onChangeText={(productName) =>
                onUpdateItem(index, { productName })
              }
              placeholder="Nombre del producto o servicio"
              value={item.productName}
            />
          ) : (
            <View style={styles.formField}>
              <AppButton
                accessibilityLabel={`${item.productId ? "Cambiar" : "Seleccionar"} producto del inventario para el producto ${index + 1}`}
                onPress={() => onOpenProductPicker(index)}
                variant="secondary"
              >
                <Text style={styles.secondaryButtonLabel}>
                  {item.productId
                    ? item.productName || "Cambiar producto"
                    : "Seleccionar producto del inventario"}
                </Text>
              </AppButton>
            </View>
          )}
          <View style={styles.itemNumericRow}>
            <View style={styles.formFieldHalf}>
              <Text style={styles.fieldLabel}>Cantidad</Text>
              <AppTextInput
                accessibilityLabel={`Cantidad del producto ${index + 1}`}
                keyboardType="number-pad"
                onChangeText={(quantity) =>
                  onUpdateItem(index, {
                    quantity: sanitizeQuotationNumberInput(quantity),
                  })
                }
                placeholder="1"
                value={item.quantity}
              />
            </View>
            <View style={styles.formFieldHalf}>
              <Text style={styles.fieldLabel}>Precio unitario</Text>
              <AppTextInput
                accessibilityLabel={`Precio del producto ${index + 1}`}
                keyboardType="decimal-pad"
                onChangeText={(price) =>
                  onUpdateItem(index, {
                    price: sanitizeQuotationNumberInput(price, true),
                  })
                }
                placeholder="0.00"
                value={item.price}
              />
            </View>
          </View>
          <Text style={styles.itemSubtotal}>
            Subtotal:{" "}
            {formatCurrency(
              parseNumber(item.quantity) * parseNumber(item.price),
            )}
          </Text>
        </AppListCard>
      ))}
      <AppButton onPress={onAddItem} variant="secondary">
        <Text style={styles.secondaryButtonLabel}>Agregar producto</Text>
      </AppButton>
    </>
  )
}
