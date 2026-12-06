import type React from "react"
import type { Metadata, Viewport } from "next"
import { Suspense } from "react"
import "./globals.css"
import { AuthProvider } from "@/lib/auth-context"
import { Toaster } from "sonner"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { PWAInstallPrompt } from "@/components/pwa/pwa-install-prompt"
import { EnableNotificationsDialog } from "@/components/notifications/enable-notifications"
import { QueryProvider } from "@/components/providers/query-provider"
import { NotificationNavigation } from "@/components/notifications/notification-navigation"
import { WebVitals } from "@/app/_components/web-vitals"
import { MobileErrorBoundary } from "@/components/error-boundary"

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"),
  title: "Somme ERP",
  description: "Sistema ERP completo para gestión empresarial",
  generator: "Next.js",
  manifest: "/manifest.json",
  keywords: ["ERP", "gestión", "empresarial", "inventario", "ventas", "instalaciones"],
  authors: [
    { name: "Somme Team" }
  ],
  creator: "Somme Team",
  publisher: "Somme",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Somme ERP",
    startupImage: "/icons/manifest-icon-192.maskable.png",
  },
  icons: {
    icon: [
      { url: "/icons/manifest-icon-192.maskable.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/manifest-icon-512.maskable.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/favicon-196.png", sizes: "196x196", type: "image/png" }
    ],
    apple: [
      { url: "/icons/apple-icon-180.png", sizes: "180x180", type: "image/png" }
    ],
    shortcut: "/icons/favicon-196.png",
  },
  openGraph: {
    type: "website",
    siteName: "Somme ERP",
    title: "Somme ERP - Sistema de Gestión Empresarial",
    description: "Sistema ERP completo para gestión empresarial",
    images: [
      {
        url: "/icons/manifest-icon-512.maskable.png",
        width: 512,
        height: 512,
        alt: "Somme ERP Logo"
      }
    ]
  },
  twitter: {
    card: "summary",
    title: "Somme ERP",
    description: "Sistema ERP completo para gestión empresarial",
    images: "/icons/manifest-icon-512.maskable.png",
  },
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#3b82f6" },
    { media: "(prefers-color-scheme: dark)", color: "#1e40af" }
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className={`font-sans antialiased`}>
        <MobileErrorBoundary>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange={false}
          >
            <QueryProvider>
              <AuthProvider>
                {children}
                <PWAInstallPrompt />
                <Suspense fallback={null}>
                  <NotificationNavigation />
                </Suspense>
              </AuthProvider>
              <Toaster position="top-right" richColors />
            </QueryProvider>
          </ThemeProvider>
        </MobileErrorBoundary>
        <WebVitals />
      </body>
    </html>
  )
}
