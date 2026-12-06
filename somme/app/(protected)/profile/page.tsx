"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { User, Mail, Phone, MapPin, Calendar, Shield, Edit, Key } from "lucide-react"
import { UserDialog } from "@/components/users/user-form-dialog"
import { PasswordChangeDialog } from "@/components/profile/password-change-dialog"

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false)

  // Función para manejar la actualización exitosa del perfil
  const handleProfileUpdate = (updatedUser?: Parameters<typeof updateUser>[0]) => {
    if (updatedUser && updateUser) {
      updateUser(updatedUser)
    }
    setIsEditDialogOpen(false)
  }

  if (!user) {
    return <div className="p-6">Cargando...</div>
  }

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Mi Perfil</h1>
          <p className="text-muted-foreground">Gestiona tu información personal y preferencias</p>
        </div>
        <Button onClick={() => setIsEditDialogOpen(true)} className="rounded-full">
          <Edit className="mr-2 h-4 w-4" />
          Editar Perfil
        </Button>
      </div>

      {/* Información Principal */}
      <Card>
        <CardHeader>
          <CardTitle>Información Personal</CardTitle>
          <CardDescription>Tus datos básicos y de contacto</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-6">
            <Avatar className="h-20 w-20">
              <AvatarImage src={user.image || ""} alt={`${user.firstName} ${user.lastName}`} />
              <AvatarFallback className="text-lg">
                {user.firstName?.charAt(0).toUpperCase()}{user.lastName?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{user.firstName} {user.lastName}</p>
                    <p className="text-sm text-muted-foreground">Nombre completo</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{user.email}</p>
                    <p className="text-sm text-muted-foreground">Correo electrónico</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{user.phone || "No especificado"}</p>
                    <p className="text-sm text-muted-foreground">Teléfono</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{user.address || "No especificada"}</p>
                    <p className="text-sm text-muted-foreground">Dirección</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="font-medium">{user.ci || "No especificado"}</p>
                    <p className="text-sm text-muted-foreground">Cédula de Identidad</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                      {user.role || "Sin rol"}
                    </Badge>
                    <p className="text-sm text-muted-foreground">Rol en el sistema</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs para configuraciones adicionales */}
      <Tabs defaultValue="account" className="space-y-4">
        <div className="flex justify-center">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="account" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Cuenta
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Seguridad
            </TabsTrigger>
            <TabsTrigger value="activity" className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Actividad
            </TabsTrigger>
          </TabsList>
        </div>
        
        <TabsContent value="account" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración de Cuenta</CardTitle>
              <CardDescription>Preferencias y configuraciones de tu cuenta</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Estado de la cuenta</p>
                  <p className="text-sm text-muted-foreground">Estado actual de tu cuenta en el sistema</p>
                </div>
                <Badge variant={user.status === "active" ? "default" : "destructive"}>
                  {user.status === "active" ? "Activo" : "Inactivo"}
                </Badge>
              </div>
              
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Fecha de creación</p>
                  <p className="text-sm text-muted-foreground">Cuándo se creó tu cuenta</p>
                </div>
                <p className="text-sm">
                  {user.createdAt ? new Date(user.createdAt).toLocaleDateString('es-ES') : "No disponible"}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Seguridad</CardTitle>
              <CardDescription>Gestiona la seguridad de tu cuenta</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Contraseña</p>
                  <p className="text-sm text-muted-foreground">Última vez cambiada: Hace mucho tiempo</p>
                </div>
                <Button variant="outline" onClick={() => setIsPasswordDialogOpen(true)} className="rounded-full">
                  <Key className="mr-2 h-4 w-4" />
                  Cambiar Contraseña
                </Button>
              </div>
              
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Autenticación de dos factores</p>
                  <p className="text-sm text-muted-foreground">Añade una capa extra de seguridad</p>
                </div>
                <Button variant="outline" disabled>
                  Configurar (Próximamente)
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="activity" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Actividad Reciente</CardTitle>
              <CardDescription>Tus actividades recientes en el sistema</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <p>No hay actividad reciente para mostrar.</p>
                <p className="text-sm">Tu actividad aparecerá aquí a medida que uses el sistema.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Diálogos */}
      <UserDialog 
        open={isEditDialogOpen} 
        onOpenChange={setIsEditDialogOpen}
        user={user}
        onSuccess={handleProfileUpdate}
      />
      
      <PasswordChangeDialog 
        open={isPasswordDialogOpen} 
        onOpenChange={setIsPasswordDialogOpen}
      />
    </div>
  )
}
