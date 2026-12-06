import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { 
  Shield, 
  Lock, 
  Key, 
  Eye, 
  EyeOff, 
  Smartphone,
  Mail,
  Download,
  Trash2,
  History,
  Fingerprint,
  ShieldCheck,
  AlertTriangle,
  CheckCircle,
  Clock,
  UserCheck,
  Database,
  FileText,
  Activity,
  Monitor,
  Tablet,
  Globe
} from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/lib/auth-context"

// Interfaz para sesiones activas
interface ActiveSession {
  id: string
  sessionId: string
  device: string
  browser: string
  location: string
  lastActive: string
  ipAddress: string
  current: boolean
  createdAt: string
  expiresAt: string
  deviceInfo?: {
    browser: string
    version: string
    os: string
    device: string
    mobile: boolean
    desktop: boolean
  }
}

interface PrivacySecuritySettings {
  // Seguridad de Cuenta
  twoFactorEnabled: boolean
  sessionTimeout: number
  requirePasswordChange: boolean
  passwordChangeDays: number
  
  // Privacidad
  profileVisibility: "public" | "private" | "team"
  showEmail: boolean
  showPhone: boolean
  dataSharing: boolean
  
  // Actividad y Sesiones
  loginNotifications: boolean
  suspiciousActivityAlert: boolean
  sessionManagement: boolean
  
  // Datos y Exportacion
  dataExport: boolean
  accountDeletion: boolean
  dataRetention: number
}

const DEFAULT_PRIVACY_SETTINGS: PrivacySecuritySettings = {
  twoFactorEnabled: false,
  sessionTimeout: 30,
  requirePasswordChange: false,
  passwordChangeDays: 90,
  profileVisibility: "team",
  showEmail: false,
  showPhone: false,
  dataSharing: false,
  loginNotifications: true,
  suspiciousActivityAlert: true,
  sessionManagement: true,
  dataExport: true,
  accountDeletion: false,
  dataRetention: 365,
}

function normalizePrivacySettings(input: unknown): PrivacySecuritySettings {
  if (!input || typeof input !== "object") {
    return { ...DEFAULT_PRIVACY_SETTINGS }
  }

  return {
    ...DEFAULT_PRIVACY_SETTINGS,
    ...(input as Partial<PrivacySecuritySettings>),
  }
}

