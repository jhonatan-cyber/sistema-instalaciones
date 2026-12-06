"use client";

import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Plus, Tag } from "lucide-react";

interface BrandsHeaderProps {
  onNew: () => void;
  canCreate: boolean;
}

export function BrandsHeader({ onNew, canCreate }: BrandsHeaderProps) {
  return (
    <PageHeader
      title="Marcas"
      description="Gestiona las marcas de tus productos"
    >
      {canCreate && (
        <Button onClick={onNew} className="w-full rounded-full sm:w-auto">
          <Plus className="mr-2 h-4 w-4" />
          Nueva Marca
        </Button>
      )}
    </PageHeader>
  );
}
