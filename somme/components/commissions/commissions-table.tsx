"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar, DollarSign } from "lucide-react";
import { formatCurrency, formatDate, formatTime } from "@/lib/format-utils";
import type { Commission } from "@/lib/types";

interface CommissionsTableProps {
  commissions: Commission[];
  isLoading: boolean;
  searchTerm: string;
}

export function CommissionsTable({
  commissions,
  isLoading,
  searchTerm,
}: CommissionsTableProps) {
  const highlightText = (text: string) => {
    if (!searchTerm) return text;
    const parts = text.split(new RegExp(`(${searchTerm})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === searchTerm.toLowerCase() ? (
        <mark key={i} className="bg-yellow-200 rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="rounded-lg border bg-card shadow-sm hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Usuario</TableHead>
            <TableHead>Rol</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Venta / Cliente</TableHead>
            <TableHead>Detalles</TableHead>
            <TableHead>Estado</TableHead>
            <TableHead className="text-right">Monto</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell colSpan={8} className="h-24 text-center">
                Cargando comisiones...
              </TableCell>
            </TableRow>
          ) : commissions.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="h-24 text-center text-muted-foreground"
              >
                {searchTerm
                  ? "No se encontraron comisiones que coincidan con tu búsqueda"
                  : "No se encontraron comisiones"}
              </TableCell>
            </TableRow>
          ) : (
            commissions.map((commission) => (
              <TableRow key={commission.id} className="hover:bg-muted/5">
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    {formatDate(commission.date)}
                  </div>
                  <div className="text-xs text-muted-foreground ml-6">
                    {formatTime(commission.date)}
                  </div>
                </TableCell>
                <TableCell className="font-medium">
                  {highlightText(
                    `${
                      commission.seller?.firstName ||
                      commission.sellerName ||
                      "N/A"
                    }`
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {commission.seller?.role || "Vendedor"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      commission.status === "paid" ? "default" : "outline"
                    }
                    className={`text-xs ${
                      commission.status === "paid"
                        ? "bg-green-500 hover:bg-green-600"
                        : "text-yellow-600 border-yellow-600"
                    }`}
                  >
                    {commission.status === "paid" ? "Pagada" : "Pendiente"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="text-sm">
                    Venta #{commission.sale?.id?.slice(0, 8) || "N/A"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {highlightText(
                      `${commission.sale?.client?.firstName || ""} ${
                        commission.sale?.client?.lastName || ""
                      }`.trim() || "N/A"
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="text-sm text-muted-foreground">
                    Comisión por venta
                  </div>
                </TableCell>
                <TableCell className="text-right font-bold">
                  <div className="flex items-center justify-end gap-2">
                    <DollarSign className="h-4 w-4 text-red-600" />
                    {formatCurrency(commission.amount)}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
