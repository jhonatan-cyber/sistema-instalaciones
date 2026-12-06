import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Package, Edit, Trash2, Eye, Power, PowerOff } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { InstallationKit } from "@/lib/types";

interface InstallationKitsTableProps {
  kits: InstallationKit[];
  isLoading: boolean;
  onViewDetails: (kit: InstallationKit) => void;
  onEditKit: (kit: InstallationKit) => void;
  onToggleKitStatus: (kit: InstallationKit) => void;
  onDeleteKit: (kit: InstallationKit) => void;
}

export function InstallationKitsTable({
  kits,
  isLoading,
  onViewDetails,
  onEditKit,
  onToggleKitStatus,
  onDeleteKit,
}: InstallationKitsTableProps) {
  const { hasPermission } = useAuth();

  const canView = hasPermission("installation_kits", "view");
  const canEdit = hasPermission("installation_kits", "edit");
  const canDelete = hasPermission("installation_kits", "delete");
  const canToggleStatus = hasPermission("installation_kits", "edit");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">
            Cargando kits de instalación...
          </p>
        </div>
      </div>
    );
  }

  if (kits.length === 0) {
    return (
      <div className="text-center py-12">
        <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold mb-2">No se encontraron kits</h3>
        <p className="text-muted-foreground">
          No hay kits de instalación disponibles.
        </p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kits de Instalación</CardTitle>
        <CardDescription>
          Lista completa de kits de instalación disponibles
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Precio</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Garantía</TableHead>
              <TableHead>Instalación</TableHead>
              <TableHead>Componentes</TableHead>
              <TableHead>Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {kits.map((kit) => (
              <TableRow key={kit.id}>
                <TableCell className="font-medium">{kit.name}</TableCell>
                <TableCell>Bs {kit.price.toLocaleString()}</TableCell>
                <TableCell>
                  <Badge
                    variant={kit.status === "active" ? "default" : "secondary"}
                  >
                    {kit.status === "active"
                      ? "Activo"
                      : kit.status === "inactive"
                        ? "Inactivo"
                        : "Discontinuado"}
                  </Badge>
                </TableCell>
                <TableCell>{kit.warranty || "N/A"}</TableCell>
                <TableCell>
                  <Badge
                    variant={kit.installationIncluded ? "default" : "secondary"}
                  >
                    {kit.installationIncluded ? "Incluida" : "No incluida"}
                  </Badge>
                </TableCell>
                <TableCell>{kit.components.length}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {canView && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onViewDetails(kit)}
                        className="h-8 w-8 p-0 rounded-full"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onEditKit(kit)}
                        className="h-8 w-8 p-0 rounded-full"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    {canToggleStatus && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onToggleKitStatus(kit)}
                        className="h-8 w-8 p-0 rounded-full"
                      >
                        {kit.status === "active" ? (
                          <PowerOff className="h-4 w-4" />
                        ) : (
                          <Power className="h-4 w-4" />
                        )}
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onDeleteKit(kit)}
                        className="h-8 w-8 p-0 rounded-full"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
