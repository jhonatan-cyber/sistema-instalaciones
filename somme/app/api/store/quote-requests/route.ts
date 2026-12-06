import { NextRequest, NextResponse } from "next/server"
import { randomBytes } from "node:crypto"
import { prisma } from "@/lib/prisma"

export const dynamic = "force-dynamic"

type QuoteRequestBody = {
  customer?: {
    name?: string
    email?: string
    phone?: string | null
    address?: string
    company?: string | null
  }
  products?: Array<{
    product_id?: string
    quantity?: number
    notes?: string
  }>
  project_type?: string
  installation_required?: boolean
  notes?: string
  source?: string
}

function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

function validatePhone(phone: string): boolean {
  const phoneRegex = /^[+]?[\d\s\-()]+$/
  return phone.length >= 7 && phoneRegex.test(phone)
}

function validateStringLength(value: string, minLength: number, maxLength: number): boolean {
  return value.length >= minLength && value.length <= maxLength
}

function createRequestCode() {
  const suffix = randomBytes(2).toString("hex").toUpperCase()
  return `SC-${Date.now().toString().slice(-8)}-${suffix}`
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as QuoteRequestBody
    const customerName = body.customer?.name?.trim()
    const customerEmail = body.customer?.email?.trim()
    const customerAddress = body.customer?.address?.trim()
    const products = Array.isArray(body.products) ? body.products : []

    // Validación mejorada del nombre
    if (!customerName || !validateStringLength(customerName, 2, 100)) {
      return NextResponse.json(
        { error: "El nombre debe tener entre 2 y 100 caracteres." },
        { status: 400 },
      )
    }

    // Validación mejorada del email
    if (!customerEmail || !validateEmail(customerEmail)) {
      return NextResponse.json(
        { error: "El email no es válido." },
        { status: 400 },
      )
    }

    // Validación mejorada de la dirección
    if (!customerAddress || !validateStringLength(customerAddress, 10, 500)) {
      return NextResponse.json(
        { error: "La dirección debe tener entre 10 y 500 caracteres." },
        { status: 400 },
      )
    }

    // Validación del teléfono (si se proporciona)
    const customerPhone = body.customer?.phone?.trim()
    if (customerPhone && !validatePhone(customerPhone)) {
      return NextResponse.json(
        {
          error: "El teléfono no es válido. Debe contener al menos 7 dígitos.",
        },
        { status: 400 },
      );
    }

    // Validación de la empresa (si se proporciona)
    const customerCompany = body.customer?.company?.trim()
    if (customerCompany && !validateStringLength(customerCompany, 2, 100)) {
      return NextResponse.json(
        {
          error: "El nombre de la empresa debe tener entre 2 y 100 caracteres.",
        },
        { status: 400 },
      );
    }

    // Validación del tipo de proyecto
    const projectType = body.project_type?.trim()
    const validProjectTypes = ["residential", "commercial", "industrial"]
    if (projectType && !validProjectTypes.includes(projectType)) {
      return NextResponse.json(
        { error: "El tipo de proyecto no es válido." },
        { status: 400 },
      )
    }

    // Validación de notas (si se proporcionan)
    const notes = body.notes?.trim()
    if (notes && notes.length > 1000) {
      return NextResponse.json(
        { error: "Las notas no pueden exceder 1000 caracteres." },
        { status: 400 },
      )
    }

    if (products.length === 0) {
      return NextResponse.json(
        { error: "Debes incluir al menos un producto en la solicitud." },
        { status: 400 },
      )
    }

    const productIds = products
      .map((item) => item.product_id?.trim())
      .filter((value): value is string => Boolean(value))

    const catalogProducts = await prisma.productCatalog.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        code: true,
        name: true,
        photo: true,
        salePrice: true,
      },
    })

    const catalogProductsMap = new Map(catalogProducts.map((product) => [product.id, product]))

    for (const item of products) {
      const productId = item.product_id?.trim()
      if (!productId || !catalogProductsMap.has(productId)) {
        return NextResponse.json(
          {
            error: "Uno o mas productos de la solicitud no existen en el catalogo.",
          },
          { status: 400 },
        );
      }

      if (!item.quantity || item.quantity <= 0) {
        return NextResponse.json(
          { error: "Las cantidades deben ser mayores a cero." },
          { status: 400 },
        )
      }

      // Validación de notas por producto
      if (item.notes && item.notes.length > 200) {
        return NextResponse.json(
          {
            error: "Las notas de los productos no pueden exceder 200 caracteres.",
          },
          { status: 400 },
        );
      }
    }

    const code = createRequestCode()

    const created = await prisma.storeQuotationRequest.create({
      data: {
        code,
        customerName,
        customerEmail,
        customerPhone: customerPhone || null,
        customerAddress,
        company: customerCompany || null,
        projectType: projectType || "commercial",
        installationRequired: Boolean(body.installation_required),
        notes: notes || null,
        source: body.source?.trim() || "storefront",
        items: {
          create: products.map((item) => {
            const product = catalogProductsMap.get(item.product_id!.trim())!
            const quantity = Number(item.quantity)

            return {
              productCatalogId: product.id,
              productCode: product.code,
              productName: product.name,
              productPhoto: product.photo,
              unitPrice: Number(product.salePrice),
              quantity,
              subtotal: Number(product.salePrice) * quantity,
              notes: item.notes?.trim() || null,
            };
          }),
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        request: {
          id: created.id,
          code: created.code,
          status: created.status,
          createdAt: created.createdAt,
        },
      },
      { status: 201 },
    )
  } catch (error) {
    // Log error without console.error for production
   
    return NextResponse.json(
      { error: "No se pudo registrar la solicitud de cotizacion." },
      { status: 500 },
    )
  }
}
