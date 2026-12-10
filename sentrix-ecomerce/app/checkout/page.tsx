"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { StoreHeader } from "@/components/store/header"
import { StoreFooter } from "@/components/store/footer"
import { CheckoutForm } from "@/components/checkout/checkout-form"
import { CheckoutNoticeDialogs } from "@/components/checkout/checkout-notice-dialogs"
import { CheckoutOrderSummary } from "@/components/checkout/checkout-order-summary"
import { CheckoutPaymentDialog } from "@/components/checkout/checkout-payment-dialog"
import { createOrder } from "@/lib/api-create-order"
import { syncOrderOutbox } from "@/lib/order-outbox"
import {
  checkoutSchema,
  fileToBase64,
  MAX_VOUCHER_SIZE_BYTES,
  type CheckoutFormValues,
  type DeliveryConfirmationNotice,
  type PendingOrderNotice,
  type PickupConfirmationNotice,
} from "@/lib/checkout-types"
import { useCheckoutOptions } from "@/lib/use-checkout-options"
import { useCartStore } from "@/lib/store/cart-store"
import { useToast } from "@/hooks/use-toast"

export default function CheckoutPage() {
  const { items, getTotal, clearCart } = useCartStore()
  const router = useRouter()
  const { toast } = useToast()
  const [qrModalOpen, setQrModalOpen] = useState(false)
  const [orderCreated, setOrderCreated] = useState(false)
  const [pendingCheckoutData, setPendingCheckoutData] =
    useState<CheckoutFormValues | null>(null)
  const [createdOrderDeliveryMethod, setCreatedOrderDeliveryMethod] = useState<
    "pickup" | "delivery" | null
  >(null)
  const [qrReadDetected, setQrReadDetected] = useState(false)
  const [voucherFile, setVoucherFile] = useState<File | null>(null)
  const [voucherPreviewUrl, setVoucherPreviewUrl] = useState<string | null>(
    null,
  )
  const [isDraggingVoucher, setIsDraggingVoucher] = useState(false)
  const [isCreatingOrder, setIsCreatingOrder] = useState(false)
  const [pickupNotice, setPickupNotice] =
    useState<PickupConfirmationNotice | null>(null)
  const [deliveryNotice, setDeliveryNotice] =
    useState<DeliveryConfirmationNotice | null>(null)
  const [pendingNotice, setPendingNotice] = useState<PendingOrderNotice | null>(
    null,
  )
  const [isSyncingPending, setIsSyncingPending] = useState(false)
  const idempotencyKeyRef = useRef<string | null>(null)

  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      deliveryMethod: "pickup",
      branchId: "",
    },
  })
  const { control, setValue } = form

  const deliveryMethod = useWatch({ control, name: "deliveryMethod" })
  const selectedBranchId = useWatch({ control, name: "branchId" })
  const { branches, isLoadingBranches, checkoutQrImageUrl } =
    useCheckoutOptions(deliveryMethod, setValue)

  useEffect(() => {
    if (
      items.length === 0 &&
      !orderCreated &&
      !pickupNotice &&
      !deliveryNotice &&
      !pendingNotice
    )
      router.push("/cart")
  }, [
    deliveryNotice,
    items.length,
    orderCreated,
    pendingNotice,
    pickupNotice,
    router,
  ])

  if (
    items.length === 0 &&
    !orderCreated &&
    !pickupNotice &&
    !deliveryNotice &&
    !pendingNotice
  )
    return null

  const subtotal = getTotal()
  const shippingFee = deliveryMethod === "delivery" ? 0 : 0 // Envío a coordinar, sin costo automático
  const finalTotal = subtotal + shippingFee

  const onSubmit = async (data: CheckoutFormValues) => {
    setPendingCheckoutData(data)
    setCreatedOrderDeliveryMethod(data.deliveryMethod)
    setQrModalOpen(true)
  }

  const finalizeOrder = async (options: { allowWithoutPayment: boolean }) => {
    if (!pendingCheckoutData) return

    setIsCreatingOrder(true)
    try {
      let voucherImagePayload: {
        fileName: string
        mimeType: string
        size: number
        dataBase64: string
      } | null = null

      if (!options.allowWithoutPayment && voucherFile) {
        voucherImagePayload = {
          fileName: voucherFile.name,
          mimeType: voucherFile.type || "application/octet-stream",
          size: voucherFile.size,
          dataBase64: await fileToBase64(voucherFile),
        }
      }

      const selectedBranch = branches.find(
        (branch) => branch.id === pendingCheckoutData.branchId,
      )
      const pickupBranchLabel = selectedBranch?.address?.trim()
        ? `${selectedBranch.name} - ${selectedBranch.address.trim()}`
        : (selectedBranch?.name ?? "Recoger en tienda")

      const paymentNote = options.allowWithoutPayment
        ? "Pago pendiente: cliente continuó sin pagar desde checkout."
        : voucherFile
          ? `Voucher adjunto en checkout: ${voucherFile.name}`
          : "Pago confirmado por cliente desde checkout."

      const result = await createOrder({
        idempotencyKey:
          idempotencyKeyRef.current ??
          (idempotencyKeyRef.current = `checkout_${crypto.randomUUID()}`),
        customer: {
          name: pendingCheckoutData.name.trim(),
          email: pendingCheckoutData.email?.trim() ?? "",
          phone: pendingCheckoutData.phone.trim(),
          address:
            pendingCheckoutData.deliveryMethod === "delivery"
              ? (pendingCheckoutData.address?.trim() ?? "")
              : pickupBranchLabel,
        },
        items: items.map((item) => ({
          product_id: item.id,
          product_name: item.name,
          product_price: item.price,
          quantity: item.quantity,
        })),
        total: finalTotal,
        tax: shippingFee,
        deliveryMethod: pendingCheckoutData.deliveryMethod,
        paymentMethod: "qr",
        voucherImage: voucherImagePayload,
        notes:
          pendingCheckoutData.deliveryMethod === "delivery"
            ? `Metodo de entrega: envio - Costo a coordinar con cliente | ${paymentNote}`
            : `Metodo de entrega: recoger en tienda${selectedBranch ? ` - Sucursal: ${selectedBranch.name}` : ""}${selectedBranch ? ` [pickup_branch_id:${selectedBranch.id}] [pickup_branch_name:${selectedBranch.name}]` : ""} | ${paymentNote}`,
      })

      if (!result.success || !result.orderId) {
        throw new Error(result.message || "Error al crear el pedido")
      }

      setQrModalOpen(false)
      setOrderCreated(true)
      clearCart()

      if (result.mode === "pending") {
        setPendingNotice({
          localId: result.orderId,
          message:
            result.message ?? "Tu pedido quedó guardado en este dispositivo.",
        })
        return
      }

      if (pendingCheckoutData.deliveryMethod === "pickup") {
        const branchName = selectedBranch?.name ?? "Sucursal seleccionada"
        const branchAddress =
          selectedBranch?.address?.trim() ||
          "Dirección no disponible. Nuestro equipo te la compartirá por WhatsApp."
        const mapsUrl = selectedBranch?.address?.trim()
          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedBranch.address)}`
          : "https://www.google.com/maps"
        const mapsEmbedUrl = selectedBranch?.address?.trim()
          ? `https://www.google.com/maps?q=${encodeURIComponent(selectedBranch.address)}&output=embed`
          : "https://www.google.com/maps?q=Cochabamba&output=embed"

        setPickupNotice({
          orderId: result.orderId,
          branchName,
          branchAddress,
          mapsUrl,
          mapsEmbedUrl,
          requiresPayment: options.allowWithoutPayment,
        })
      } else {
        setDeliveryNotice({
          orderId: result.orderId,
          orderCode: (
            result.orderCode ?? result.orderId.slice(0, 8)
          ).toUpperCase(),
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "No se pudo procesar tu pedido. Intentá nuevamente.",
        variant: "destructive",
      })
    } finally {
      setIsCreatingOrder(false)
    }
  }

  const handleAcknowledgePickupNotice = () => {
    if (!pickupNotice) return
    const orderId = pickupNotice.orderId
    setPickupNotice(null)
    router.push(`/order-confirmation/${orderId}`)
  }

  const handleAcknowledgeDeliveryNotice = () => {
    if (!deliveryNotice) return
    const orderId = deliveryNotice.orderId
    setDeliveryNotice(null)
    router.push(`/order-confirmation/${orderId}`)
  }

  const handleAcknowledgePendingNotice = () => {
    setPendingNotice(null)
  }

  const handleRetryPendingSync = async () => {
    if (!pendingNotice || isSyncingPending) return
    setIsSyncingPending(true)
    try {
      const result = await syncOrderOutbox({ force: true })
      const synced = result.syncedOrders.find(
        (order) => order.localId === pendingNotice.localId,
      )
      if (synced?.remoteOrderId) {
        setPendingNotice(null)
        router.push(`/order-confirmation/${synced.remoteOrderId}`)
        return
      }

      const failed = result.failedOrders.find(
        (order) => order.localId === pendingNotice.localId,
      )
      toast({
        title: failed ? "No se pudo enviar el pedido" : "Pedido aún pendiente",
        description: failed
          ? "El reintento falló por un error permanente. Contactá al soporte con la referencia mostrada."
          : "Todavía no hay conexión. Se reintentará automáticamente cuando la recuperes.",
        variant: failed ? "destructive" : "default",
      })
    } catch {
      toast({
        title: "No se pudo sincronizar",
        description: "Revisá tu conexión e intentá nuevamente.",
        variant: "destructive",
      })
    } finally {
      setIsSyncingPending(false)
    }
  }

  const handleVoucherFileSelect = (file: File | null) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Archivo no válido",
        description: "Subí una imagen para el voucher (JPG, PNG, WEBP, etc).",
        variant: "destructive",
      })
      return
    }

    if (file.size > MAX_VOUCHER_SIZE_BYTES) {
      toast({
        title: "Archivo demasiado grande",
        description: "El voucher debe pesar 5 MB o menos.",
        variant: "destructive",
      })
      return
    }

    if (voucherPreviewUrl) {
      URL.revokeObjectURL(voucherPreviewUrl)
    }

    const previewUrl = URL.createObjectURL(file)
    setVoucherFile(file)
    setVoucherPreviewUrl(previewUrl)
  }

  const handleQrModalOpenChange = (open: boolean) => {
    setQrModalOpen(open)
    if (open) return
    setQrReadDetected(false)
    setVoucherFile(null)
    if (voucherPreviewUrl) URL.revokeObjectURL(voucherPreviewUrl)
    setVoucherPreviewUrl(null)
  }

  return (
    <div className="min-h-screen bg-background">
      <StoreHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.24em] text-primary">
            Checkout
          </p>
          <h1 className="font-display mt-2 text-3xl font-black tracking-tight md:text-4xl">
            Finalizar compra
          </h1>
          <p className="mt-2 text-muted-foreground">
            Completá tus datos y cerrá la operación con una experiencia más
            premium.
          </p>
        </div>

        <div className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
          <CheckoutForm
            form={form}
            onSubmit={onSubmit}
            branches={branches}
            isLoadingBranches={isLoadingBranches}
            deliveryMethod={deliveryMethod}
            selectedBranchId={selectedBranchId}
          />
          <CheckoutOrderSummary
            items={items}
            subtotal={subtotal}
            finalTotal={finalTotal}
            deliveryMethod={deliveryMethod}
          />
        </div>
      </main>
      <StoreFooter />

      <CheckoutPaymentDialog
        open={qrModalOpen}
        onOpenChange={handleQrModalOpenChange}
        createdOrderDeliveryMethod={createdOrderDeliveryMethod}
        checkoutQrImageUrl={checkoutQrImageUrl}
        qrReadDetected={qrReadDetected}
        setQrReadDetected={setQrReadDetected}
        voucherFile={voucherFile}
        voucherPreviewUrl={voucherPreviewUrl}
        isDraggingVoucher={isDraggingVoucher}
        setIsDraggingVoucher={setIsDraggingVoucher}
        onVoucherFileSelect={handleVoucherFileSelect}
        finalizeOrder={finalizeOrder}
        isCreatingOrder={isCreatingOrder}
      />
      <CheckoutNoticeDialogs
        pickupNotice={pickupNotice}
        deliveryNotice={deliveryNotice}
        pendingNotice={pendingNotice}
        isSyncingPending={isSyncingPending}
        onAcknowledgePickup={handleAcknowledgePickupNotice}
        onAcknowledgeDelivery={handleAcknowledgeDeliveryNotice}
        onAcknowledgePending={handleAcknowledgePendingNotice}
        onRetryPendingSync={handleRetryPendingSync}
      />
    </div>
  )
}