export function PrivacySecuritySettings() {
  const { user } = useAuth()
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([])
  const [isLoadingSessions, setIsLoadingSessions] = useState(false)
  const [show2FADialog, setShow2FADialog] = useState(false)
  const [twoFactorSecret, setTwoFactorSecret] = useState('')
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [verificationCode, setVerificationCode] = useState('')
  const [isSettingUp2FA, setIsSettingUp2FA] = useState(false)
  const [settings, setSettings] = useState<PrivacySecuritySettings>({ ...DEFAULT_PRIVACY_SETTINGS })

  // Cargar sesiones activas desde el backend
  useEffect(() => {
    if (settings.sessionManagement && user) {
      loadActiveSessions()
    }
  }, [settings.sessionManagement, user])

  const loadActiveSessions = async () => {
    if (!user) return
    
    setIsLoadingSessions(true)
    try {
      const response = await fetch('/api/sessions/active', {
        credentials: 'include',
      })
      
      if (response.ok) {
        const data = await response.json()
        setActiveSessions(data.data || [])
      } else {
        setActiveSessions([])
      }
    } catch (error) {
      setActiveSessions([])
    } finally {
      setIsLoadingSessions(false)
    }
  }

  const handleRevokeSession = async (sessionToRevoke: ActiveSession) => {
    if (!user) return
    
    try {
      const response = await fetch('/api/sessions/active', {
        method: 'DELETE',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: sessionToRevoke.sessionId
        })
      })
      
      if (response.ok) {
        setActiveSessions(prev => prev.filter(session => session.id !== sessionToRevoke.id))
        toast.success("Sesion revocada", {
          description: "La sesion ha sido cerrada exitosamente",
        })
      } else {
        const error = await response.json()
        toast.error("Error al revocar sesion", {
          description: error.error || "Ocurrio un error",
        })
      }
    } catch (error) {
      toast.error("Error al revocar sesion")
    }
  }

  const handleRevokeAllSessions = async () => {
    if (!user) return
    
    if (!confirm("¿Estas seguro de que deseas cerrar todas las demas sesiones? Esta accion no se puede deshacer.")) {
      return
    }
    
    try {
      const response = await fetch('/api/sessions/active', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        }
      })
      
      if (response.ok) {
        const result = await response.json()
        loadActiveSessions() // Recargar sesiones
        toast.success("Sesiones cerradas", {
          description: result.message || "Todas las demas sesiones han sido cerradas",
        })
      } else {
        const error = await response.json()
        toast.error("Error al cerrar sesiones", {
          description: error.error || "Ocurrio un error",
        })
      }
    } catch (error) {
      toast.error("Error al cerrar sesiones")
    }
  }

  const handleEnable2FA = async () => {
    if (!user) return
    
    setIsSettingUp2FA(true)
    try {
      const response = await fetch('/api/users/enable-2fa', {
        method: 'POST',
      })
      
      if (response.ok) {
        const result = await response.json()
        setTwoFactorSecret(result.data.secret)
        setQrCodeUrl(result.data.qrCode)
        setShow2FADialog(true)
      } else {
        const error = await response.json()
        toast.error("Error al configurar 2FA", {
          description: error.error || "No se pudo iniciar la configuracion",
        })
      }
    } catch (error) {
      toast.error("Error al configurar 2FA")
    } finally {
      setIsSettingUp2FA(false)
    }
  }

  const handleVerify2FA = async () => {
    if (!user || !verificationCode) return
    
    try {
      const response = await fetch('/api/users/enable-2fa', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: verificationCode
        })
      })
      
      if (response.ok) {
        const result = await response.json()
        updateSetting('twoFactorEnabled', true)
        setShow2FADialog(false)
        setVerificationCode('')
        setTwoFactorSecret('')
        setQrCodeUrl('')
        toast.success("2FA Habilitado", {
          description: result.message || "La autenticacion de dos factores ha sido habilitada",
        })
      } else {
        const error = await response.json()
        toast.error("Error al verificar codigo", {
          description: error.error || "Codigo de verificacion incorrecto",
        })
      }
    } catch (error) {
      toast.error("Error al verificar codigo")
    }
  }

  const handleDisable2FA = async () => {
    if (!user) return
    
    const password = prompt("Para deshabilitar 2FA, ingresa tu contrasena:")
    if (!password) return
    
    try {
      const response = await fetch('/api/users/enable-2fa', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          password: password
        })
      })
      
      if (response.ok) {
        const result = await response.json()
        updateSetting('twoFactorEnabled', false)
        toast.success("2FA Deshabilitado", {
          description: result.message || "La autenticacion de dos factores ha sido deshabilitada",
        })
      } else {
        const error = await response.json()
        toast.error("Error al deshabilitar 2FA", {
          description: error.error || "No se pudo deshabilitar 2FA",
        })
      }
    } catch (error) {
      toast.error("Error al deshabilitar 2FA")
    }
  }

  useEffect(() => {
    // Cargar configuraciones guardadas del backend
    const loadSettings = async () => {
      if (!user) return
      
      try {
        const response = await fetch('/api/users/privacy-settings')
        
        if (response.ok) {
          const result = await response.json()
          if (result.data) {
            const normalized = normalizePrivacySettings(result.data)
            setSettings(normalized)
            localStorage.setItem("privacySecuritySettings", JSON.stringify(normalized))
          }
        } else {
          // Si falla el backend, cargar desde localStorage
          const savedSettings = localStorage.getItem("privacySecuritySettings")
          if (savedSettings) {
            setSettings(normalizePrivacySettings(JSON.parse(savedSettings)))
          }
        }
      } catch (error) {
        // Fallback a localStorage
        const savedSettings = localStorage.getItem("privacySecuritySettings")
        if (savedSettings) {
          setSettings(normalizePrivacySettings(JSON.parse(savedSettings)))
        }
      }
    }

    loadSettings()
  }, [user])

  const handleSaveSettings = async () => {
    if (!user) {
      toast.error("Usuario no autenticado")
      return
    }

    setIsSaving(true)
    try {
      // Guardar en backend
      const response = await fetch('/api/users/privacy-settings', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings)
      })
      
      if (response.ok) {
        const result = await response.json()
        
        // Tambien guardar en localStorage como backup
        localStorage.setItem("privacySecuritySettings", JSON.stringify(settings))
        
        toast.success("Configuraciones de seguridad guardadas", {
          description: result.message || "Tus preferencias de privacidad y seguridad han sido actualizadas",
        })
      } else {
        const error = await response.json()
        toast.error("Error al guardar configuraciones", {
          description: error.error || "No se pudieron guardar las configuraciones",
        })
      }
    } catch (error) {
      toast.error("Error al guardar configuraciones")
    } finally {
      setIsSaving(false)
    }
  }

  const handleExportData = async () => {
    setIsExporting(true)
    try {
      // Obtener datos reales del usuario desde la API
      const response = await fetch('/api/users/export-data')
      
      let userData = {}
      
      if (response.ok) {
        userData = await response.json()
      } else {
        // Si la API no existe, usar datos del auth context
        userData = {
          profile: {
            id: user?.id,
            firstName: user?.firstName,
            lastName: user?.lastName,
            email: user?.email,
            ci: user?.ci,
            address: user?.address,
            phone: user?.phone,
            image: user?.image,
            status: user?.status,
            roleId: user?.roleId,
            createdAt: user?.createdAt
          },
          settings: settings,
          exportDate: new Date().toISOString(),
          version: "1.0"
        }
      }
      
      // Crear archivo de exportacion
      const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `user-data-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      toast.success("Datos exportados exitosamente", {
        description: "Tu informacion personal ha sido descargada",
      })
    } catch (error) {
      toast.error("Error al exportar datos")
    } finally {
      setIsExporting(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (!user) {
      toast.error("Usuario no autenticado")
      return
    }

    // Pedir contrasena y confirmacion
    const password = prompt("Para eliminar tu cuenta, ingresa tu contrasena:")
    if (!password) {
      return
    }

    const confirmation = prompt("Escribe 'DELETE_MY_ACCOUNT' para confirmar la eliminacion permanente:")
    if (confirmation !== "DELETE_MY_ACCOUNT") {
      toast.error("Confirmacion incorrecta. La eliminacion ha sido cancelada.")
      return
    }
    
    setIsDeleting(true)
    try {
      const response = await fetch('/api/users/delete-account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          password: password,
          confirmation: confirmation
        })
      })
      
      if (response.ok) {
        toast.success("Cuenta eliminada", {
          description: "Tu cuenta ha sido eliminada permanentemente",
        })
        
        // Limpiar localStorage y redirigir
        localStorage.removeItem("currentUser")
        setTimeout(() => {
          window.location.href = "/login"
        }, 2000)
      } else {
        const error = await response.json()
        toast.error("Error al eliminar cuenta", {
          description: error.error || "No se pudo eliminar la cuenta",
        })
      }
    } catch (error) {
      toast.error("Error al eliminar cuenta")
    } finally {
      setIsDeleting(false)
    }
  }

  const updateSetting = <K extends keyof PrivacySecuritySettings>(key: K, value: PrivacySecuritySettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  useEffect(() => {
    const onSaveAll = () => {
      void handleSaveSettings()
    }
    window.addEventListener("settings-save-all", onSaveAll)
    return () => window.removeEventListener("settings-save-all", onSaveAll)
  })

  const handleResetSettings = () => {
    const reset = { ...DEFAULT_PRIVACY_SETTINGS }
    setSettings(reset)
    localStorage.setItem("privacySecuritySettings", JSON.stringify(reset))
    toast.success("Configuracion restablecida")
  }

  const visibilityOptions = [
    { value: "public", label: "Publico", description: "Todos pueden ver tu perfil" },
    { value: "team", label: "Equipo", description: "Solo miembros de tu equipo" },
    { value: "private", label: "Privado", description: "Solo tu puedes ver tu perfil" },
  ]

  const sessionTimeoutOptions = [
    { value: 15, label: "15 minutos" },
    { value: 30, label: "30 minutos" },
    { value: 60, label: "1 hora" },
    { value: 120, label: "2 horas" },
    { value: 240, label: "4 horas" },
  ]

  const passwordChangeOptions = [
    { value: 30, label: "30 dias" },
    { value: 60, label: "60 dias" },
    { value: 90, label: "90 dias" },
    { value: 180, label: "180 dias" },
    { value: 365, label: "1 ano" },
  ]

  const dataRetentionOptions = [
    { value: 30, label: "30 dias" },
    { value: 90, label: "90 dias" },
    { value: 180, label: "180 dias" },
    { value: 365, label: "1 ano" },
    { value: 730, label: "2 anos" },
  ]

  return (
    <div className="space-y-6">
      {/* Seguridad de Cuenta */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Seguridad de Cuenta
          </CardTitle>
          <CardDescription>
            Configura las opciones de seguridad para proteger tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="twoFactorEnabled">Autenticacion de Dos Factores</Label>
                <p className="text-sm text-muted-foreground">
                  Anade una capa extra de seguridad a tu cuenta
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="twoFactorEnabled"
                  checked={settings.twoFactorEnabled}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      handleEnable2FA()
                    } else {
                      handleDisable2FA()
                    }
                  }}
                />
                {settings.twoFactorEnabled && (
                  <Badge variant="default" className="text-xs">
                    Activo
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="loginNotifications">Notificaciones de Inicio</Label>
                <p className="text-sm text-muted-foreground">
                  Recibe alertas cuando inicies sesion en nuevos dispositivos
                </p>
              </div>
              <Switch
                id="loginNotifications"
                checked={settings.loginNotifications}
                onCheckedChange={(checked) => updateSetting("loginNotifications", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="suspiciousActivityAlert">Alertas de Actividad Sospechosa</Label>
                <p className="text-sm text-muted-foreground">
                  Notifica sobre actividades inusuales en tu cuenta
                </p>
              </div>
              <Switch
                id="suspiciousActivityAlert"
                checked={settings.suspiciousActivityAlert}
                onCheckedChange={(checked) => updateSetting("suspiciousActivityAlert", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="requirePasswordChange">Cambiar Contrasena Periodicamente</Label>
                <p className="text-sm text-muted-foreground">
                  Requiere actualizar tu contrasena cada cierto tiempo
                </p>
              </div>
              <Switch
                id="requirePasswordChange"
                checked={settings.requirePasswordChange}
                onCheckedChange={(checked) => updateSetting("requirePasswordChange", checked)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sessionTimeout">Tiempo de Espera de Sesion</Label>
              <Select
                value={settings.sessionTimeout.toString()}
                onValueChange={(value) => updateSetting("sessionTimeout", parseInt(value))}
              >
                <SelectTrigger className="rounded-full">
                  <SelectValue placeholder="Selecciona tiempo de espera" />
                </SelectTrigger>
                <SelectContent>
                  {sessionTimeoutOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {settings.requirePasswordChange && (
              <div className="space-y-2">
                <Label htmlFor="passwordChangeDays">Frecuencia de Cambio</Label>
                <Select
                  value={settings.passwordChangeDays.toString()}
                  onValueChange={(value) => updateSetting("passwordChangeDays", parseInt(value))}
                >
                  <SelectTrigger className="rounded-full">
                    <SelectValue placeholder="Selecciona frecuencia" />
                  </SelectTrigger>
                  <SelectContent>
                    {passwordChangeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value.toString()}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Privacidad */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Privacidad
          </CardTitle>
          <CardDescription>
            Controla quien puede ver tu informacion y como se comparte
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="profileVisibility">Visibilidad del Perfil</Label>
            <Select
              value={settings.profileVisibility}
              onValueChange={(value) => updateSetting("profileVisibility", value as PrivacySecuritySettings["profileVisibility"])}
            >
              <SelectTrigger className="rounded-full">
                <SelectValue placeholder="Selecciona visibilidad" />
              </SelectTrigger>
              <SelectContent>
                {visibilityOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    <div className="flex flex-col">
                      <span>{option.label}</span>
                      <span className="text-xs text-muted-foreground">{option.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="showEmail">Mostrar Email</Label>
                <p className="text-sm text-muted-foreground">
                  Permitir que otros vean tu direccion de email
                </p>
              </div>
              <Switch
                id="showEmail"
                checked={settings.showEmail}
                onCheckedChange={(checked) => updateSetting("showEmail", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="showPhone">Mostrar Telefono</Label>
                <p className="text-sm text-muted-foreground">
                  Permitir que otros vean tu numero de telefono
                </p>
              </div>
              <Switch
                id="showPhone"
                checked={settings.showPhone}
                onCheckedChange={(checked) => updateSetting("showPhone", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="dataSharing">Compartir Datos Analiticos</Label>
                <p className="text-sm text-muted-foreground">
                  Ayudarnos a mejorar compartiendo datos de uso anonimos
                </p>
              </div>
              <Switch
                id="dataSharing"
                checked={settings.dataSharing}
                onCheckedChange={(checked) => updateSetting("dataSharing", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="sessionManagement">Gestion de Sesiones</Label>
                <p className="text-sm text-muted-foreground">
                  Permitir ver y cerrar sesiones activas
                </p>
              </div>
              <Switch
                id="sessionManagement"
                checked={settings.sessionManagement}
                onCheckedChange={(checked) => updateSetting("sessionManagement", checked)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sesiones Activas */}
      {settings.sessionManagement && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Sesiones Activas
            </CardTitle>
            <CardDescription>
              Gestiona las sesiones activas en tus dispositivos
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoadingSessions ? (
              <div className="text-center py-8 text-muted-foreground">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current mx-auto mb-2"></div>
                <p>Cargando sesiones activas...</p>
              </div>
            ) : activeSessions.length > 0 ? (
              <>
                <div className="flex justify-between items-center mb-4">
                  <p className="text-sm text-muted-foreground">
                    {activeSessions.length} sesion(es) activa(s)
                  </p>
                  {activeSessions.length > 1 && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleRevokeAllSessions}
                    >
                      Cerrar todas las demas sesiones
                    </Button>
                  )}
                </div>
                {activeSessions.map((session: ActiveSession) => (
                  <div key={session.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-muted">
                        {session.device?.includes('iPhone') || session.device?.includes('Android') ? (
                          <Smartphone className="h-5 w-5 text-muted-foreground" />
                        ) : session.device?.includes('iPad') || session.device?.includes('Tablet') ? (
                          <Tablet className="h-5 w-5 text-muted-foreground" />
                        ) : (
                          <Monitor className="h-5 w-5 text-muted-foreground" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium truncate">{session.device || 'Dispositivo desconocido'}</p>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Globe className="h-3 w-3" />
                            {session.location || 'Ubicacion desconocida'}
                          </span>
                          <span className="hidden sm:inline"> - </span>
                          <span>{session.browser || 'Navegador desconocido'}</span>
                          <span className="hidden sm:inline"> - </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {session.lastActive || 'Desconocido'}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          IP: {session.ipAddress || '127.0.0.1'}  -  ID: {session.sessionId?.substring(0, 12) || 'Unknown'}...
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {session.current && (
                        <Badge variant="default" className="shrink-0">
                          Sesion Actual
                        </Badge>
                      )}
                      {!session.current && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleRevokeSession(session)}
                          className="shrink-0"
                        >
                          Cerrar Sesion
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No hay sesiones activas</p>
                <p className="text-xs mt-1">Las sesiones apareceran aqui cuando inicies sesion</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Gestion de Datos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Gestion de Datos
          </CardTitle>
          <CardDescription>
            Controla tus datos personales y tu cuenta
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="dataRetention">Retencion de Datos</Label>
            <Select
              value={settings.dataRetention.toString()}
              onValueChange={(value) => updateSetting("dataRetention", parseInt(value))}
            >
              <SelectTrigger className="rounded-full">
                <SelectValue placeholder="Selecciona periodo de retencion" />
              </SelectTrigger>
              <SelectContent>
                {dataRetentionOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value.toString()}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="dataExport">Exportar Datos</Label>
                <p className="text-sm text-muted-foreground">
                  Descargar una copia de tu informacion personal
                </p>
              </div>
              <Switch
                id="dataExport"
                checked={settings.dataExport}
                onCheckedChange={(checked) => updateSetting("dataExport", checked)}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="accountDeletion">Eliminar Cuenta</Label>
                <p className="text-sm text-muted-foreground">
                  Permite la eliminacion permanente de tu cuenta
                </p>
              </div>
              <Switch
                id="accountDeletion"
                checked={settings.accountDeletion}
                onCheckedChange={(checked) => updateSetting("accountDeletion", checked)}
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-4">
            <Button 
              variant="outline" 
              onClick={handleExportData}
              disabled={!settings.dataExport || isExporting}
              className="flex items-center gap-2"
            >
              {isExporting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Exportando...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  Exportar Mis Datos
                </>
              )}
            </Button>

            {settings.accountDeletion && (
              <Button 
                variant="destructive" 
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="flex items-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Eliminando...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Eliminar Cuenta
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Botones de Accion */}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={handleResetSettings} className="rounded-full">
          Restablecer
        </Button>
        <Button onClick={handleSaveSettings} disabled={isSaving} className="rounded-full">
          {isSaving ? (
            <>
              <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Guardando...
            </>
          ) : (
            <>
              <Shield className="mr-2 h-4 w-4" />
              Guardar Configuracion
            </>
          )}
        </Button>
      </div>

      {/* Dialogo de Configuracion 2FA */}
      <Dialog open={show2FADialog} onOpenChange={setShow2FADialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Configurar Autenticacion de Dos Factores
            </DialogTitle>
            <DialogDescription>
              Escanea el codigo QR con tu aplicacion de autenticacion (Google Authenticator, Authy, etc.)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {qrCodeUrl && (
              <div className="flex justify-center">
                <img 
                  src={qrCodeUrl} 
                  alt="Codigo QR 2FA" 
                  className="w-48 h-48 border rounded-lg"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="verificationCode">Codigo de Verificacion</Label>
              <Input
                id="verificationCode"
                placeholder="000000"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                maxLength={6}
                className="text-center text-lg font-mono"
              />
            </div>

            {twoFactorSecret && (
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">
                  O ingresa manualmente este codigo:
                </Label>
                <div className="p-2 bg-muted rounded text-xs font-mono break-all">
                  {twoFactorSecret}
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShow2FADialog(false)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button 
                onClick={handleVerify2FA}
                disabled={!verificationCode || verificationCode.length !== 6}
                className="flex-1"
              >
                Verificar y Activar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}



