import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { FadeIn } from "@/components/common/page-transition";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AdaptiveDashboard } from "@/components/dashboard/adaptive-dashboard";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardInitialData } from "@/lib/server/dashboard-data";
import { getDashboardSession } from "@/lib/server/dashboard-session";

// Depende de la cookie de sesión: siempre se renderiza por petición.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getDashboardSession();

  if (!session) {
    redirect("/login");
  }

  if (!session.canViewDashboard) {
    return (
      <div className="p-6">
        <PageHeader
          title="Dashboard"
          description="Panel de control y estadísticas"
        />
        <Alert variant="destructive" className="mt-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No tienes permisos para acceder al dashboard. Contacta al
            administrador para obtener los permisos necesarios.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Los usuarios con dashboard adaptativo no usan las consultas completas.
  if (!session.isAdmin) {
    return (
      <div className="space-y-4 md:space-y-6">
        <FadeIn delay={0.1} direction="left">
          <PageHeader
            title="Dashboard"
            description="Panel de control personalizado según tus permisos"
          />
        </FadeIn>

        <AdaptiveDashboard />
      </div>
    );
  }

  const { stats, charts, branches } = await getDashboardInitialData();

  return (
    <DashboardView
      initialStats={stats}
      initialCharts={charts}
      initialBranches={branches}
    />
  );
}
