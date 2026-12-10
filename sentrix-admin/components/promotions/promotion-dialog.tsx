"use client"

import { useEffect, useState } from "react"
import { BadgePercent, Tag } from "lucide-react"
import { toast } from "sonner"
import { ModalLayout } from "@/components/ui/modal-layout"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { apiFetchJson } from "@/lib/api-config"

interface Product {
  id: string
  name: string
  salePrice: number
  originalPrice: number | null
  discountPercent: number | null
  onSale: boolean
  saleStartDate: string | null
  saleEndDate: string | null
}

interface PromotionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product
  onSuccess: () => void
}

const PromotionSchema = z.object({
  discountPercent: z.coerce.number().min(1, "Minimo 1%").max(99, "Maximo 99%"),
})

type PromotionInput = z.infer<typeof PromotionSchema>

function formatPrice(price: number) {
  return price.toLocaleString("es-CL")
}

export function PromotionDialog({
  open,
  onOpenChange,
  product,
  onSuccess,
}: PromotionDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const form = useForm<PromotionInput>({
    resolver: zodResolver(PromotionSchema),
    defaultValues: {
      discountPercent: product.discountPercent ?? undefined,
    },
  })

  const discountPercent = Number(form.watch("discountPercent")) || 0
  const basePrice =
    typeof product.originalPrice === "number" && product.originalPrice > 0
      ? product.originalPrice
      : product.salePrice
  const discountedPrice = discountPercent > 0
    ? Math.round(basePrice * (1 - discountPercent / 100))
    : basePrice

  useEffect(() => {
    if (open) {
      form.reset({
        discountPercent: product.discountPercent ?? undefined,
      })
    }
  }, [open, product, form])

  const handleSubmit = async (values: PromotionInput) => {
    setIsSubmitting(true)
    try {
      const discount = Number(values.discountPercent) || 0
      await apiFetchJson(`/api/admin/products-catalog/${product.id}/promotion`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          onSale: true,
          discountPercent: discount,
          originalPrice: basePrice,
          salePrice: discountedPrice,
          saleEndDate: null,
        }),
      })
      toast.success("Promocion activada correctamente")
      onSuccess()
    } catch (err) {
      toast.error("Error al guardar la promocion", { description: (err as Error).message })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title="Activar promocion"
      description={product.name}
      icon={<BadgePercent className="h-5 w-5" />}
      headerStyle="gradient"
      headerColor="primary"
      maxWidth="sm"
      formId="promotion-form"
      isSubmitting={isSubmitting}
      submitLabel="Activar promocion"
      cancelLabel="Cancelar"
    >
      <Form {...form}>
        <form
          id="promotion-form"
          onSubmit={form.handleSubmit(handleSubmit)}
          className="space-y-5"
        >
          <div className="rounded-xl border border-border bg-muted/40 px-4 py-3">
            <p className="text-xs font-semibold text-muted-foreground">Precio base</p>
            <p className="mt-0.5 text-2xl font-black text-foreground">
              ${formatPrice(basePrice)}
            </p>
          </div>

          <FormField
            control={form.control}
            name="discountPercent"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Porcentaje de descuento</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Input
                      {...field}
                      type="number"
                      min={1}
                      max={99}
                      placeholder="Ej: 20"
                      className="rounded-full"
                      value={field.value ?? ""}
                    />
                    <span className="text-lg font-black text-muted-foreground">%</span>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {discountPercent > 0 && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Vista previa del precio
              </p>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-sm text-muted-foreground line-through">
                  ${formatPrice(basePrice)}
                </span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  ${formatPrice(discountedPrice)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-600 dark:bg-red-500/15 dark:text-red-400">
                  <Tag className="h-3 w-3" />
                  -{discountPercent}%
                </span>
              </div>
            </div>
          )}
        </form>
      </Form>
    </ModalLayout>
  )
}
