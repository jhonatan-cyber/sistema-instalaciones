import { useState } from "react"
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { SymbolView } from "expo-symbols"
import { AppButton } from "../../components/app-button"
import { AppTextInput } from "../../components/app-text-input"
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
  const { colors } = useTheme()
  const styles = useThemeStyles(createStyles)

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand} accessibilityLabel="SOMME">
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>S</Text></View>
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
    brand: { alignItems: "center", justifyContent: "center", marginBottom: 56 },
    brandMark: { alignItems: "center", backgroundColor: colors.accentSurface, borderColor: colors.accentBorder, borderRadius: 12, borderWidth: 1, height: 44, justifyContent: "center", width: 44 },
    brandMarkText: { color: colors.accent, fontSize: 22, fontWeight: "700" },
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
    offlineSessionButtonLabel: { color: colors.accent, fontSize: 14, fontWeight: "700" },
    submitContent: { alignItems: "center", flexDirection: "row", gap: 8, justifyContent: "center" },
    submitButton: { borderRadius: 9999, marginTop: 12, minHeight: 56 },
    submitLabel: { color: colors.accentText, fontSize: 15, fontWeight: "700" },
    footer: { color: colors.muted, fontSize: 12, marginTop: 32, textAlign: "center" },
  })
}