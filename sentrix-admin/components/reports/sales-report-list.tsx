import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatPaymentLabel } from "@/lib/format-utils";
import type { ReportSaleRow } from "@/components/reports/report-sale-detail-dialog";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface SalesReportListProps {
  sales: ReportSaleRow[];
  totalCount: number;
  pageStart: number;
  page: number;
  totalPages: number;
  salesPerPage: number;
  onPageChange: (page: number) => void;
  onSelectSale: (sale: ReportSaleRow) => void;
}

export function SalesReportList({
  sales,
  totalCount,
  pageStart,
  page,
  totalPages,
  salesPerPage,
  onPageChange,
  onSelectSale,
}: SalesReportListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Listado de Ventas</CardTitle>
        <CardDescription>
          {totalCount} ventas en el período seleccionado · Click en una fila
          para ver el detalle
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>#ID</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>Sucursal</TableHead>
                <TableHead>Pago</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">Desc.</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Inversión</TableHead>
                <TableHead className="text-right">Ganancia</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sales.map((sale) => (
                <TableRow
                  key={sale.id}
                  onClick={() => onSelectSale(sale)}
                  className="cursor-pointer hover:bg-muted/50"
                >
                  <TableCell className="font-mono text-xs">{sale.id}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {new Date(sale.date).toLocaleDateString("es-BO")}
                  </TableCell>
                  <TableCell className="text-sm">{sale.client}</TableCell>
                  <TableCell className="text-sm">{sale.seller}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">
                      {sale.branch}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {Array.isArray(sale.payments) &&
                    sale.payments.length > 1 ? (
                      <span className="flex flex-col gap-0.5">
                        <Badge
                          variant="secondary"
                          className="text-xs w-fit capitalize"
                        >
                          Mixto
                        </Badge>
                        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                          {sale.payments
                            .map(
                              (payment) =>
                                `${formatPaymentLabel(payment.method)} ${formatCurrency(payment.amount)}`,
                            )
                            .join(" + ")}
                        </span>
                      </span>
                    ) : (
                      <Badge variant="secondary" className="text-xs capitalize">
                        {sale.paymentMethod}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-sm">
                    {formatCurrency(sale.subtotal)}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {sale.discount > 0 ? formatCurrency(sale.discount) : "-"}
                  </TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(sale.total)}
                  </TableCell>
                  <TableCell className="text-right text-sm text-red-500">
                    {formatCurrency(sale.investment)}
                  </TableCell>
                  <TableCell className="text-right text-sm font-medium text-emerald-600">
                    {formatCurrency(sale.profit)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {totalPages > 1 && (
          <nav
            aria-label="Paginación del listado de ventas"
            className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-center text-sm text-muted-foreground sm:text-left">
              Mostrando {pageStart + 1}–
              {Math.min(pageStart + salesPerPage, totalCount)} de {totalCount}{" "}
              ventas
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => onPageChange(Math.max(1, page - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4" />
                Anterior
              </Button>
              <span className="col-span-2 row-start-1 text-center text-sm font-medium sm:col-auto sm:row-auto sm:px-2">
                Página {page} de {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </nav>
        )}
      </CardContent>
    </Card>
  );
}
