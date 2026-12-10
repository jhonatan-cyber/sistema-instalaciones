import { useState } from "react"
import { useAuth } from "../../auth/auth-provider"
import { LoginView } from "../../features/auth/login-view"
import { MobileApiError } from "../../lib/api-client"

export default function LoginScreen() {
  const { login, loginOffline, offlineUser } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError("Ingresa tu correo y contraseña para continuar.")
      return
    }

    setError(null)
    setIsSubmitting(true)
    try {
      await login(email, password)
    } catch (loginError) {
      setError(
        loginError instanceof MobileApiError
          ? loginError.message
          : loginError instanceof Error
            ? loginError.message
            : "No se pudo iniciar sesión. Intenta nuevamente.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleOfflineLogin() {
    setError(null)
    setIsSubmitting(true)
    try {
      await loginOffline()
    } catch (loginError) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "No se pudo reactivar la sesión guardada.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <LoginView
      email={email}
      error={error}
      isSubmitting={isSubmitting}
      offlineUser={offlineUser}
      onEmailChange={setEmail}
      onOfflineLogin={() => void handleOfflineLogin()}
      onPasswordChange={setPassword}
      onSubmit={() => void handleLogin()}
      password={password}
    />
  )
}