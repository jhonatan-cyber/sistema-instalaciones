"use client";

import { useRouter } from "next/navigation";
import { ScheduleInstallationForm } from "@/components/installations/schedule-installation-form";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function NewInstallationPage() {
  const router = useRouter();
  const { canCreate } = usePermissions();

  if (!canCreate("installations")) {
    return <NoPermission />;
  }

  return (
    <ScheduleInstallationForm
      onSuccess={() => router.push("/installations")}
      onCancel={() => router.push("/installations")}
    />
  );
}
