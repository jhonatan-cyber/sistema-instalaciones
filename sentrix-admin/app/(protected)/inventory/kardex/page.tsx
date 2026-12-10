"use client"

import { KardexContent } from "@/components/inventory/kardex-content"
import { usePermissions } from "@/hooks/use-permissions"
import { NoPermission } from "@/components/common/no-permission"

export default function KardexPage() {
  const { canView } = usePermissions()

  if (!canView("inventory")) {
    return <NoPermission />
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <KardexContent />
    </div>
  )
}
