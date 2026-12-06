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
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDate, formatTime } from "@/lib/format-utils";
import { Withdrawal } from "@/lib/types";
import { Ban, Edit, Eye } from "lucide-react";

interface WithdrawalsTableProps {
  withdrawals: Withdrawal[];
  isLoading: boolean;
  onView?: (withdrawal: Withdrawal) => void;
  onEdit?: (withdrawal: Withdrawal) => void;
  onCancel?: (withdrawal: Withdrawal) => void;
}

export function WithdrawalsTable({
  withdrawals,
  isLoading,
  onView,
  onEdit,
  onCancel,
}: WithdrawalsTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  if (withdrawals.length === 0) {
    return (
      <div className="rounded-lg border bg-muted/10 py-12 text-center">
        <p className="text-muted-foreground">No se han registrado retiros.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="hidden rounded-lg border bg-card md:block">
        <Table className="table-fixed w-full">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[120px]">Fecha</TableHead>
              <TableHead className="w-[120px]">Sucursal</TableHead>
              <TableHead className="w-[28%]">Producto</TableHead>
              <TableHead className="w-[90px] text-center">Cantidad</TableHead>
              <TableHead className="w-[110px] text-center">Estado</TableHead>
              <TableHead className="w-[18%]">Entregado por</TableHead>
              <TableHead className="w-[18%]">Razon</TableHead>
              <TableHead className="w-[120px] text-center">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {withdrawals.map((withdrawal) => {
              const productName =
                withdrawal.product?.name ||
                withdrawal.productName ||
                "Producto no disponible";
              const productCode =
                withdrawal.product?.code ||
                withdrawal.productCode ||
                withdrawal.productId;
              const productUnit =
                withdrawal.product?.unit ||
                withdrawal.productUnit ||
                "unid.";
              const deliveredBy =
                withdrawal.deliveredByName ||
                (withdrawal.reason === "VENTA WEB" ? withdrawal.userName : "Sin registro");
              const receiverName =
                withdrawal.reason === "VENTA WEB" ? null : withdrawal.userName;

              return (
                <TableRow key={withdrawal.id}>
                  <TableCell className="align-top font-medium">
                    <div className="flex flex-col leading-tight">
                      <span>{formatDate(withdrawal.date)}</span>
                      <span className="text-xs font-normal text-muted-foreground">
                        {formatTime(withdrawal.date)}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="align-top">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge
                          variant="outline"
                          className="max-w-full truncate px-2 py-1 font-medium"
                        >
                          {withdrawal.branch?.name ||
                            withdrawal.branchName ||
                            "Sin sucursal"}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-80 break-words">
                        {withdrawal.branch?.name ||
                          withdrawal.branchName ||
                          "Sin sucursal"}
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="min-w-0">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="truncate text-sm font-semibold">
                            {productName}
                          </p>
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-80 break-words">
                          {productName}
                        </TooltipContent>
                      </Tooltip>
                      <p className="truncate text-xs text-muted-foreground">
                        {productCode}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell className="align-top text-center font-bold">
                    {withdrawal.quantity} {productUnit}
                  </TableCell>
                  <TableCell className="align-top text-center">
                    <Badge
                      variant={withdrawal.status === "completed" ? "default" : "secondary"}
                      className={
                        withdrawal.status === "completed"
                          ? "bg-emerald-500 hover:bg-emerald-600"
                          : withdrawal.status === "cancelled"
                            ? "bg-rose-500 text-white hover:bg-rose-600"
                            : ""
                      }
                    >
                      {withdrawal.status === "completed"
                        ? "Completado"
                        : withdrawal.status === "cancelled"
                          ? "Anulado"
                          : "Pendiente"}
                    </Badge>
                  </TableCell>
                  <TableCell className="align-top">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {deliveredBy || "Usuario no encontrado"}
                      </p>
                      {receiverName ? (
                        <p className="truncate text-xs text-muted-foreground">
                          Retira: {receiverName}
                        </p>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="align-top">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="truncate">{withdrawal.reason}</p>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-80 break-words">
                        {withdrawal.reason}
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="align-top text-center pr-3">
                    <div className="flex items-center justify-center gap-2">
                      {onView && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onView(withdrawal)}
                              className="h-8 w-8 p-0 text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-full"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Ver detalle</TooltipContent>
                        </Tooltip>
                      )}
                      {onEdit && withdrawal.status !== "cancelled" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onEdit(withdrawal)}
                              className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-full"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Editar retiro</TooltipContent>
                        </Tooltip>
                      )}
                      {onCancel && withdrawal.status !== "cancelled" && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => onCancel(withdrawal)}
                              className="h-8 w-8 p-0 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-full"
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Anular retiro</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {withdrawals.map((withdrawal) => {
          const productName =
            withdrawal.product?.name ||
            withdrawal.productName ||
            "Producto no disponible";
          const productCode =
            withdrawal.product?.code ||
            withdrawal.productCode ||
            withdrawal.productId;
          const productUnit =
            withdrawal.product?.unit ||
            withdrawal.productUnit ||
            "unid.";
          const deliveredBy =
            withdrawal.deliveredByName ||
            (withdrawal.reason === "VENTA WEB" ? withdrawal.userName : "Sin registro");
          const receiverName =
            withdrawal.reason === "VENTA WEB" ? null : withdrawal.userName;

          return (
            <div key={withdrawal.id} className="rounded-xl border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{productName}</p>
                  <p className="truncate text-xs text-muted-foreground">{productCode}</p>
                </div>
                <Badge variant="outline" className="shrink-0">
                  {withdrawal.quantity} {productUnit}
                </Badge>
              </div>

              <div className="space-y-1 text-xs text-muted-foreground">
                <p>
                  <span className="font-medium text-foreground">Fecha:</span>{" "}
                  {formatDate(withdrawal.date)} {formatTime(withdrawal.date)}
                </p>
                <p className="flex items-center gap-2">
                  <span className="font-medium text-foreground">Estado:</span>
                  <Badge
                    variant={withdrawal.status === "completed" ? "default" : "secondary"}
                    className={
                      withdrawal.status === "completed"
                        ? "bg-emerald-500 hover:bg-emerald-600"
                        : withdrawal.status === "cancelled"
                          ? "bg-rose-500 text-white hover:bg-rose-600"
                          : ""
                    }
                  >
                    {withdrawal.status === "completed"
                      ? "Completado"
                      : withdrawal.status === "cancelled"
                        ? "Anulado"
                        : "Pendiente"}
                  </Badge>
                </p>
                <p>
                  <span className="font-medium text-foreground">Sucursal:</span>{" "}
                  {withdrawal.branch?.name || withdrawal.branchName || "Sin sucursal"}
                </p>
                <p className="truncate">
                  <span className="font-medium text-foreground">Entregado por:</span>{" "}
                  {deliveredBy || "Usuario no encontrado"}
                </p>
                {receiverName ? (
                  <p className="truncate">
                    <span className="font-medium text-foreground">Retira:</span> {receiverName}
                  </p>
                ) : null}
                <p className="truncate">
                  <span className="font-medium text-foreground">Razón:</span>{" "}
                  {withdrawal.reason}
                </p>
              </div>

              <div className="mt-3 pr-1 flex items-center justify-end gap-2">
                {onView ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onView(withdrawal)}
                    className="h-8 w-8 p-0 text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-full"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                ) : null}
                {onEdit && withdrawal.status !== "cancelled" ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(withdrawal)}
                    className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-full"
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                ) : null}
                {onCancel && withdrawal.status !== "cancelled" ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onCancel(withdrawal)}
                    className="h-8 w-8 p-0 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-full"
                  >
                    <Ban className="h-4 w-4" />
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
