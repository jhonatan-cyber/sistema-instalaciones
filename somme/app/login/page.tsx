"use client";

import type React from "react";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  AlertCircle,
  Loader2,
  Mail,
  Lock,
  Building2,
  ShieldCheck,
  Eye,
  EyeOff,
  Users,
} from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await login(email, password);
      setIsExiting(true);

      setTimeout(() => {
        router.push("/dashboard");
      }, 400);
    } catch (err) {
      setError("Credenciales inválidas. Por favor intenta de nuevo.");
      setIsLoading(false);
    }
  };

  const quickLogin = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={
        isExiting
          ? {
              opacity: 0,
              scale: 1.05,
              transition: { duration: 0.4, ease: "easeInOut" },
            }
          : {
              opacity: 1,
              scale: 1,
              transition: { duration: 0.5, ease: "easeOut" },
            }
      }
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4"
    >
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
        className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center"
      >
        {/* Left Side - Branding */}
        <div className="hidden lg:flex flex-col justify-center space-y-6 px-8">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <Image
                src="/img/logo.webp"
                alt="Somme Logo"
                width={64}
                height={64}
                priority
                className="rounded-xl shadow-lg"
              />
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent uppercase">
                  SOMME
                </h1>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Technology
                </p>
              </div>
            </div>
            <p className="text-xl text-muted-foreground">
              Gestiona tu negocio de manera eficiente y profesional
            </p>
          </div>

          <div className="space-y-4 pt-8">
            <div className="flex items-start gap-4 p-4 rounded-lg bg-white/50 dark:bg-slate-800/50 backdrop-blur">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Seguro y Confiable</h3>
                <p className="text-sm text-muted-foreground">
                  Tus datos protegidos con los más altos estándares de seguridad
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 rounded-lg bg-white/50 dark:bg-slate-800/50 backdrop-blur">
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <Building2 className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Todo en un Solo Lugar</h3>
                <p className="text-sm text-muted-foreground">
                  Ventas, compras, inventario y más en una sola plataforma
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-4 rounded-lg bg-white/50 dark:bg-slate-800/50 backdrop-blur">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Users className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <h3 className="font-semibold mb-1">Nuestro Equipo</h3>
                <p className="text-sm text-muted-foreground">
                  Un equipo de profesionales dedicados a hacer crecer tu negocio
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side - Login Form */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
        >
          <Card className="w-full shadow-2xl border-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur">
            <div className="p-8 lg:p-10">
              <div className="mb-8 text-center">
                <div className="flex lg:hidden items-center gap-3 mb-4 justify-center">
                  <Image
                    src="/img/logo.webp"
                    alt="Somme Logo"
                    width={40}
                    height={40}
                    priority
                    className="rounded-lg"
                  />
                  <div className="text-center">
                    <h1 className="text-2xl font-bold uppercase">SOMME</h1>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      Technology
                    </p>
                  </div>
                </div>
                <h2 className="text-3xl font-bold mb-2">Bienvenido</h2>
                <p className="text-muted-foreground">
                  Inicia sesión para continuar
                </p>
              </div>

              {error && (
                <div className="mb-6 flex gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm animate-in fade-in slide-in-from-top-2">
                  <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
                  <p>{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="block text-sm font-medium">
                    Correo Electrónico
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      type="email"
                      placeholder="usuario@correo.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      className="pl-10 h-11 rounded-full"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium">
                    Contraseña
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={isLoading}
                      className="pl-10 pr-10 h-11 rounded-full"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      disabled={isLoading}
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 text-base rounded-full"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin mr-2" />
                      Iniciando sesión...
                    </>
                  ) : (
                    "Iniciar Sesión"
                  )}
                </Button>
              </form>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword((prev) => !prev);
                  }}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  {showForgotPassword
                    ? "Ocultar recuperacion"
                    : "¿Olvidaste tu contrasena?"}
                </button>
              </div>

              {showForgotPassword && (
                <div className="mt-4 rounded-xl border border-border/60 bg-muted/30 p-4">
                  <p className="text-sm font-medium">Recuperar acceso</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Solicita a un administrador que restablezca tu
                    contrase&#241;a desde el m&#243;dulo Usuarios. Por
                    seguridad, el correo o el CI por s&#237; solos no permiten
                    restablecerla.
                  </p>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
