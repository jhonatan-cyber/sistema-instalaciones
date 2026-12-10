import { useState } from "react"
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { SymbolView } from "expo-symbols"
import { AppButton } from "../../components/app-button"
import { AppTextInput } from "../../components/app-text-input"
import { LocalServerSettings } from "./local-server-settings"
import { useTheme, useThemeStyles } from "../../theme-provider"

export function LoginView({
  email,
  password,
  error,
  isSubmitting,
  offlineUser,
  onEmailChange,
  onOfflineLogin,
  onPasswordChange,
  onSubmit,
}: {
  email: string
  password: string
  error: string | null
  isSubmitting: boolean
  offlineUser: { firstName: string; email: string } | null
  onEmailChange: (value: string) => void
  onOfflineLogin: () => void
  onPasswordChange: (value: string) => void
  onSubmit: () => void
}) {
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const { colors, mode, toggleTheme } = useTheme()
  const styles = useThemeStyles(createStyles)

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.themeToggleRow}>
            <Pressable
              accessibilityLabel={`Cambiar a modo ${mode === "dark" ? "claro" : "oscuro"}`}
              accessibilityRole="button"
              onPress={toggleTheme}
              style={({ pressed }) => [styles.themeToggle, pressed && styles.themeTogglePressed]}
            >
              <SymbolView
                name={mode === "dark"
                  ? { ios: "sun.max.fill", android: "light_mode", web: "light_mode" }
                  : { ios: "moon.fill", android: "dark_mode", web: "dark_mode" }}
                size={19}
                tintColor={colors.accent}
              />
            </Pressable>
          </View>
          <View style={styles.brand} accessibilityLabel="SENTRIX">
            <Image
              accessible={false}
              resizeMode="contain"
              source={require("../../../assets/images/icon.png")}
              style={styles.brandLogo}
            />
          </View>
          <View style={styles.form}>
            <Text style={styles.label}>Correo electrónico</Text>
            <AppTextInput
              accessibilityLabel="Correo electrónico"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={onEmailChange}
              placeholder="nombre@tienda.com"
              returnKeyType="next"
              style={styles.input}
              textContentType="emailAddress"
              value={email}
            />
            <Text style={styles.label}>Contraseña</Text>
            <View style={styles.passwordField}>
              <AppTextInput
                accessibilityLabel="Contraseña"
                autoCapitalize="none"
                autoComplete="current-password"
                onChangeText={onPasswordChange}
                onSubmitEditing={onSubmit}
                placeholder="Tu contraseña"
                returnKeyType="go"
                secureTextEntry={!isPasswordVisible}
                style={[styles.input, styles.passwordInput]}
                textContentType="password"
                value={password}
              />
              <Pressable
                accessibilityLabel={isPasswordVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setIsPasswordVisible((visible) => !visible)}
                style={styles.passwordVisibilityButton}
              >
                <SymbolView
                  name={isPasswordVisible
                    ? { ios: "eye.slash", android: "visibility_off", web: "visibility_off" }
                    : { ios: "eye", android: "visibility", web: "visibility" }}
                  size={20}
                  tintColor={colors.muted}
                />
              </Pressable>
            </View>
            {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
            <AppButton
              accessibilityLabel={isSubmitting ? "Procesando inicio de sesión" : "Ingresar"}
              disabled={isSubmitting}
              onPress={onSubmit}
              size="large"
              style={styles.submitButton}
            >
              <View style={styles.submitContent}>
                {isSubmitting ? <ActivityIndicator color={colors.accentText} size="small" /> : null}
                <Text style={styles.submitLabel}>{isSubmitting ? "Procesando..." : "Ingresar"}</Text>
              </View>
            </AppButton>
            {offlineUser ? (
              <View style={styles.offlineSession}>
                <Text style={styles.offlineSessionTitle}>Sesión anterior guardada</Text>
                <Text style={styles.offlineSessionDescription}>
                  Puedes continuar como {offlineUser.firstName || offlineUser.email}. Sin conexión no se puede
                  verificar la contraseña ni el estado de la cuenta.
                </Text>
                <AppButton
                  disabled={isSubmitting}
                  onPress={onOfflineLogin}
                  size="large"
                  style={styles.offlineSessionButton}
                  variant="secondary"
                >
                  <Text style={styles.offlineSessionButtonLabel}>Continuar como {offlineUser.firstName || offlineUser.email}</Text>
                </AppButton>
              </View>
            ) : null}
          </View>
          <LocalServerSettings />
          <Text style={styles.footer}>Acceso protegido para tu equipo.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

function createStyles(colors: import("../../theme").ThemeColors) {
  return StyleSheet.create({
    safeArea: { backgroundColor: colors.background, flex: 1 },
    screen: { backgroundColor: colors.background, flex: 1 },
    content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 40 },
    themeToggleRow: { alignItems: "flex-end", marginBottom: 8 },
    themeToggle: {
      alignItems: "center",
      backgroundColor: colors.surfaceRaised,
      borderColor: colors.border,
      borderRadius: 22,
      borderWidth: 1,
      height: 44,
      justifyContent: "center",
      width: 44,
    },
    themeTogglePressed: { backgroundColor: colors.border, transform: [{ scale: 0.96 }] },
    brand: { alignItems: "center", justifyContent: "center", marginBottom: 40 },
    brandLogo: { backgroundColor: "#000000", borderRadius: 24, height: 112, width: 112 },
    form: { gap: 12 },
    label: { color: colors.text, fontSize: 13, fontWeight: "600", marginTop: 4 },
    input: { borderRadius: 9999, fontSize: 15, minHeight: 54, paddingHorizontal: 16 },
    passwordField: { justifyContent: "center" },
    passwordInput: { paddingRight: 52 },
    passwordVisibilityButton: { alignItems: "center", height: 54, justifyContent: "center", position: "absolute", right: 12, width: 32 },
    error: { color: colors.danger, fontSize: 13, lineHeight: 20, marginTop: 4 },
    offlineSession: { borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth, gap: 8, marginTop: 12, paddingTop: 16 },
    offlineSessionTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
    offlineSessionDescription: { color: colors.muted, fontSize: 13, lineHeight: 19 },
    offlineSessionButton: { marginTop: 4 },
    offlineSessionButtonLabel: { color: colors.accentInk, fontSize: 14, fontWeight: "700" },
    submitContent: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "center" },
    submitButton: { borderRadius: 9999, marginTop: 12, minHeight: 56 },
    submitLabel: { color: colors.accentText, fontSize: 15, fontWeight: "700" },
    footer: { color: colors.muted, fontSize: 12, marginTop: 32, textAlign: "center" },
  })
}