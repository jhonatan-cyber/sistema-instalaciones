import { ActivityIndicator, Image, Pressable, Text, View } from "react-native";
import type { ImagePickerAsset } from "expo-image-picker";
import { AppButton } from "../../components/app-button";
import { AppTextInput } from "../../components/app-text-input";
import { useTheme, useThemeStyles } from "../../theme-provider";
import type { MobileInstallationVehicleProduct } from "../../lib/mobile-modules-api";
import { createStyles } from "./installations-view-styles";

export function InstallationCompletionForm({
  completionError,
  completionNotes,
  isLoadingProducts,
  isTechnicalVisit,
  onChangeNotes,
  onChoosePhoto,
  onTakePhoto,
  onChangeQuantity,
  onRemovePhoto,
  productQuantities,
  products,
  warrantyPhoto,
}: {
  completionError: string | null;
  completionNotes: string;
  isLoadingProducts: boolean;
  isTechnicalVisit: boolean;
  onChangeNotes: (value: string) => void;
  onChoosePhoto: () => void;
  onTakePhoto?: () => void;
  onChangeQuantity: (productId: string, quantity: number) => void;
  onRemovePhoto: () => void;
  productQuantities: Record<string, number>;
  products: MobileInstallationVehicleProduct[];
  warrantyPhoto: ImagePickerAsset | null;
}) {
  const styles = useThemeStyles(createStyles);
  const { colors } = useTheme();
  const totalQuantity = Object.values(productQuantities).reduce(
    (total, quantity) => total + quantity,
    0,
  );

  return (
    <View style={styles.completionForm}>
      <Text style={styles.completionIntro}>
        {isTechnicalVisit
          ? "Registra lo realizado y, si corresponde, los repuestos usados."
          : "Selecciona los productos del vehículo que se utilizaron en la instalación."}
      </Text>
      {isLoadingProducts ? (
        <ActivityIndicator
          color={colors.accent}
          style={styles.productsLoading}
        />
      ) : null}
      {!isLoadingProducts &&
      products.length === 0 &&
      !isTechnicalVisit &&
      !completionError ? (
        <Text style={styles.completionHint}>
          El vehículo no tiene productos disponibles para registrar.
        </Text>
      ) : null}
      {products.map((item) => {
        const quantity = productQuantities[item.productId] ?? 0;
        return (
          <View key={item.productId} style={styles.productRow}>
            <View style={styles.productCopy}>
              <Text style={styles.productName}>{item.product.name}</Text>
              <Text style={styles.productMeta}>
                {item.product.code} · Disponible: {item.stock}
              </Text>
            </View>
            <View style={styles.quantityControls}>
              <Pressable
                accessibilityLabel={`Quitar una unidad de ${item.product.name}`}
                accessibilityRole="button"
                disabled={quantity <= 0}
                onPress={() =>
                  onChangeQuantity(item.productId, Math.max(0, quantity - 1))
                }
                style={[
                  styles.quantityButton,
                  quantity <= 0 && styles.quantityButtonDisabled,
                ]}
              >
                <Text style={styles.quantityButtonLabel}>−</Text>
              </Pressable>
              <Text style={styles.quantityValue}>{quantity}</Text>
              <Pressable
                accessibilityLabel={`Agregar una unidad de ${item.product.name}`}
                accessibilityRole="button"
                disabled={quantity >= item.stock}
                onPress={() =>
                  onChangeQuantity(
                    item.productId,
                    Math.min(item.stock, quantity + 1),
                  )
                }
                style={[
                  styles.quantityButton,
                  quantity >= item.stock && styles.quantityButtonDisabled,
                ]}
              >
                <Text style={styles.quantityButtonLabel}>+</Text>
              </Pressable>
            </View>
          </View>
        );
      })}
      {totalQuantity > 0 ? (
        <Text style={styles.completionHint}>
          Productos seleccionados: {totalQuantity} unidades
        </Text>
      ) : null}
      <View style={styles.completionField}>
        <Text style={styles.infoLabel}>
          {isTechnicalVisit
            ? "Notas del servicio (obligatorias)"
            : "Notas de instalación"}
        </Text>
        <AppTextInput
          accessibilityLabel={
            isTechnicalVisit
              ? "Notas obligatorias del servicio técnico"
              : "Notas de instalación"
          }
          multiline
          onChangeText={onChangeNotes}
          placeholder={
            isTechnicalVisit
              ? "Describe el diagnóstico y el trabajo realizado"
              : "Observaciones del trabajo realizado"
          }
          style={styles.completionNotes}
          value={completionNotes}
        />
      </View>
      <View style={styles.completionField}>
        <Text style={styles.infoLabel}>
          {isTechnicalVisit
            ? "Foto del servicio (opcional)"
            : "Foto de garantía (opcional)"}
        </Text>
        {warrantyPhoto ? (
          <View style={styles.photoPreviewGroup}>
            <Image
              accessibilityLabel="Vista previa de la foto de instalación"
              source={{ uri: warrantyPhoto.uri }}
              style={styles.photoPreview}
            />
            <View style={styles.photoActions}>
              <Text numberOfLines={1} style={styles.completionHint}>
                {warrantyPhoto.fileName || "Foto seleccionada"}
              </Text>
              <AppButton
                onPress={onRemovePhoto}
                size="compact"
                variant="secondary"
              >
                <Text style={styles.deleteButtonLabel}>Quitar foto</Text>
              </AppButton>
            </View>
          </View>
        ) : (
          <View style={styles.photoPickActions}>
            <AppButton
              onPress={onChoosePhoto}
              style={styles.photoPickAction}
              variant="secondary"
            >
              <Text style={styles.secondaryButtonLabel}>Elegir foto</Text>
            </AppButton>
            {onTakePhoto ? (
              <AppButton
                onPress={onTakePhoto}
                style={styles.photoPickAction}
                variant="secondary"
              >
                <Text style={styles.secondaryButtonLabel}>Tomar foto</Text>
              </AppButton>
            ) : null}
          </View>
        )}
      </View>
      {completionError ? (
        <Text accessibilityRole="alert" style={styles.completionError}>
          {completionError}
        </Text>
      ) : null}
    </View>
  );
}
