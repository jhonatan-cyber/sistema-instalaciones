"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Building,
  Calculator,
  CheckCircle2,
  Factory,
  FileText,
  Home,
  Package2,
  Plus,
  Search,
  Trash2,
  Wrench,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StoreImage } from "@/components/store/store-image";
import { Textarea } from "@/components/ui/textarea";
import type { Product, QuoteRequest } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import {
  calculateQuotePricing,
  formatVolumeRange,
  getPrimaryImage,
  PRODUCT_PAGE_SIZE,
  validateQuoteCustomer,
  VOLUME_DISCOUNTS,
} from "./quote-generator-model";

interface QuoteGeneratorProps {
  products: Product[];
  selectedProducts?: Array<{
    product: Product;
    quantity: number;
    notes?: string;
  }>;
  onQuoteSubmit?: (quote: QuoteRequest) => void;
}

const projectTypes = [
  {
    value: "residential" as const,
    label: "Residencial",
    icon: Home,
    description: "Viviendas, departamentos y pequenas instalaciones.",
  },
  {
    value: "commercial" as const,
    label: "Comercial",
    icon: Building,
    description: "Tiendas, oficinas y negocios con compra recurrente.",
  },
  {
    value: "industrial" as const,
    label: "Industrial",
    icon: Factory,
    description: "Plantas, bodegas y proyectos de alto volumen.",
  },
];

