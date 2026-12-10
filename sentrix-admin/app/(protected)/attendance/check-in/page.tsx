"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { CheckInDialog } from "@/components/attendance/check-in-dialog";
import { useAuth } from "@/lib/auth-context";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";

export default function AttendanceCheckInPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { canView, canCreate } = usePermissions();
  const [open, setOpen] = useState(true);

  useEffect(() => {
    setOpen(true);
  }, []);

  if (!canView("attendance") || !canCreate("attendance")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <PageHeader
          title="Registrar Entrada"
          description="Marca la asistencia del personal"
        />
        <Button
          variant="outline"
          onClick={() => router.push("/attendance")}
          className="rounded-full w-full sm:w-auto"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Asistencia
        </Button>
      </div>

      <CheckInDialog
        open={open}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          if (!nextOpen) {
            router.push("/attendance");
          }
        }}
        user={user}
        onSuccess={() => {
          setOpen(false);
          router.push("/attendance");
        }}
      />
    </div>
  );
}
