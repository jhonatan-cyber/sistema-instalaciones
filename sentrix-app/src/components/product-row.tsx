import { useState } from "react"
import { Image, StyleSheet, Text, View } from "react-native"
import { useThemeStyles } from "../theme-provider"
import type { MobileProduct, MobileProductPermissions } from "../types/mobile"
import { getProductBrandLabel, getProductPhotoUri } from "../features/catalog/product-view-model"
import { AppRecordActions } from "./app-record-actions"

export function ProductRow({
  product,
  permissions,
  onView,
  onKardex,
  onEdit,
  onToggleActive,
  onDelete,
}: {
  product: MobileProduct
  permissions: MobileProductPermissions
  onView: () => void
  onKardex: () => void
  onEdit: () => void
  onToggleActive: () => void
  onDelete: () => void
}) {
  const styles = useThemeStyles(createStyles)
  const stock = product.totalStock ?? product.stock
  const locations = product.branchProducts ?? []
  const isLowStock = locations.some(
    (location) => location.minimumStock !== undefined && location.stock <= location.minimumStock,
  ) || (product.minimumStock !== undefined && stock <= product.minimumStock)
  const installerPrice = formatPrice(product.installerPrice ?? product.salePrice)
  const customerPrice = formatPrice(product.customerPrice)
  const brand = getProductBrandLabel(product.brand) ?? "Sin marca"
  const photoUri = getProductPhotoUri(product)
  const [failedPhotoUri, setFailedPhotoUri] = useState<string | null>(null)

  return (
    <View style={styles.row}>
      <View style={styles.mainRow}>
        <View style={styles.photoContainer}>
          {photoUri && failedPhotoUri !== photoUri ? (
            <Image
              accessibilityLabel={`Foto de ${product.name}`}
              onError={() => setFailedPhotoUri(photoUri)}
              resizeMode="cover"
              source={{ uri: photoUri }}
              style={styles.photo}
            />
          ) : (
            <Text accessible={false} style={styles.photoFallback}>▧</Text>
          )}
        </View>
        <View style={styles.productCopy}>
          <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
          <Text style={styles.brand} numberOfLines={1}>Marca: {brand}</Text>
        </View>
        <View style={styles.stockBlock}>
          <Text style={[styles.stock, isLowStock && styles.lowStock]}>{stock}</Text>
          <Text style={styles.unit}>{product.unit || "unid."}</Text>
        </View>
      </View>
      {locations.length > 0 ? (
        <View style={styles.locationSection}>
          <Text style={styles.locationHeading}>Stock por ubicación</Text>
          {locations.map((location) => {
            const locationName = location.branchName || location.branch?.name || "Sin ubicación"
            const isLocationLowStock =
              location.minimumStock !== undefined && location.stock <= location.minimumStock

            return (
              <View key={location.branchId ?? location.id} style={styles.locationRow}>
                <Text numberOfLines={1} style={styles.locationName}>{locationName}</Text>
                <Text style={[styles.locationQuantity, isLocationLowStock && styles.lowStock]}>
                  {location.stock} {product.unit || "unid."}
                </Text>
              </View>
            )
          })}
        </View>
      ) : null}
      <View style={styles.priceRow}>
        <View style={styles.priceCell}>
          <Text style={styles.priceLabel}>Instalador</Text>
          <Text style={styles.price}>{installerPrice}</Text>
        </View>
        <View style={styles.priceCell}>
          <Text style={styles.priceLabel}>Cliente</Text>
          <Text style={styles.price}>{customerPrice}</Text>
        </View>
      </View>
      <AppRecordActions
        actions={[
          { type: "view", accessibilityLabel: `Ver detalle de ${product.name}`, onPress: onView },
          ...(permissions.kardex ? [{ type: "kardex" as const, accessibilityLabel: `Ver kardex de ${product.name}`, onPress: onKardex }] : []),
          ...(permissions.edit ? [
            { type: "edit" as const, accessibilityLabel: `Editar ${product.name}`, onPress: onEdit },
            {
              type: "toggle" as const,
              active: product.active !== false,
              accessibilityLabel: `${product.active === false ? "Activar" : "Desactivar"} ${product.name}`,
              onPress: onToggleActive,
            },
          ] : []),
          ...(permissions.delete ? [{ type: "delete" as const, accessibilityLabel: `Eliminar ${product.name}`, onPress: onDelete }] : []),
        ]}
        style={styles.actions}
      />
    </View>
  )
}

function formatPrice(value: number | string | undefined): string {
  if (value === undefined || value === "") return "—"
  const price = Number(value)
  return Number.isFinite(price) ? `Bs ${price.toFixed(2)}` : "—"
}

function createStyles(colors: import("../theme").ThemeColors) {
  return StyleSheet.create({
    row: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      gap: 10,
      marginBottom: 10,
      padding: 12,
    },
    mainRow: { alignItems: "center", flexDirection: "row", gap: 12, minHeight: 68 },
    photoContainer: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderRadius: 12,
      height: 68,
      justifyContent: "center",
      overflow: "hidden",
      width: 68,
    },
    photo: { height: "100%", width: "100%" },
    photoFallback: { color: colors.muted, fontSize: 28 },
    productCopy: { flex: 1, gap: 3, minWidth: 0 },
    name: { color: colors.text, fontSize: 14, fontWeight: "700" },
    brand: { color: colors.muted, fontSize: 10 },
    locationSection: { backgroundColor: colors.surfaceRaised, borderRadius: 12, gap: 8, padding: 10 },
    locationHeading: { color: colors.muted, fontSize: 10, fontWeight: "700" },
    locationRow: { alignItems: "center", flexDirection: "row", gap: 8 },
    locationName: { color: colors.text, flex: 1, fontSize: 11, minWidth: 0 },
    locationQuantity: { color: colors.text, flexShrink: 0, fontSize: 11, fontWeight: "700" },
    priceRow: { flexDirection: "row", gap: 8 },
    actions: { paddingTop: 2 },
    priceCell: { backgroundColor: colors.surfaceRaised, borderRadius: 10, flex: 1, gap: 3, paddingHorizontal: 10, paddingVertical: 8 },
    priceLabel: { color: colors.muted, fontSize: 9, fontWeight: "600" },
    price: { color: colors.accentInk, fontSize: 12, fontWeight: "700" },
    stockBlock: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderRadius: 12,
      minWidth: 52,
      paddingHorizontal: 8,
      paddingVertical: 7,
    },
    stock: { color: colors.text, fontSize: 16, fontWeight: "700" },
    lowStock: { color: colors.danger },
    unit: { color: colors.muted, fontSize: 10, marginTop: 2 },
  })
}