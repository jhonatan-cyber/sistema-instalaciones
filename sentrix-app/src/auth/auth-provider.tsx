import * as SecureStore from "expo-secure-store"
import { Platform } from "react-native"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { apiRequest, MobileApiError } from "../lib/api-client"
import { initializeApiServerConfig } from "../lib/api-server"
import { logoutOfflineSafe } from "./logout"
import { createSessionStorage } from "./session-storage"

const TOKEN_KEY = "somme.mobile.session-token"
const USER_KEY = "somme.mobile.session-user"
const OFFLINE_TOKEN_KEY = "somme.mobile.offline-session-token"
const OFFLINE_USER_KEY = "somme.mobile.offline-session-user"
const sessionStorage = createSessionStorage(Platform.OS === "web", SecureStore, undefined, {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
})

export type MobileUser = {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string | null
  branchId?: string | null
}

type SessionResponse = {
  token: string
  expiresAt: string
  user: MobileUser
}

type AuthContextValue = {
  user: MobileUser | null
  token: string | null
  offlineUser: MobileUser | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  loginOffline: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function clearStoredSession(): Promise<void> {
  await Promise.all([sessionStorage.deleteItemAsync(TOKEN_KEY), sessionStorage.deleteItemAsync(USER_KEY)])
}

async function clearOfflineSession(): Promise<void> {
  await Promise.all([
    sessionStorage.deleteItemAsync(OFFLINE_TOKEN_KEY),
    sessionStorage.deleteItemAsync(OFFLINE_USER_KEY),
  ])
}

async function saveOfflineSession(token: string, user: MobileUser): Promise<void> {
  if (!(await sessionStorage.isAvailableAsync())) {
    throw new Error("El almacenamiento de sesión no está disponible en este dispositivo.")
  }

  try {
    await sessionStorage.setItemAsync(OFFLINE_TOKEN_KEY, token)
    await sessionStorage.setItemAsync(OFFLINE_USER_KEY, JSON.stringify(user))
  } catch {
    await clearOfflineSession().catch(() => undefined)
    throw new Error("No se pudo guardar la sesión para usarla sin conexión.")
  }
}

type StoredOfflineSession = { token: string; user: MobileUser }

async function readOfflineSession(): Promise<StoredOfflineSession | null> {
  if (!(await sessionStorage.isAvailableAsync())) return null

  const [storedToken, storedUser] = await Promise.all([
    sessionStorage.getItemAsync(OFFLINE_TOKEN_KEY),
    sessionStorage.getItemAsync(OFFLINE_USER_KEY),
  ])

  if (!storedToken || !storedUser) {
    if (storedToken || storedUser) await clearOfflineSession()
    return null
  }

  try {
    const user = JSON.parse(storedUser) as MobileUser
    if (typeof user.id !== "string" || !user.id || typeof user.email !== "string" || !user.email) {
      throw new Error("Invalid cached profile")
    }
    return { token: storedToken, user }
  } catch {
    await clearOfflineSession()
    return null
  }
}

async function saveSession(token: string, user: MobileUser): Promise<void> {
  try {
    await sessionStorage.setItemAsync(TOKEN_KEY, token)
    await sessionStorage.setItemAsync(USER_KEY, JSON.stringify(user))
  } catch {
    await clearStoredSession().catch(() => undefined)
    throw new Error("No se pudo guardar la sesión en este dispositivo.")
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [offlineUser, setOfflineUser] = useState<MobileUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true

    async function restoreSession() {
      try {
        await initializeApiServerConfig()
        const offlineSession = await readOfflineSession()
        if (active) setOfflineUser(offlineSession?.user ?? null)

        const [storedToken, storedUser] = await Promise.all([
          sessionStorage.getItemAsync(TOKEN_KEY),
          sessionStorage.getItemAsync(USER_KEY),
        ])

        if (!storedToken || !storedUser) {
          if (storedToken || storedUser) await clearStoredSession()
          return
        }

        let cachedUser: MobileUser
        try {
          cachedUser = JSON.parse(storedUser) as MobileUser
          if (!cachedUser.id || !cachedUser.email) throw new Error("Invalid cached profile")
        } catch {
          await clearStoredSession()
          return
        }

        try {
          const response = await apiRequest<{ user: Partial<MobileUser> }>(
            "/api/mobile/v1/auth/session",
            { headers: { Authorization: `Bearer ${storedToken}` } },
          )
          const refreshedUser = { ...cachedUser, ...response.user }
          await sessionStorage.setItemAsync(USER_KEY, JSON.stringify(refreshedUser))
          if (active) {
            setToken(storedToken)
            setUser(refreshedUser)
          }
        } catch (error) {
          if (error instanceof MobileApiError && error.status === 401) {
            await clearStoredSession()
            return
          }
          if (active) {
            setToken(storedToken)
            setUser(cachedUser)
          }
        }
      } catch {
        if (active) {
          setToken(null)
          setUser(null)
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void restoreSession()
    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const response = await apiRequest<SessionResponse>("/api/mobile/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), password }),
    })

    if (!response.token || !response.user?.id) {
      throw new Error("El servidor devolvió una respuesta de sesión inválida.")
    }

    await saveSession(response.token, response.user)
    await clearOfflineSession().catch(() => undefined)
    setToken(response.token)
    setUser(response.user)
    setOfflineUser(null)
  }, [])

  const loginOffline = useCallback(async () => {
    const offlineSession = await readOfflineSession()
    if (!offlineSession) {
      setOfflineUser(null)
      throw new Error("No hay una sesión anterior guardada en este dispositivo.")
    }

    let restoredUser = offlineSession.user
    try {
      const response = await apiRequest<{ user: Partial<MobileUser> }>(
        "/api/mobile/v1/auth/session",
        { headers: { Authorization: `Bearer ${offlineSession.token}` } },
      )
      restoredUser = { ...restoredUser, ...response.user }
    } catch (error) {
      if (error instanceof MobileApiError && error.status === 401) {
        await clearOfflineSession().catch(() => undefined)
        setOfflineUser(null)
        throw new Error("La sesión guardada ya no es válida. Conéctate e inicia sesión nuevamente.")
      }
      if (!(error instanceof MobileApiError && error.code === "network")) throw error
    }

    await saveSession(offlineSession.token, restoredUser)
    await clearOfflineSession().catch(() => undefined)
    setToken(offlineSession.token)
    setUser(restoredUser)
    setOfflineUser(null)
  }, [])

  const logout = useCallback(async () => {
    await logoutOfflineSafe({
      token,
      preserveOfflineSession: async () => {
        if (!token || !user) throw new Error("No hay una sesión activa que guardar.")
        await saveOfflineSession(token, user)
      },
      clearLocalSession: clearStoredSession,
      clearOfflineSession,
      clearAuthState: () => {
        setToken(null)
        setUser(null)
      },
      onOfflineSessionPreserved: () => setOfflineUser(user),
      onOfflineSessionCleared: () => setOfflineUser(null),
      isNetworkError: (error) => error instanceof MobileApiError && error.code === "network",
      revokeRemoteSession: (sessionToken) =>
        apiRequest<{ success: boolean }>("/api/mobile/v1/auth/session", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${sessionToken}` },
        }),
    })
  }, [token, user])

  const value = useMemo(
    () => ({ user, token, offlineUser, isLoading, login, loginOffline, logout }),
    [user, token, offlineUser, isLoading, login, loginOffline, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth debe usarse dentro de AuthProvider")
  return context
}