export function QuoteGenerator({
  products,
  selectedProducts = [],
  onQuoteSubmit,
}: QuoteGeneratorProps) {
  const [quoteItems, setQuoteItems] = useState(selectedProducts);
  const [projectType, setProjectType] =
    useState<QuoteRequest["project_type"]>("commercial");
  const [installationRequired, setInstallationRequired] = useState(true);
  const [productSearch, setProductSearch] = useState("");
  const [productPage, setProductPage] = useState(1);
  const [customerInfo, setCustomerInfo] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    company: "",
  });
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const normalizedProductSearch = productSearch.trim().toLowerCase();
  const availableProducts = products
    .filter(
      (product) => !quoteItems.some((item) => item.product.id === product.id),
    )
    .filter((product) => {
      if (!normalizedProductSearch) return true;

      const haystack = [product.name, product.brand, product.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedProductSearch);
    });
  const availableProductPages = Math.max(
    1,
    Math.ceil(availableProducts.length / PRODUCT_PAGE_SIZE),
  );
  const safeProductPage = Math.min(productPage, availableProductPages);
  const paginatedAvailableProducts = availableProducts.slice(
    (safeProductPage - 1) * PRODUCT_PAGE_SIZE,
    safeProductPage * PRODUCT_PAGE_SIZE,
  );

  const totalQuantity = quoteItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const addProduct = (product: Product) => {
    const existingItem = quoteItems.find(
      (item) => item.product.id === product.id,
    );
    if (existingItem) {
      updateQuantity(product.id, existingItem.quantity + 1);
      return;
    }

    setQuoteItems([...quoteItems, { product, quantity: 1 }]);
  };

  const removeProduct = (productId: string) => {
    setQuoteItems(quoteItems.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeProduct(productId);
      return;
    }

    setQuoteItems(
      quoteItems.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item,
      ),
    );
  };

  const updateNotes = (productId: string, notes: string) => {
    setQuoteItems(
      quoteItems.map((item) =>
        item.product.id === productId ? { ...item, notes } : item,
      ),
    );
  };

  const quotePricing = calculateQuotePricing(quoteItems, installationRequired);

  const resetForm = () => {
    setIsSubmitted(false);
    setQuoteItems([]);
    setCustomerInfo({
      name: "",
      email: "",
      phone: "",
      address: "",
      company: "",
    });
    setAdditionalNotes("");
    setProductSearch("");
    setProjectType("commercial");
    setInstallationRequired(true);
    setFormErrors({});
  };

  const handleSubmit = async () => {
    const errors = validateQuoteCustomer(customerInfo);

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});

    setIsSubmitting(true);

    const quoteRequest: QuoteRequest = {
      customer: {
        name: customerInfo.name,
        email: customerInfo.email,
        phone: customerInfo.phone || null,
        address: customerInfo.address,
        company: customerInfo.company || null,
      },
      products: quoteItems.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
        notes: item.notes,
      })),
      project_type: projectType,
      installation_required: installationRequired,
      notes: additionalNotes.trim() || undefined,
    };

    try {
      if (onQuoteSubmit) {
        await onQuoteSubmit(quoteRequest);
      }
      setIsSubmitted(true);
    } catch (error) {
      console.error("Error submitting quote:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubmitted) {
    return (
      <Card className="overflow-hidden rounded-xl border-border bg-card shadow-none">
        <CardHeader className="pb-2 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <CardTitle className="pt-3 text-2xl font-semibold text-foreground">
            Cotizacion preparada
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="mx-auto max-w-2xl text-sm leading-7 text-muted-foreground sm:text-base">
            Tu solicitud ya quedo registrada para ventas. El equipo comercial ya
            puede revisarla en dashboard y responder con una propuesta por
            volumen.
          </p>
          <div className="mt-6 flex justify-center">
            <Button
              onClick={resetForm}
              className="rounded-lg bg-primary px-6 font-semibold text-primary-foreground transition-colors hover:opacity-90 cursor-pointer"
            >
              Crear nueva cotizacion
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_380px]">
      <div className="space-y-6">
        <Card className="overflow-hidden rounded-xl border-border bg-card shadow-none">
          <CardHeader className="border-b border-border bg-card pb-5">
            <div className="flex items-start gap-4">
              <div>
                <CardTitle className="text-2xl font-semibold text-foreground">
                  Arma la base de tu cotizacion
                </CardTitle>
                <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
                  Busca referencias, agrega equipos al pedido y deja una mezcla
                  lista para negociar precio por volumen.
                </p>
                <p className="mt-3 text-xs font-medium text-muted-foreground">
                  Seleccion de productos
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 sm:p-6">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={productSearch}
                onChange={(event) => {
                  setProductSearch(event.target.value);
                  setProductPage(1);
                }}
                placeholder="Buscar por producto, marca o categoria"
                className="h-12 rounded-lg border-input pl-11 text-sm"
              />
            </div>

            {availableProducts.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-border bg-muted px-5 py-10 text-center text-sm text-muted-foreground">
                {products.length === quoteItems.length
                  ? "Todos los productos visibles ya estan dentro de la cotizacion."
                  : "No encontramos productos con esa busqueda."}
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="grid gap-3 md:grid-cols-2">
                  {paginatedAvailableProducts.map((product) => {
                    const image = getPrimaryImage(product);
                    const hasPromotion =
                      Boolean(product.onSale) &&
                      typeof product.originalPrice === "number" &&
                      product.originalPrice > product.price;

                    return (
                      <article
                        key={product.id}
                        className={`flex items-center gap-4 rounded-lg border p-3 transition-colors ${
                          hasPromotion
                            ? "border-primary/40 bg-muted/40"
                            : "border-border bg-card hover:border-primary/40"
                        }`}
                      >
                        <div className="relative aspect-square w-18 overflow-hidden rounded-lg bg-muted">
                          {hasPromotion ? (
                            <div className="absolute left-2 top-2 z-10 rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
                              -{product.discountPercent ?? 0}%
                            </div>
                          ) : null}
                          <StoreImage
                            src={image}
                            alt={product.name}
                            fill
                            sizes="72px"
                            unoptimized
                            className="object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="line-clamp-2 text-sm font-semibold text-foreground">
                            {product.name}
                          </h4>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {[product.brand, product.category]
                              .filter(Boolean)
                              .join(" • ") || "Producto disponible"}
                          </p>
                          <div className="mt-2">
                            {hasPromotion ? (
                              <p className="text-xs font-semibold text-muted-foreground line-through">
                                {formatPrice(product.originalPrice!)}
                              </p>
                            ) : null}
                            <p className="text-base font-semibold text-foreground">
                              {formatPrice(product.price)}
                            </p>
                          </div>
                        </div>

                        <Button
                          type="button"
                          onClick={() => addProduct(product)}
                          className="rounded-lg bg-primary px-4 text-primary-foreground transition-colors hover:opacity-90 cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                          Agregar
                        </Button>
                      </article>
                    );
                  })}
                </div>

                {availableProductPages > 1 ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-3">
                    <p className="text-sm text-muted-foreground">
                      Pagina{" "}
                      <span className="font-bold text-foreground">
                        {safeProductPage}
                      </span>{" "}
                      de{" "}
                      <span className="font-bold text-foreground">
                        {availableProductPages}
                      </span>
                    </p>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setProductPage((current) => Math.max(1, current - 1))
                        }
                        disabled={safeProductPage <= 1}
                        className="rounded-lg transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Anterior
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setProductPage((current) =>
                            Math.min(availableProductPages, current + 1),
                          )
                        }
                        disabled={safeProductPage >= availableProductPages}
                        className="rounded-lg transition-colors cursor-pointer"
                      >
                        Siguiente
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-none">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Package2 className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-xl font-semibold text-foreground">
                  Productos seleccionados
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Ajusta cantidades, deja notas y define la mezcla final.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 sm:p-6">
            {quoteItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border bg-muted px-5 py-10 text-center">
                <Calculator className="mx-auto h-10 w-10 text-muted-foreground" />
                <p className="mt-3 text-sm font-semibold text-muted-foreground">
                  Agrega productos para comenzar la cotizacion.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {quoteItems.map((item) => {
                  const image = getPrimaryImage(item.product);
                  const hasPromotion =
                    Boolean(item.product.onSale) &&
                    typeof item.product.originalPrice === "number" &&
                    item.product.originalPrice > item.product.price;

                  return (
                    <article
                      key={item.product.id}
                      className="rounded-lg border border-border bg-card p-4"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                        <div className="flex items-center gap-4">
                          <div className="relative aspect-square w-20 overflow-hidden rounded-lg bg-muted">
                            {hasPromotion ? (
                              <div className="absolute left-2 top-2 z-10 rounded-md bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-950 dark:bg-amber-500/15 dark:text-amber-300">
                                -{item.product.discountPercent ?? 0}%
                              </div>
                            ) : null}
                            <StoreImage
                              src={image}
                              alt={item.product.name}
                              fill
                              sizes="80px"
                              unoptimized
                              className="object-cover"
                            />
                          </div>

                          <div className="min-w-0">
                            <h4 className="text-sm font-semibold text-foreground">
                              {item.product.name}
                            </h4>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {[item.product.brand, item.product.category]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                            <div className="mt-2">
                              {hasPromotion ? (
                                <p className="text-xs font-semibold text-muted-foreground line-through">
                                  {formatPrice(item.product.originalPrice!)} c/u
                                </p>
                              ) : null}
                              <p className="text-sm font-semibold text-foreground">
                                {formatPrice(item.product.price)} c/u
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col gap-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="inline-flex items-center rounded-lg border border-input bg-background p-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateQuantity(
                                    item.product.id,
                                    item.quantity - 1,
                                  )
                                }
                                className="h-8 rounded-md px-3 transition-colors hover:bg-muted cursor-pointer"
                              >
                                -
                              </Button>
                              <span className="min-w-10 px-2 text-center text-sm font-black text-foreground">
                                {item.quantity}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateQuantity(
                                    item.product.id,
                                    item.quantity + 1,
                                  )
                                }
                                className="h-8 rounded-md px-3 transition-colors hover:bg-muted cursor-pointer"
                              >
                                +
                              </Button>
                            </div>

                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => removeProduct(item.product.id)}
                              className="rounded-lg border-rose-200 text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                              Quitar
                            </Button>
                          </div>

                          <Input
                            placeholder="Notas por item: color, ubicacion, prioridad, compatibilidad..."
                            value={item.notes || ""}
                            onChange={(event) =>
                              updateNotes(item.product.id, event.target.value)
                            }
                            className="rounded-xl border-input"
                          />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-xl border-border bg-card shadow-none">
          <CardHeader className="border-b border-border">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Building className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-xl font-black text-foreground">
                  Cliente y proyecto
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Completa el contexto comercial y tecnico en un solo paso.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 p-5 sm:p-6">
            <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Nombre completo *</Label>
                    <Input
                      id="name"
                      value={customerInfo.name}
                      onChange={(event) => {
                        setCustomerInfo({
                          ...customerInfo,
                          name: event.target.value,
                        });

                        if (formErrors.name) {
                          setFormErrors((prev) => ({ ...prev, name: "" }));
                        }
                      }}
                      placeholder="Nombre del contacto"
                      className={`rounded-xl border-input ${
                        formErrors.name
                          ? "border-red-500 focus:border-red-500"
                          : ""
                      }`}
                    />
                    {formErrors.name && (
                      <p className="text-sm text-red-500">{formErrors.name}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={customerInfo.email}
                      onChange={(event) =>
                        setCustomerInfo({
                          ...customerInfo,
                          email: event.target.value,
                        })
                      }
                      placeholder="correo@empresa.com"
                      className="rounded-xl border-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Telefono</Label>
                    <Input
                      id="phone"
                      value={customerInfo.phone}
                      onChange={(event) =>
                        setCustomerInfo({
                          ...customerInfo,
                          phone: event.target.value,
                        })
                      }
                      placeholder="+591 ..."
                      className="rounded-xl border-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company">Empresa</Label>
                    <Input
                      id="company"
                      value={customerInfo.company}
                      onChange={(event) =>
                        setCustomerInfo({
                          ...customerInfo,
                          company: event.target.value,
                        })
                      }
                      placeholder="Empresa o integrador"
                      className="rounded-xl border-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Direccion de instalacion *</Label>
                  <Textarea
                    id="address"
                    value={customerInfo.address}
                    onChange={(event) => {
                      setCustomerInfo({
                        ...customerInfo,
                        address: event.target.value,
                      });

                      if (formErrors.address) {
                        setFormErrors((prev) => ({ ...prev, address: "" }));
                      }
                    }}
                    placeholder="Direccion, ciudad, zona y referencias del proyecto (mínimo 10 caracteres)"
                    rows={5}
                    className={`rounded-lg border-input ${
                      formErrors.address
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }`}
                  />
                  {formErrors.address && (
                    <p className="text-sm text-red-500">{formErrors.address}</p>
                  )}
                </div>
              </div>

              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="project-type">Tipo de proyecto</Label>
                  <Select
                    value={projectType}
                    onValueChange={(value: QuoteRequest["project_type"]) =>
                      setProjectType(value)
                    }
                  >
                    <SelectTrigger
                      id="project-type"
                      className="h-12 rounded-xl border-input"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {projectTypes.map((type) => {
                        const Icon = type.icon;
                        return (
                          <SelectItem key={type.value} value={type.value}>
                            <div className="flex items-start gap-2">
                              <Icon className="mt-0.5 h-4 w-4" />
                              <div>
                                <div className="font-semibold">
                                  {type.label}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {type.description}
                                </div>
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="border-t border-border pt-4">
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="installation"
                      checked={installationRequired}
                      onCheckedChange={(checked) =>
                        setInstallationRequired(Boolean(checked))
                      }
                      className="mt-1"
                    />
                    <div>
                      <Label
                        htmlFor="installation"
                        className="flex items-center gap-2 text-sm font-bold text-foreground"
                      >
                        <Wrench className="h-4 w-4 text-primary" />
                        Requiero servicio de instalacion
                      </Label>
                      <p className="mt-1 text-sm leading-6 text-muted-foreground">
                        Ideal para proyectos llave en mano, integracion y puesta
                        en marcha.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notas adicionales</Label>
                  <Textarea
                    id="notes"
                    value={additionalNotes}
                    onChange={(event) => setAdditionalNotes(event.target.value)}
                    placeholder="Describe prioridades, volumen estimado, condiciones de entrega o cualquier detalle comercial relevante..."
                    rows={7}
                    className="rounded-lg border-input"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
        <Card className="overflow-hidden rounded-xl border-border bg-card shadow-none xl:max-h-[calc(100vh-7rem)] xl:overflow-hidden">
          <CardHeader className="border-b border-border px-4 pb-3 pt-4 sm:px-5 dark:border-white/10 dark:bg-transparent">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Resumen comercial
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Todo lo necesario para enviar una solicitud clara.
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent
            className="space-y-5 p-5 sm:p-6 xl:overflow-y-auto"
            style={{
              scrollbarWidth: "thin",
              scrollbarColor: "rgba(148,148,148,0.45) transparent",
            }}
          >
            <dl className="grid grid-cols-3 gap-3 border-b border-border pb-4">
              <div>
                <dt className="text-xs text-muted-foreground">Items</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">
                  {quoteItems.length}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Unidades</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">
                  {totalQuantity}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Descuento</dt>
                <dd className="mt-1 text-lg font-semibold text-foreground">
                  {quotePricing.discountPercentage}%
                </dd>
              </div>
            </dl>

            <div className="border-b border-border pb-4">
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium text-muted-foreground">
                    Subtotal
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatPrice(quotePricing.subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium text-muted-foreground">
                    Descuento por volumen
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    -{formatPrice(quotePricing.discountAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="font-medium text-muted-foreground">
                    Instalacion
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatPrice(quotePricing.installationCost)}
                  </span>
                </div>
                <div className="border-t border-border pt-3">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-foreground">
                      Total referencial
                    </span>
                    <span className="text-xl font-semibold text-foreground">
                      {formatPrice(quotePricing.total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <div className="mb-3">
                <p className="text-sm font-semibold text-foreground">
                  Tramos de volumen
                </p>
              </div>
              <div className="space-y-2">
                {VOLUME_DISCOUNTS.map((discount) => {
                  const isActive =
                    totalQuantity >= discount.min &&
                    totalQuantity <= discount.max;

                  return (
                    <div
                      key={`${discount.min}-${discount.max}`}
                      className={`flex items-center justify-between border-b border-border py-2 text-sm last:border-0 ${
                        isActive
                          ? "font-semibold text-primary"
                          : "text-muted-foreground"
                      }`}
                    >
                      <span>
                        {formatVolumeRange(discount.min, discount.max)}
                      </span>
                      <span className="font-black">{discount.discount}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={
                quoteItems.length === 0 ||
                !customerInfo.name ||
                !customerInfo.email ||
                !customerInfo.address ||
                isSubmitting
              }
              className="h-12 w-full rounded-lg bg-primary text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 disabled:opacity-50 cursor-pointer"
              size="lg"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  Preparando solicitud...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Realizar solicitud
                </span>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
