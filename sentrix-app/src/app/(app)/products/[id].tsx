import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react"
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context"
import { Link, router, useLocalSearchParams } from "expo-router"
import { AppButton } from "../../../components/app-button"
import { AppChevron } from "../../../components/app-chevron"
import { ScreenHeader } from "../../../components/screen-header"
import { ScreenMessage } from "../../../components/screen-message"
import { getAppTabBarContentPadding } from "../../../components/app-tab-bar-layout"
import { useAuth } from "../../../auth/auth-provider"
import { getProduct } from "../../../lib/mobile-api"
import { getCachedProducts } from "../../../lib/offline/product-cache"
import {
  formatProductRegistrationDate,
  getProductBrandLabel,
  getProductCategoryLabel,
  getProductPhotoUris,
} from "../../../features/catalog/product-view-model"
import { useTheme, useThemeStyles } from "../../../theme-provider"
import type { MobileProduct } from "../../../types/mobile"

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const productId = Array.isArray(id) ? id[0] : id
  const { token, user } = useAuth()
  const cacheOwnerId = user?.id
  const cacheScope = user?.branchId || "*"
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)
  const insets = useSafeAreaInsets()
  const [product, setProduct] = useState<MobileProduct | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isUsingCachedProduct, setIsUsingCachedProduct] = useState(false)
  const [failedPhotoUris, setFailedPhotoUris] = useState<Set<string>>(new Set())
  const [photoGalleryWidth, setPhotoGalleryWidth] = useState(0)
  const [activePhotoIndex, setActivePhotoIndex] = useState(0)
  const photoGalleryRef = useRef<ComponentRef<typeof ScrollView>>(null)

  const loadProduct = useCallback(async () => {
    if (!productId) {
      setError("No se pudo identificar el producto o la sesión.")
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setError(null)
    setIsUsingCachedProduct(false)
    try {
      if (!token) throw new Error("No se pudo identificar la sesión.")
      const result = await getProduct(token, productId)
      setProduct(result)
      setError(null)
      setFailedPhotoUris(new Set())
      setActivePhotoIndex(0)
    } catch (loadError) {
      const cachedProduct = cacheOwnerId
        ? (await getCachedProducts(cacheOwnerId, cacheScope).catch(() => [])).find((item) => item.id === productId)
        : undefined

      if (cachedProduct) {
        setProduct(cachedProduct)
        setIsUsingCachedProduct(true)
        setFailedPhotoUris(new Set())
        setActivePhotoIndex(0)
      } else {
        setError(loadError instanceof Error ? loadError.message : "No se pudo cargar el producto.")
      }
    } finally {
      setIsLoading(false)
    }
  }, [cacheOwnerId, cacheScope, productId, token])

  useEffect(() => {
    void Promise.resolve().then(loadProduct)
  }, [loadProduct])

  const photoUris = product ? getProductPhotoUris(product) : []

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} style={styles.screen}>
      <AppButton onPress={() => router.back()} style={styles.backButton}>
        <View style={styles.backButtonContent}>
          <AppChevron direction="left" size={16} tintColor={colors.accentText} />
          <Text style={styles.backButtonLabel}>Inventario</Text>
        </View>
      </AppButton>
      {isLoading && !product ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.loadingText}>Cargando producto…</Text>
        </View>
      ) : error && !product ? (
        <ScreenMessage title="No se pudo cargar el producto" message={error} actionLabel="Reintentar" onAction={() => void loadProduct()} />
      ) : product ? (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: getAppTabBarContentPadding(insets.bottom) }]}
          showsVerticalScrollIndicator={false}
        >
          <ScreenHeader title="Detalle del producto" subtitle="Información de catálogo y existencias." />
          {isUsingCachedProduct ? (
            <Text style={styles.cachedNotice}>No se pudo actualizar el producto; se muestra la información guardada.</Text>
          ) : error ? <Text style={styles.error}>{error}</Text> : null}
          <Link href={{ pathname: "/learning", params: { section: "glossary" } }} asChild>
            <Pressable accessibilityRole="button" style={({ pressed }) => [styles.glossaryLink, pressed && styles.glossaryLinkPressed]}>
              <Text style={styles.glossaryLinkText}>¿Qué significa PoE, NVR u otro término técnico?</Text>
              <Text style={styles.glossaryLinkAction}>Abrir glosario ›</Text>
            </Pressable>
          </Link>
          <View style={styles.productCard}>
            {photoUris.length > 0 ? (
              <View
                onLayout={({ nativeEvent }) => {
                  const width = nativeEvent.layout.width
                  setPhotoGalleryWidth((current) => current === width ? current : width)
                }}
                style={styles.gallery}
              >
                <ScrollView
                  horizontal
                  onMomentumScrollEnd={({ nativeEvent }) => {
                    if (photoGalleryWidth > 0) {
                      const nextIndex = Math.round(nativeEvent.contentOffset.x / photoGalleryWidth)
                      setActivePhotoIndex(Math.max(0, Math.min(photoUris.length - 1, nextIndex)))
                    }
                  }}
                  pagingEnabled
                  ref={photoGalleryRef}
                  showsHorizontalScrollIndicator={false}
                >
                  {photoUris.map((photoUri, index) => (
                    <View key={`${photoUri}-${index}`} style={[styles.gallerySlide, { width: photoGalleryWidth || "100%" }]}>
                      {failedPhotoUris.has(photoUri) ? (
                        <View style={[styles.photoFallback, styles.galleryPhotoFallback]}>
                          <Text style={styles.photoFallbackText}>No se pudo cargar la imagen</Text>
                        </View>
                      ) : (
                        <Image
                          onError={() => setFailedPhotoUris((current) => new Set(current).add(photoUri))}
                          resizeMode="cover"
                          source={{ uri: photoUri }}
                          style={styles.photo}
                        />
                      )}
                    </View>
                  ))}
                </ScrollView>
                {photoUris.length > 1 ? (
                  <View style={styles.galleryControls}>
                    <View style={styles.galleryDots}>
                      {photoUris.map((photoUri, index) => (
                        <Pressable
                          accessibilityLabel={`Ver imagen ${index + 1} de ${photoUris.length}`}
                          accessibilityRole="button"
                          accessibilityState={{ selected: activePhotoIndex === index }}
                          key={`${photoUri}-${index}`}
                          onPress={() => {
                            setActivePhotoIndex(index)
                            photoGalleryRef.current?.scrollTo({ x: index * photoGalleryWidth, animated: true })
                          }}
                          style={({ pressed }) => [
                            styles.galleryDot,
                            activePhotoIndex === index && styles.galleryDotActive,
                            pressed && styles.galleryDotPressed,
                          ]}
                        />
                      ))}
                    </View>
                    <Text accessibilityLiveRegion="polite" style={styles.galleryCount}>
                      {activePhotoIndex + 1} / {photoUris.length}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.photoFallback}><Text style={styles.photoFallbackText}>Sin foto</Text></View>
            )}
            <Text style={styles.name}>{product.name}</Text>
            <View style={[styles.statusBadge, product.active === false ? styles.inactiveBadge : styles.activeBadge]}>
              <Text style={[styles.statusText, product.active === false ? styles.inactiveText : styles.activeText]}>
                {product.active === false ? "Inactivo" : "Activo"}
              </Text>
            </View>
            {product.description ? <Text style={styles.description}>{product.description}</Text> : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Datos del producto</Text>
            <DetailRow label="Código" value={product.code || "Sin código"} styles={styles} />
            <DetailRow label="Categoría" value={getProductCategoryLabel(product.category)} styles={styles} />
            {product.subcategory ? <DetailRow label="Subcategoría" value={getProductCategoryLabel(product.subcategory)} styles={styles} /> : null}
            <DetailRow label="Marca" value={getProductBrandLabel(product.brand) ?? "Sin marca"} styles={styles} />
            <DetailRow label="Modelo" value={product.model || "Sin modelo"} styles={styles} />
            <DetailRow label="Unidad" value={product.unit || "unid."} styles={styles} />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Precios y existencias</Text>
            <DetailRow label="Precio de compra" value={formatPrice(product.purchasePrice)} styles={styles} />
            <DetailRow label="Precio instalador" value={formatPrice(product.installerPrice ?? product.salePrice)} styles={styles} />
            <DetailRow label="Precio cliente" value={formatPrice(product.customerPrice)} styles={styles} />
            <DetailRow label="Stock total" value={`${product.totalStock ?? product.stock} ${product.unit || "unid."}`} styles={styles} />
            {product.branchProducts?.map((location) => (
              <DetailRow
                key={location.branchId ?? location.id}
                label={location.branchName || location.branch?.name || "Ubicación"}
                value={`${location.stock} ${product.unit || "unid."}`}
                styles={styles}
              />
            ))}
          </View>

          {product.compatibleProducts?.length ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Equipos compatibles</Text>
              {product.compatibleProducts.map((compatibleProduct) => (
                <View key={compatibleProduct.id} style={styles.compatibleProduct}>
                  <Text style={styles.compatibleProductName}>{compatibleProduct.name}</Text>
                  <Text style={styles.compatibleProductDetails}>
                    {[compatibleProduct.code, compatibleProduct.model, compatibleProduct.category.name]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Registro</Text>
            <DetailRow label="Fecha de registro" value={formatProductRegistrationDate(product.createdAt)} styles={styles} />
            <DetailRow label="Registrado por" value={product.createdByName || "No disponible"} styles={styles} />
          </View>
        </ScrollView>
      ) : null}
    </SafeAreaView>
  )
}

function DetailRow({ label, value, styles }: { label: string; value: string; styles: ReturnType<typeof createStyles> }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  )
}

function formatPrice(value: number | string | null | undefined) {
  const amount = Number(value)
  return Number.isFinite(amount) ? `Bs ${amount.toFixed(2)}` : "—"
}

function createStyles(colors: import("../../../theme").ThemeColors) {
  return StyleSheet.create({
    screen: { backgroundColor: colors.background, flex: 1, paddingHorizontal: 20 },
    backButton: { marginBottom: 8, width: "100%" },
    glossaryLink: { backgroundColor: colors.accentSurface, borderColor: colors.accentBorder, borderRadius: 12, borderWidth: 1, gap: 5, padding: 12 },
    glossaryLinkPressed: { opacity: 0.75 },
    glossaryLinkText: { color: colors.text, fontSize: 11, lineHeight: 16 },
    glossaryLinkAction: { color: colors.accentInk, fontSize: 11, fontWeight: "700" },
    backButtonContent: { alignItems: "center", flexDirection: "row", gap: 6 },
    backButtonLabel: { color: colors.accentText, fontSize: 13, fontWeight: "700" },
    content: { flexGrow: 1, gap: 12 },
    loading: { alignItems: "center", flex: 1, gap: 10, justifyContent: "center" },
    loadingText: { color: colors.muted, fontSize: 13 },
    error: { color: colors.danger, fontSize: 12, lineHeight: 18 },
    cachedNotice: { color: colors.muted, fontSize: 12, lineHeight: 18 },
    productCard: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 10, padding: 16 },
    gallery: { alignSelf: "stretch", borderTopLeftRadius: 16, borderTopRightRadius: 16, marginHorizontal: -16, marginTop: -16, overflow: "hidden" },
    gallerySlide: { height: 190 },
    photo: { backgroundColor: colors.surfaceRaised, height: 190, width: "100%" },
    photoFallback: { alignItems: "center", backgroundColor: colors.surfaceRaised, borderRadius: 12, height: 110, justifyContent: "center", width: "100%" },
    galleryPhotoFallback: { borderRadius: 0, height: 190 },
    photoFallbackText: { color: colors.muted, fontSize: 12 },
    galleryControls: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginTop: 8, minHeight: 24, paddingHorizontal: 16 },
    galleryDots: { alignItems: "center", flexDirection: "row", flex: 1, gap: 6, justifyContent: "center" },
    galleryDot: { backgroundColor: colors.border, borderRadius: 999, height: 7, width: 7 },
    galleryDotActive: { backgroundColor: colors.accent, width: 18 },
    galleryDotPressed: { opacity: 0.65 },
    galleryCount: { color: colors.muted, fontSize: 11, minWidth: 28, textAlign: "right" },
    name: { color: colors.text, fontSize: 18, fontWeight: "700", textAlign: "center" },
    statusBadge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
    activeBadge: { backgroundColor: colors.accentSurface },
    inactiveBadge: { backgroundColor: colors.surfaceRaised },
    statusText: { fontSize: 10, fontWeight: "700" },
    activeText: { color: colors.accentInk },
    inactiveText: { color: colors.muted },
    description: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: "left", width: "100%" },
    section: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 16, borderWidth: 1, gap: 10, padding: 14 },
    sectionTitle: { color: colors.text, fontSize: 14, fontWeight: "700", marginBottom: 2 },
    detailRow: { alignItems: "flex-start", borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, flexDirection: "row", gap: 12, justifyContent: "space-between", paddingTop: 9 },
    detailLabel: { color: colors.muted, flex: 1, fontSize: 11 },
    detailValue: { color: colors.text, flex: 1, fontSize: 11, fontWeight: "600", textAlign: "right" },
    compatibleProduct: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 3, paddingTop: 9 },
    compatibleProductName: { color: colors.text, fontSize: 12, fontWeight: "600" },
    compatibleProductDetails: { color: colors.muted, fontSize: 10, lineHeight: 15 },
  })
}