import type { FormEvent } from "react";
import { Eye, FileSpreadsheet, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatDate,
  formatProjectType,
  getStatusMeta,
  STATUS_OPTIONS,
} from "./quote-requests-model";
import type {
  QuoteRequestRecord,
  QuoteRequestStatus,
} from "./quote-requests-model";

export function QuoteRequestList({
  isExporting,
  isLoading,
  isRefreshing,
  onExport,
  onRefresh,
  onSearchChange,
  onSearchSubmit,
  onSelectRequest,
  onStatusChange,
  requests,
  search,
  statusFilter,
}: {
  isExporting: boolean;
  isLoading: boolean;
  isRefreshing: boolean;
  onExport: () => void;
  onRefresh: () => void;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSelectRequest: (request: QuoteRequestRecord) => void;
  onStatusChange: (status: QuoteRequestStatus | "all") => void;
  requests: QuoteRequestRecord[];
  search: string;
  statusFilter: QuoteRequestStatus | "all";
}) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <form onSubmit={onSearchSubmit} className="flex flex-1 gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Buscar por codigo, cliente, email o empresa"
                className="pl-10"
              />
            </div>
            <Button type="submit" disabled={isLoading || isRefreshing}>
              Buscar
            </Button>
          </form>

          <div className="flex w-full gap-3 lg:w-auto">
            <Select
              value={statusFilter}
              onValueChange={(value) =>
                onStatusChange(value as QuoteRequestStatus | "all")
              }
            >
              <SelectTrigger className="w-full lg:w-[220px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={onRefresh}
              disabled={isLoading || isRefreshing}
            >
              {isRefreshing ? "Actualizando..." : "Actualizar"}
            </Button>
            <Button
              variant="outline"
              onClick={onExport}
              disabled={isLoading || isExporting || requests.length === 0}
            >
              <FileSpreadsheet className="mr-2 h-4 w-4" />
              {isExporting ? "Exportando..." : "Exportar Excel"}
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Codigo</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Proyecto</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-muted-foreground"
                  >
                    Cargando solicitudes...
                  </TableCell>
                </TableRow>
              ) : requests.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-10 text-center text-muted-foreground"
                  >
                    No hay solicitudes con los filtros actuales.
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((request) => {
                  const statusMeta = getStatusMeta(request.status);
                  const itemsCount = request.items.reduce(
                    (total, item) => total + item.quantity,
                    0,
                  );

                  return (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">
                        {request.code}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-medium">{request.customerName}</p>
                          <p className="text-xs text-muted-foreground">
                            {request.company || request.customerEmail}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <p>{formatProjectType(request.projectType)}</p>
                          <p className="text-xs text-muted-foreground">
                            {request.installationRequired
                              ? "Con instalacion"
                              : "Solo productos"}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <p className="font-medium">{itemsCount} unidades</p>
                          <p className="text-xs text-muted-foreground">
                            {request.items.length} productos
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={statusMeta.className}
                        >
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell>{formatDate(request.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onSelectRequest(request)}
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
