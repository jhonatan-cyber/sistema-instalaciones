import { useEffect, useState } from "react"
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { SymbolView } from "expo-symbols"
import * as ImagePicker from "expo-image-picker"
import { useAuth } from "../../auth/auth-provider"
import { AppButton } from "../../components/app-button"
import { useAppToast } from "../../components/app-toast"
import { apiRequest, getApiBaseUrl } from "../../lib/api-client"
import { uploadMobileStorefrontQr } from "../../lib/mobile-modules-api"
import { useTheme, useThemeStyles } from "../../theme-provider"
import { MobileSecuritySettings } from "./settings-security-section.tsx"
import { MobileOfflineSettings } from "./settings-offline-section.tsx"
import { MobileNotificationSettingsSection } from "./settings-notification-section.tsx"
import { MobileDatabaseBackupSettings } from "./settings-backup-section.tsx"

type StorefrontSettings = {
  facebookUrl: string
  instagramUrl: string
  tiktokUrl: string
  youtubeUrl: string
}

type StorefrontSettingsResponse = Partial<StorefrontSettings> & { checkoutQrImageUrl?: string }

const emptyStorefrontSettings: StorefrontSettings = {
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  youtubeUrl: "",
}

export function SettingsView({ mode, onToggleTheme }: { mode: "light" | "dark"; onToggleTheme: () => void }) {
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const { token } = useAuth()
  const { showToast } = useAppToast()
  const [multiplier, setMultiplier] = useState("")
  const [storefront, setStorefront] = useState(emptyStorefrontSettings)
  const [qrImageUrl, setQrImageUrl] = useState("")
  const [selectedQr, setSelectedQr] = useState<ImagePicker.ImagePickerAsset | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingPricing, setIsSavingPricing] = useState(false)
  const [isSavingStorefront, setIsSavingStorefront] = useState(false)
  const [isUploadingQr, setIsUploadingQr] = useState(false)

  useEffect(() => {
    if (!token) return
    let active = true
    Promise.all([
      apiRequest<{ data: { customerPriceMultiplier: number } }>("/api/settings/pricing", { headers: { Authorization: `Bearer ${token}` } }),
      apiRequest<{ data: StorefrontSettingsResponse }>("/api/settings/storefront", { headers: { Authorization: `Bearer ${token}` } }),
    ])
      .then(([pricing, storefrontSettings]) => {
        if (!active) return
        setMultiplier(String(pricing.data.customerPriceMultiplier))
        setStorefront({
          facebookUrl: storefrontSettings.data.facebookUrl ?? "",
          instagramUrl: storefrontSettings.data.instagramUrl ?? "",
          tiktokUrl: storefrontSettings.data.tiktokUrl ?? "",
          youtubeUrl: storefrontSettings.data.youtubeUrl ?? "",
        })
        setQrImageUrl(storefrontSettings.data.checkoutQrImageUrl ?? "")
      })
      .catch(() => {
        if (active) showToast("No se pudieron cargar las preferencias de negocio.", "error")
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [showToast, token])

  async function savePricing() {
    if (!token) return
    const value = Number(multiplier.replace(",", "."))
    if (!Number.isFinite(value) || value <= 0 || value > 9999.9999 || Math.abs(value * 10000 - Math.round(value * 10000)) > 0.000001) {
      showToast("Ingresa un multiplicador positivo con hasta cuatro decimales.", "error")
      return
    }
    setIsSavingPricing(true)
    try {
      await apiRequest("/api/settings/pricing", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ customerPriceMultiplier: value }),
      })
      showToast("Multiplicador de precios guardado.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo guardar el multiplicador.", "error")
    } finally {
      setIsSavingPricing(false)
    }
  }

  async function saveStorefront() {
    if (!token) return
    setIsSavingStorefront(true)
    try {
      await apiRequest("/api/settings/storefront", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(storefront),
      })
      showToast("Enlaces de tienda guardados.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudieron guardar los enlaces.", "error")
    } finally {
      setIsSavingStorefront(false)
    }
  }

  async function chooseQrImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 0.9,
      })
      if (!result.canceled) setSelectedQr(result.assets[0] ?? null)
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo seleccionar la imagen QR.", "error")
    }
  }

  async function uploadQrImage() {
    if (!token || !selectedQr) return
    setIsUploadingQr(true)
    try {
      const result = await uploadMobileStorefrontQr(token, selectedQr)
      setQrImageUrl(result.data?.checkoutQrImageUrl ?? selectedQr.uri)
      setSelectedQr(null)
      showToast("Imagen QR de tienda actualizada.", "success")
    } catch (error) {
      showToast(error instanceof Error ? error.message : "No se pudo actualizar la imagen QR.", "error")
    } finally {
      setIsUploadingQr(false)
    }
  }

  const numericMultiplier = Number(multiplier.replace(",", "."))
  const customerPricePreview = Number.isFinite(numericMultiplier)
    && multiplier.trim()
    ? (100 * numericMultiplier).toFixed(2)
    : "—"
  const qrPreviewUri = selectedQr?.uri
    ?? (qrImageUrl.startsWith("http") ? qrImageUrl : `${getApiBaseUrl() ?? ""}${qrImageUrl}`)

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>PREFERENCIAS</Text>
        <Text style={styles.title}>Configuración</Text>
        <Text style={styles.subtitle}>Personaliza la aplicación y las opciones de negocio disponibles para tu cuenta.</Text>
        <Pressable
          accessibilityLabel={`Cambiar a modo ${mode === "dark" ? "claro" : "oscuro"}`}
          accessibilityRole="button"
          onPress={onToggleTheme}
          style={({ pressed }) => [styles.settingCard, pressed && styles.settingCardPressed]}
        >
          <View style={styles.settingIcon}>
            <SymbolView
              name={mode === "dark"
                ? { ios: "moon.fill", android: "dark_mode", web: "dark_mode" }
                : { ios: "sun.max.fill", android: "light_mode", web: "light_mode" }}
              size={20}
              tintColor={colors.accent}
            />
          </View>
          <View style={styles.settingCopy}>
            <Text style={styles.settingTitle}>Tema</Text>
            <Text style={styles.settingDescription}>Modo {mode === "dark" ? "oscuro" : "claro"}</Text>
          </View>
          <Text style={styles.settingAction}>Cambiar</Text>
        </Pressable>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Precios de productos</Text>
          <Text style={styles.sectionDescription}>Precio de cliente = precio de instalador × multiplicador.</Text>
          <TextInput
            accessibilityLabel="Multiplicador de precio de cliente"
            editable={!isLoading && !isSavingPricing}
            keyboardType="decimal-pad"
            onChangeText={setMultiplier}
            placeholder="1.2"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={multiplier}
          />
          <Text style={styles.sectionDescription}>Ejemplo: Bs 100.00 × {multiplier || "—"} = Bs {customerPricePreview}.</Text>
          <AppButton disabled={isLoading || isSavingPricing || !multiplier} onPress={() => void savePricing()}>
            <Text style={styles.buttonLabel}>{isSavingPricing ? "Guardando…" : "Guardar precios"}</Text>
          </AppButton>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Tienda en línea</Text>
          <Text style={styles.sectionDescription}>Edita los enlaces sociales públicos de tu storefront. El servidor valida cada URL y permisos al guardar.</Text>
          {qrPreviewUri ? (
            <Image
              accessibilityLabel="Código QR de la tienda"
              resizeMode="contain"
              source={{ uri: qrPreviewUri }}
              style={styles.qrPreview}
            />
          ) : null}
          <AppButton disabled={isLoading || isUploadingQr} onPress={() => void chooseQrImage()} variant="secondary">
            <Text style={styles.secondaryButtonLabel}>{selectedQr ? "Cambiar imagen QR" : "Seleccionar imagen QR"}</Text>
          </AppButton>
          {selectedQr ? (
            <AppButton disabled={isUploadingQr} onPress={() => void uploadQrImage()}>
              <Text style={styles.buttonLabel}>{isUploadingQr ? "Subiendo…" : "Subir QR de tienda"}</Text>
            </AppButton>
          ) : null}
          {(["facebookUrl", "instagramUrl", "tiktokUrl", "youtubeUrl"] as const).map((field) => (
            <TextInput
              accessibilityLabel={field.replace("Url", "")}
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isLoading && !isSavingStorefront}
              key={field}
              keyboardType="url"
              onChangeText={(value) => setStorefront((current) => ({ ...current, [field]: value }))}
              placeholder={`${field.replace("Url", "")} URL (opcional)`}
              placeholderTextColor={colors.muted}
              style={styles.input}
              value={storefront[field]}
            />
          ))}
          <AppButton disabled={isLoading || isSavingStorefront} onPress={() => void saveStorefront()}>
            <Text style={styles.buttonLabel}>{isSavingStorefront ? "Guardando…" : "Guardar enlaces"}</Text>
          </AppButton>
        </View>
        <MobileNotificationSettingsSection />
        <MobileSecuritySettings />
        <MobileOfflineSettings />
        <MobileDatabaseBackupSettings />
      </ScrollView>
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { flexGrow: 1, padding: 20 },
    eyebrow: { color: colors.accent, fontSize: 10, fontWeight: "700", letterSpacing: 1.4, paddingTop: 8 },
    title: { color: colors.text, fontSize: 26, fontWeight: "600", marginTop: 28 },
    subtitle: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 7 },
    settingCard: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, flexDirection: "row", gap: 12, marginTop: 24, minHeight: 76, padding: 14 },
    settingCardPressed: { backgroundColor: colors.surfaceRaised },
    settingIcon: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: 12, height: 42, justifyContent: "center", width: 42 },
    settingCopy: { flex: 1, gap: 5 },
    settingTitle: { color: colors.text, fontSize: 13, fontWeight: "600" },
    settingDescription: { color: colors.muted, fontSize: 11 },
    settingAction: { color: colors.accent, fontSize: 11, fontWeight: "600" },
    sectionCard: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 15, borderWidth: 1, gap: 12, marginTop: 16, padding: 16 },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
    sectionDescription: { color: colors.muted, fontSize: 11, lineHeight: 17 },
    input: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 10, borderWidth: 1, color: colors.text, fontSize: 13, minHeight: 44, paddingHorizontal: 12 },
    buttonLabel: { color: colors.background, fontSize: 12, fontWeight: "700" },
    secondaryButtonLabel: { color: colors.text, fontSize: 12, fontWeight: "700" },
    qrPreview: { alignSelf: "center", height: 160, width: 160 },
  })
}