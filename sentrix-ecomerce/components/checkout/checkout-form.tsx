import type { UseFormReturn } from "react-hook-form"
import { CreditCard, Loader2, ShieldCheck, Store, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { CheckoutFormValues, StoreBranch } from "@/lib/checkout-types"

type CheckoutFormProps = {
  form: UseFormReturn<CheckoutFormValues>
  onSubmit: (data: CheckoutFormValues) => Promise<void>
  branches: StoreBranch[]
  isLoadingBranches: boolean
  deliveryMethod: CheckoutFormValues["deliveryMethod"]
  selectedBranchId?: string
}

export function CheckoutForm({
  form,
  onSubmit,
  branches,
  isLoadingBranches,
  deliveryMethod,
  selectedBranchId,
}: CheckoutFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = form

  return (
    <Card className="rounded-xl border-border shadow-none">
      <CardHeader>
        <CardTitle className="text-2xl font-black tracking-tight">
          Informacion del pedido
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5">
          <div className="space-y-3">
            <Label>Metodo de entrega</Label>
            <div className="grid gap-3 md:grid-cols-2">
              <label
                className={`cursor-pointer rounded-lg border p-4 text-left transition ${
                  deliveryMethod === "pickup"
                    ? "border-primary bg-primary/5"
                    : "border-border/70 bg-background hover:border-primary/30"
                }`}
              >
                <input
                  type="radio"
                  value="pickup"
                  className="sr-only"
                  {...register("deliveryMethod")}
                />
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Store className="h-4 w-4 text-primary" />
                  Recoger en tienda
                </span>
                <p className="mt-2 text-sm text-muted-foreground">
                  El cliente pasa a recoger sus productos.
                </p>
              </label>
              <label
                className={`cursor-pointer rounded-lg border p-4 text-left transition ${
                  deliveryMethod === "delivery"
                    ? "border-primary bg-primary/5"
                    : "border-border/70 bg-background hover:border-primary/30"
                }`}
              >
                <input
                  type="radio"
                  value="delivery"
                  className="sr-only"
                  {...register("deliveryMethod")}
                />
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Truck className="h-4 w-4 text-primary" />
                  Envio
                </span>
                <p className="mt-2 text-sm text-muted-foreground">
                  El costo de envío se coordina directamente con el cliente.
                </p>
              </label>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre completo *</Label>
              <Input
                id="name"
                placeholder="Juan Pérez"
                className="h-12 rounded-lg"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="juan@ejemplo.com"
                className="h-12 rounded-lg"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono *</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+54 11 5555 0000"
                className="h-12 rounded-lg"
                {...register("phone")}
              />
              {errors.phone && (
                <p className="text-xs text-destructive">
                  {errors.phone.message}
                </p>
              )}
            </div>
            {deliveryMethod === "delivery" ? (
              <div className="space-y-2">
                <Label htmlFor="address">Direccion de envio *</Label>
                <Textarea
                  id="address"
                  placeholder="Calle Principal 123, ciudad, provincia"
                  rows={4}
                  className="rounded-lg"
                  {...register("address")}
                />
                {errors.address && (
                  <p className="text-xs text-destructive">
                    {errors.address.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Sucursal para recoger *</Label>
                <Select
                  value={selectedBranchId || ""}
                  onValueChange={(value) =>
                    setValue("branchId", value, { shouldValidate: true })
                  }
                >
                  <SelectTrigger className="h-12 w-full rounded-lg">
                    <SelectValue
                      placeholder={
                        isLoadingBranches
                          ? "Cargando sucursales..."
                          : "Selecciona una sucursal"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedBranchId ? (
                  <p className="text-xs text-muted-foreground">
                    {branches.find((branch) => branch.id === selectedBranchId)
                      ?.address || "Sucursal seleccionada"}
                  </p>
                ) : null}
                {errors.branchId && (
                  <p className="text-xs text-destructive">
                    {errors.branchId.message}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-border pt-4 text-sm text-muted-foreground">
            <p className="inline-flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4" /> Tus datos se usan solo para
              procesar el pedido.
            </p>
            <p className="inline-flex items-center gap-2 font-semibold">
              <Truck className="h-4 w-4" /> Te contactamos para coordinar envio
              o entrega.
            </p>
          </div>

          <Button
            type="submit"
            className="h-12 w-full rounded-lg bg-primary text-primary-foreground hover:opacity-90"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Procesando
                pedido...
              </>
            ) : (
              <>
                <CreditCard className="mr-2 h-4 w-4" /> Confirmar pedido
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
