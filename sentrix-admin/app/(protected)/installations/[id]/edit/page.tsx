"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { ScheduleInstallationForm } from "@/components/installations/schedule-installation-form";
import { apiFetchJson } from "@/lib/api-config";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import { toast } from "sonner";
import { logger } from "@/lib/server/logger";
import { InstallationResponse } from "@/modules/installations/application/ports/installation-repository";

export default function EditInstallationPage() {
  const params = useParams();
  const router = useRouter();
  const { canEdit } = usePermissions();
  const installationId = params.id as string;

  const [installation, setInstallation] = useState<InstallationResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadInstallation();
  }, [installationId]);

  async function loadInstallation() {
    try {
      setIsLoading(true);
      const data = await apiFetchJson<InstallationResponse>(
        `/api/installations/${installationId}`,
      );
      setInstallation(data);
    } catch (error) {
      logger.error("Error loading installation:", error);
      toast.error("Error al cargar la instalación");
      router.push("/installations");
    } finally {
      setIsLoading(false);
    }
  }

  if (!canEdit("installations")) {
    return <NoPermission />;
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <Skeleton className="h-[600px] w-full rounded-xl" />
      </div>
    );
  }

  if (!installation) {
    return null;
  }

  return (
    <ScheduleInstallationForm
      saleId={installation.saleId || installation.id}
      defaultDate={
        installation.scheduledAt
          ? new Date(installation.scheduledAt)
          : null
      }
      existingData={installation}
      isRescheduling
      onSuccess={() => router.push("/installations")}
      onCancel={() => router.push(`/installations/${installationId}`)}
    />
  );
}
