"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Boxes, Fingerprint, RefreshCw, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { PageHeader } from "@/components/common/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { apiFetchJson } from "@/lib/api-config"

type Data = {
  lots: Array<{ id: string; code: string; quantity: number; availableQuantity: number; expiresAt?: string; product?: { name: string; code: string } }>
  serials: Array<{ id: string; serial: string; status: string; product?: { name: string } }>
  reservations: Array<{ id: string; orderId: string; productCatalogId: string; quantity: number; expiresAt: string }>
  branches: Array<{ id: string; name: string }>
  availableProducts: Array<{ id: string; name: string; code: string; branchId: string; stock: number }>
}

export default function TraceabilityPage() {
  const [data, setData] = useState<Data>({ lots: [], serials: [], reservations: [], branches: [], availableProducts: [] })
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ branchId: "", productId: "", lotCode: "", quantity: 1, expiresAt: "", serials: "" })
  async function load() {
    try { setLoading(true); setData(await apiFetchJson<Data>("/api/inventory/traceability")) }
    catch { toast.error("No se pudo cargar la trazabilidad") }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  async function createLot() {
    try {
      await apiFetchJson("/api/inventory/traceability", { method: "POST", body: JSON.stringify({
        ...form, serials: form.serials.split(/[\n,]+/).map((value) => value.trim()).filter(Boolean),
        expiresAt: form.expiresAt || null,
      }) })
      toast.success("Lote registrado"); setForm({ branchId: "", productId: "", lotCode: "", quantity: 1, expiresAt: "", serials: "" }); await load()
    } catch (error) { toast.error("No se pudo registrar el lote", { description: error instanceof Error ? error.message : undefined }) }
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <PageHeader title="Trazabilidad" description="Lotes, series y stock comprometido por pedidos web." />
      <div className="flex gap-2"><Link href="/inventory"><Button variant="outline"><ArrowLeft className="mr-2 h-4 w-4" />Inventario</Button></Link><Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Actualizar</Button></div>
    </div>
    <div className="grid gap-4 md:grid-cols-3">
      {[{ label: "Lotes activos", value: data.lots.length, icon: Boxes }, { label: "Series registradas", value: data.serials.length, icon: Fingerprint }, { label: "Reservas activas", value: data.reservations.length, icon: ShieldCheck }].map((item) => <div key={item.label} className="rounded-2xl border bg-card p-5 shadow-sm"><item.icon className="mb-4 h-5 w-5 text-primary" /><p className="text-3xl font-semibold tabular-nums">{item.value}</p><p className="text-sm text-muted-foreground">{item.label}</p></div>)}
    </div>
    <section className="rounded-2xl border bg-card p-5 shadow-sm">
      <div className="mb-4"><h2 className="font-semibold">Registrar lote y series</h2><p className="text-sm text-muted-foreground">Asocia trazabilidad al stock físico existente sin modificar su cantidad.</p></div>
      <div className="grid gap-3 md:grid-cols-3">
        <select className="h-10 rounded-md border bg-background px-3 text-sm" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value, productId: "" })}><option value="">Sucursal</option>{data.branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select>
        <select className="h-10 rounded-md border bg-background px-3 text-sm" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })}><option value="">Producto</option>{data.availableProducts.filter((product) => product.branchId === form.branchId).map((product) => <option key={product.id} value={product.id}>{product.code} · {product.name} ({product.stock})</option>)}</select>
        <Input placeholder="Código de lote" value={form.lotCode} onChange={(e) => setForm({ ...form, lotCode: e.target.value })} />
        <Input type="number" min={1} placeholder="Cantidad" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
        <Input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} />
        <Input placeholder="Series separadas por coma" value={form.serials} onChange={(e) => setForm({ ...form, serials: e.target.value })} />
      </div>
      <div className="mt-4 flex justify-end"><Button onClick={createLot} disabled={!form.branchId || !form.productId || !form.lotCode || form.quantity < 1}>Registrar trazabilidad</Button></div>
    </section>
    <div className="grid gap-6 xl:grid-cols-3">
      <section className="rounded-2xl border bg-card p-4"><h2 className="mb-3 font-semibold">Lotes</h2><div className="divide-y">{data.lots.map((lot) => <div key={lot.id} className="py-3 text-sm"><div className="flex justify-between"><strong>{lot.code}</strong><span>{lot.availableQuantity}/{lot.quantity}</span></div><p className="text-xs text-muted-foreground">{lot.product?.name || "Producto"}{lot.expiresAt ? ` · vence ${new Date(lot.expiresAt).toLocaleDateString("es-BO")}` : ""}</p></div>)}</div></section>
      <section className="rounded-2xl border bg-card p-4"><h2 className="mb-3 font-semibold">Números de serie</h2><div className="divide-y">{data.serials.map((serial) => <div key={serial.id} className="flex justify-between gap-3 py-3 text-sm"><span><strong className="font-mono">{serial.serial}</strong><span className="block text-xs text-muted-foreground">{serial.product?.name}</span></span><span className="text-xs capitalize text-muted-foreground">{serial.status}</span></div>)}</div></section>
      <section className="rounded-2xl border bg-card p-4"><h2 className="mb-3 font-semibold">Reservas web</h2><div className="divide-y">{data.reservations.map((reservation) => <div key={reservation.id} className="py-3 text-sm"><div className="flex justify-between"><strong>{reservation.quantity} unidades</strong><span className="font-mono text-xs">{reservation.orderId.slice(0, 8)}</span></div><p className="text-xs text-muted-foreground">Vence {new Date(reservation.expiresAt).toLocaleString("es-BO")}</p></div>)}</div></section>
    </div>
  </div>
}
