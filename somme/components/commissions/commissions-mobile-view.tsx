"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, DollarSign, User, ShoppingBag, Wrench } from "lucide-react";
import { formatCurrency } from "@/lib/format-utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import type { Commission } from "@/lib/types";

interface CommissionsMobileViewProps {
  commissions: Commission[];
  isLoading: boolean;
  searchTerm: string;
}

export function CommissionsMobileView({
  commissions,
  isLoading,
  searchTerm,
}: CommissionsMobileViewProps) {
  const highlightText = (text: string) => {
    if (!searchTerm) return text;
    const parts = text.split(new RegExp(`(${searchTerm})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === searchTerm.toLowerCase() ? (
        <mark key={index} className="bg-yellow-200 px-0.5 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="md:hidden space-y-3">
      {isLoading ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">Cargando comisiones...</p>
          </CardContent>
        </Card>
      ) : commissions.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              {searchTerm
                ? "No se encontraron comisiones que coincidan con tu búsqueda"
                : "No se encontraron comisiones"}
            </p>
          </CardContent>
        </Card>
      ) : (
        commissions.map((commission) => {
          return (
            <Card key={commission.id} className="border-2 hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(commission.date), "dd/MM/yyyy HH:mm", {
                          locale: es,
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium text-sm">
                        {highlightText(`${commission.seller?.firstName || commission.sellerName || "N/A"}`)}
                      </span>
                      <Badge variant="outline" className="text-xs">
                        {commission.seller?.role || "Vendedor"}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 flex-shrink-0">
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
                  </div>
                </div>

                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-sm">
                    <ShoppingBag className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      Venta #{commission.sale?.id?.slice(0, 8) || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      Cliente: {highlightText(`${commission.sale?.client?.firstName || ""} ${commission.sale?.client?.lastName || ""}`.trim() || "N/A")}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t">
                  <span className="text-sm text-muted-foreground">Monto Comisión</span>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-red-600" />
                    <span className="text-lg font-bold text-red-600">
                      {formatCurrency(commission.amount)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
