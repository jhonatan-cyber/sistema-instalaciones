"use client";

import { Plus } from "lucide-react";
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";

interface VehiclesHeaderProps {
    onNew: () => void;
    canCreate?: boolean;
}

export function VehiclesHeader({ onNew, canCreate = true }: VehiclesHeaderProps) {
    return (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <PageHeader
                title="Vehículos"
                description="Gestiona la flota de vehículos de la empresa"
            />
            {canCreate && (
                <Button onClick={onNew} className="rounded-full w-full sm:w-auto">
                    <Plus className="mr-2 h-4 w-4" />
                    Nuevo Vehículo
                </Button>
            )}
        </div>
    );
}
