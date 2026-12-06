"use client"

import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatCurrency } from "@/lib/format-utils"
import { CreditCard, Banknote, Building2, Loader2, CheckCircle2, Receipt, Smartphone } from "lucide-react"
import { toast } from "sonner"
import { apiFetchJson } from "@/lib/api-config"
import type { Payroll } from "@/lib/types"

interface PayrollPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  payroll: Payroll | null
  onSuccess: () => void
}

export function PayrollPaymentDialog({
  open,
  onOpenChange,
  payroll,
  onSuccess,
}: PayrollPaymentDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "bank_transfer" | "check" | "qr_wallet">("bank_transfer")
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split("T")[0])
  const [bankName, setBankName] = useState("")
  const [accountNumber, setAccountNumber] = useState("")
  const [transactionReference, setTransactionReference] = useState("")
  const [checkNumber, setCheckNumber] = useState("")
  const [walletName, setWalletName] = useState("")
  const [walletNumber, setWalletNumber] = useState("")
  const [walletReference, setWalletReference] = useState("")
  const [notes, setNotes] = useState("")

  const handlePayment = async () => {
    if (!payroll) return

    // Validaciones
    if (paymentMethod === "bank_transfer" && (!bankName || !accountNumber || !transactionReference)) {
      toast.error("Completa todos los campos de transferencia bancaria")
      return
    }

    if (paymentMethod === "check" && !checkNumber) {
      toast.error("Ingresa el número de cheque")
      return
    }

    if (paymentMethod === "qr_wallet" && (!walletName || !walletNumber)) {
      toast.error("Completa todos los campos de billetera digital")
      return
    }

    setIsLoading(true)
    try {
      await apiFetchJson(`/api/payrolls/${payroll.id}/payment`, {
        method: "POST",
        body: JSON.stringify({
          paymentMethod,
          paymentDate,
          bankName: paymentMethod === "bank_transfer" ? bankName : undefined,
          accountNumber: paymentMethod === "bank_transfer" ? accountNumber : undefined,
          transactionReference: paymentMethod === "bank_transfer" ? transactionReference : undefined,
          checkNumber: paymentMethod === "check" ? checkNumber : undefined,
          walletName: paymentMethod === "qr_wallet" ? walletName : undefined,
          walletNumber: paymentMethod === "qr_wallet" ? walletNumber : undefined,
          walletReference: paymentMethod === "qr_wallet" ? walletReference : undefined,
          notes,
        }),
      })

      toast.success("Pago registrado correctamente", {
        description: `Se pagó ${formatCurrency(payroll.netPay)} a ${payroll.user?.firstName} ${payroll.user?.lastName}`,
        icon: <CheckCircle2 className="h-5 w-5" />,
      })

      onSuccess()
      onOpenChange(false)
      resetForm()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al registrar pago"
      )
    } finally {
      setIsLoading(false)
    }
  }

  const resetForm = () => {
    setPaymentMethod("bank_transfer")
    setPaymentDate(new Date().toISOString().split("T")[0])
    setBankName("")
    setAccountNumber("")
    setTransactionReference("")
    setCheckNumber("")
    setWalletName("")
    setWalletNumber("")
    setWalletReference("")
    setNotes("")
  }

  if (!payroll) return null

  const userName = payroll.user
    ? `${payroll.user.firstName} ${payroll.user.lastName}`
    : "Empleado"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden p-0" showCloseButton={false}>
        <DialogHeader className="bg-gradient-to-r from-green-600 to-green-500 text-white px-6 py-5 -mx-6 -mt-6 mb-4">
          <div className="flex items-center gap-3 px-6 pt-6">
            <div className="p-2 bg-white/20 rounded-lg">
              <CreditCard className="h-5 w-5 text-white" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">Procesar Pago de Planilla</DialogTitle>
              <p className="text-sm text-white/80 mt-1">
                Registra el pago para {userName}
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="modal-body-scroll overflow-y-auto max-h-[calc(90vh-200px)] px-6 py-4 space-y-5">
          {/* Resumen de Pago */}
          <div className="p-4 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 rounded-xl border-2 border-green-200 dark:border-green-800">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Receipt className="h-5 w-5 text-green-600" />
                <Label className="text-sm font-medium text-muted-foreground">Monto a Pagar</Label>
              </div>
              <div className="text-3xl font-bold text-green-600">
                {formatCurrency(payroll.netPay)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-muted-foreground">Salario Bruto</p>
                <p className="font-semibold">{formatCurrency(payroll.grossPay)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Deducciones</p>
                <p className="font-semibold text-red-600">-{formatCurrency(payroll.deductions || 0)}</p>
              </div>
            </div>
          </div>

          {/* Método de Pago */}
          <div className="space-y-2">
            <Label>Método de Pago *</Label>
            <Select value={paymentMethod} onValueChange={(value: "cash" | "bank_transfer" | "check" | "qr_wallet") => setPaymentMethod(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bank_transfer">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Transferencia Bancaria
                  </div>
                </SelectItem>
                <SelectItem value="qr_wallet">
                  <div className="flex items-center gap-2">
                    <Smartphone className="h-4 w-4" />
                    QR / Billetera Digital
                  </div>
                </SelectItem>
                <SelectItem value="cash">
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4" />
                    Efectivo
                  </div>
                </SelectItem>
                <SelectItem value="check">
                  <div className="flex items-center gap-2">
                    <Receipt className="h-4 w-4" />
                    Cheque
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Fecha de Pago */}
          <div className="space-y-2">
            <Label>Fecha de Pago *</Label>
            <Input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
            />
          </div>

          {/* Campos específicos por método */}
          {paymentMethod === "bank_transfer" && (
            <>
              <div className="space-y-2">
                <Label>Banco *</Label>
                <Input
                  placeholder="Ej: Banco Nacional de Bolivia"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Número de Cuenta *</Label>
                <Input
                  placeholder="Ej: 1234567890"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Referencia de Transacción *</Label>
                <Input
                  placeholder="Ej: TRX-2025-001"
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                />
              </div>
            </>
          )}

          {paymentMethod === "check" && (
            <div className="space-y-2">
              <Label>Número de Cheque *</Label>
              <Input
                placeholder="Ej: 001234"
                value={checkNumber}
                onChange={(e) => setCheckNumber(e.target.value)}
              />
            </div>
          )}

          {paymentMethod === "qr_wallet" && (
            <>
              <div className="space-y-2">
                <Label>Billetera Digital *</Label>
                <Input
                  placeholder="Ej: Tigo Money, Banco Sol, BNB Móvil"
                  value={walletName}
                  onChange={(e) => setWalletName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Número de Billetera / Teléfono *</Label>
                <Input
                  placeholder="Ej: 70123456"
                  value={walletNumber}
                  onChange={(e) => setWalletNumber(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Código QR / Referencia (Opcional)</Label>
                <Input
                  placeholder="Ej: QR-2025-001 o código de transacción"
                  value={walletReference}
                  onChange={(e) => setWalletReference(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Notas */}
          <div className="space-y-2">
            <Label>Notas (Opcional)</Label>
            <Textarea
              placeholder="Agrega notas adicionales sobre el pago..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <div className="flex flex-row justify-center gap-3 pt-4 border-t px-6 pb-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="min-w-[120px] rounded-full flex-1 sm:flex-initial"
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            onClick={handlePayment}
            disabled={isLoading}
            className="rounded-full bg-green-600 hover:bg-green-700 flex-1 sm:flex-initial"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Procesando...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Confirmar Pago
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
