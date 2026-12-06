/**
 * ProductImageSuggestionService - AI-powered product image suggestion
 * Migrated from lib/server/product-image-suggestions.ts
 */
import path from "path"

import OpenAI from "openai"

export type ProductImageSuggestionInput = {
  productCatalogId?: string | null
  assetKind?: "product" | "brand_logo"
  name: string
  brandName?: string | null
  model?: string | null
  categoryName?: string | null
  description?: string | null
}

export type ProductImageSuggestion = {
  id: string
  imageUrl: string
  thumbnailUrl: string
  title: string
  sourcePage: string
  sourceDomain: string
  query: string
  width?: number | null
  height?: number | null
  trustScore: number
  qualityScore: number
  relevanceScore: number
  totalScore: number
  matchLabel: "high" | "medium" | "low"
  reasons: string[]
}

type DuckDuckGoImageResult = {
  title?: string
  image?: string
  thumbnail?: string
  url?: string
  source?: string
  width?: number
  height?: number
}

type RankedSuggestion = ProductImageSuggestion & {
  dedupeKey: string
}

const trustedDomains = [
  "hikvision.com",
  "dahuasecurity.com",
  "dahuatech.com",
  "tp-link.com",
  "tplink.com",
  "ubnt.com",
  "ui.com",
  "ubiquiti.com",
  "paradox.com",
  "intelbras.com",
  "imou.com",
  "mercusys.com",
  "seagate.com",
  "amazon.com",
  "mercadolibre.com",
  "aliexpress.com",
]

const softTrustedDomains = [
  "memorykings.com.pe",
  "syscamperu.com",
  "intcomex.com",
  "pcfactory.cl",
  "steren.com.mx",
  "venprotech.com",
  "aibitech.com",
]

const blockedDomains = [
  "pinterest.com",
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "youtube.com",
  "wikipedia.org",
]

let aiClient: OpenAI | null | undefined

function getAiClient() {
  if (aiClient !== undefined) return aiClient

  const apiKey = process.env.AI_API_KEY?.trim()
  const baseURL = process.env.AI_BASE_URL?.trim()

  if (!apiKey) {
    aiClient = null
    return aiClient
  }

  aiClient = new OpenAI({
    baseURL: baseURL || "https://api.openai.com/v1",
    apiKey,
    timeout: 60_000,
    maxRetries: 2,
  })

  return aiClient
}

function normalizeText(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

function tokenize(value: string | null | undefined) {
  return normalizeText(value)
    .split(/[^a-z0-9]+/i)
    .filter((token) => token.length >= 2)
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function normalizeQueryPart(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : ""
}

function fallbackQueries(input: ProductImageSuggestionInput) {
  const name = normalizeQueryPart(input.name)
  const brandName = normalizeQueryPart(input.brandName)
  const model = normalizeQueryPart(input.model)
  const categoryName = normalizeQueryPart(input.categoryName)

  if (input.assetKind === "brand_logo") {
    const candidates = [
      `${name} logo`,
      `${name} official logo`,
      `${name} brand logo png`,
      `${brandName || name} logo png`,
      `${name} marca logo`,
    ]

    return Array.from(new Set(candidates.filter(Boolean))).slice(0, 5)
  }

  const candidates = [
    [brandName, model, name].filter(Boolean).join(" "),
    [brandName, name].filter(Boolean).join(" "),
    [name, model].filter(Boolean).join(" "),
    [brandName, categoryName, model].filter(Boolean).join(" "),
    [name, categoryName].filter(Boolean).join(" "),
  ]

  return Array.from(new Set(candidates.filter(Boolean))).slice(0, 5)
}

async function buildAiQueries(input: ProductImageSuggestionInput) {
  const client = getAiClient()
  if (!client) return fallbackQueries(input)

  try {
    const response = await client.chat.completions.create({
      model: process.env.AI_MODEL ?? "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content:
            input.assetKind === "brand_logo"
              ? "Genera consultas cortas para buscar logos reales de una marca comercial. Responde solo JSON valido."
              : "Genera consultas cortas para buscar imagenes reales de un producto comercial. Responde solo JSON valido.",
        },
        {
          role: "user",
          content: JSON.stringify({
            task: "generate_image_queries",
            rules: [
              "Devuelve entre 3 y 5 consultas",
              input.assetKind === "brand_logo"
                ? "Prioriza nombre de marca y la palabra logo"
                : "Prioriza marca, modelo y nombre",
              "Evita palabras innecesarias",
              input.assetKind === "brand_logo"
                ? "Prefiere logo oficial, png o identidad visual de la marca"
                : "Usa palabras comerciales habituales del fabricante o tiendas",
            ],
            product: input,
            format: { queries: [input.assetKind === "brand_logo" ? "marca logo oficial" : "marca modelo nombre"] },
          }),
        },
      ],
    })

    const content = response.choices[0]?.message?.content ?? ""
    const match = content.match(/\{[\s\S]*\}/)
    if (!match) return fallbackQueries(input)

    const parsed = JSON.parse(match[0]) as { queries?: string[] }
    const queries = Array.isArray(parsed.queries)
      ? parsed.queries
          .filter((value): value is string => typeof value === "string")
          .map((value) => value.trim())
          .filter(Boolean)
      : []

    return queries.length > 0 ? queries.slice(0, 5) : fallbackQueries(input)
  } catch {
    return fallbackQueries(input)
  }
}

async function getDuckDuckGoVqd(query: string) {
  const response = await fetch(
    `https://duckduckgo.com/?q=${encodeURIComponent(query)}&iax=images&ia=images`,
    {
      headers: {
        "user-agent": "Mozilla/5.0",
      },
      cache: "no-store",
    },
  )

  if (!response.ok) return null

  const html = await response.text()
  const match =
    html.match(/vqd='([^']+)'/) ||
    html.match(/vqd="([^"]+)"/) ||
    html.match(/"vqd":"([^"]+)"/)

  return match?.[1] ?? null
}

async function searchDuckDuckGoImages(query: string) {
  const vqd = await getDuckDuckGoVqd(query)
  if (!vqd) return []

  const response = await fetch(
    `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${encodeURIComponent(vqd)}&f=,,,&p=1`,
    {
      headers: {
        "user-agent": "Mozilla/5.0",
        referer: "https://duckduckgo.com/",
      },
      cache: "no-store",
    },
  )

  if (!response.ok) return []

  const payload = (await response.json()) as { results?: DuckDuckGoImageResult[] }
  return Array.isArray(payload.results) ? payload.results : []
}

function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return ""
  }
}

function isSupportedImageUrl(url: string) {
  if (!url) return false
  if (!/^https?:\/\//i.test(url)) return false

  const lower = url.toLowerCase()
  return !lower.includes("base64,")
}

function getTrustScore(domain: string, reasons: string[]) {
  if (!domain) return 0

  if (blockedDomains.some((candidate) => domain === candidate || domain.endsWith(`.${candidate}`))) {
    reasons.push("Fuente descartable o poco confiable")
    return -100
  }

  if (trustedDomains.some((candidate) => domain === candidate || domain.endsWith(`.${candidate}`))) {
    reasons.push("Fuente priorizada")
    return 40
  }

  if (softTrustedDomains.some((candidate) => domain === candidate || domain.endsWith(`.${candidate}`))) {
    reasons.push("Fuente comercial util")
    return 20
  }

  return 6
}

function getQualityScore(width: number | null | undefined, height: number | null | undefined, reasons: string[]) {
  const w = width ?? 0
  const h = height ?? 0
  const minSide = Math.min(w || 0, h || 0)
  const maxSide = Math.max(w || 0, h || 0)

  if (minSide < 240 || maxSide < 320) {
    reasons.push("Resolucion muy baja")
    return -20
  }

  if (minSide >= 900) {
    reasons.push("Alta resolucion")
    return 20
  }

  if (minSide >= 500) {
    reasons.push("Resolucion adecuada")
    return 12
  }

  reasons.push("Resolucion aceptable")
  return 4
}

function getRelevanceScore(
  input: ProductImageSuggestionInput,
  title: string,
  sourcePage: string,
  query: string,
  reasons: string[],
) {
  const titleComparable = normalizeText(`${title} ${sourcePage}`)
  const nameComparable = normalizeText(input.name)
  const brandComparable = normalizeText(input.brandName)
  const modelComparable = normalizeText(input.model)
  const categoryComparable = normalizeText(input.categoryName)
  const nameTokens = tokenize(input.name)
  const categoryTokens = tokenize(input.categoryName)
  const isBrandLogo = input.assetKind === "brand_logo"

  let score = 0

  if (modelComparable) {
    const modelRegex = new RegExp(`\\b${escapeRegex(modelComparable).replace(/\s+/g, "\\s+")}\\b`, "i")
    if (modelRegex.test(titleComparable)) {
      score += 35
      reasons.push("Modelo detectado")
    }
  }

  if (brandComparable && titleComparable.includes(brandComparable)) {
    score += 18
    reasons.push("Marca detectada")
  }

  if (isBrandLogo && (titleComparable.includes("logo") || titleComparable.includes("brand"))) {
    score += 28
    reasons.push("Logo detectado")
  }

  if (isBrandLogo && (titleComparable.includes("official") || titleComparable.includes("oficial"))) {
    score += 10
    reasons.push("Fuente oficial")
  }

  if (nameComparable && titleComparable.includes(nameComparable.slice(0, Math.min(nameComparable.length, 32)))) {
    score += 15
    reasons.push("Nombre muy cercano")
  }

  const tokenHits = nameTokens.filter((token) => titleComparable.includes(token)).length
  if (tokenHits > 0) {
    score += Math.min(18, tokenHits * 4)
    reasons.push(`Coincidencia de nombre: ${tokenHits} termino(s)`)
  }

  const categoryHits = categoryTokens.filter((token) => titleComparable.includes(token)).length
  if (categoryHits > 0) {
    score += Math.min(8, categoryHits * 2)
    reasons.push("Categoria compatible")
  }

  if (isBrandLogo && /(icon|favicon|avatar|profile)/i.test(titleComparable)) {
    score -= 14
    reasons.push("Posible icono o avatar")
  }

  if (normalizeText(query) && titleComparable.includes(normalizeText(query).split(" ")[0] ?? "")) {
    score += 4
  }

  return score
}

function getMatchLabel(totalScore: number): "high" | "medium" | "low" {
  if (totalScore >= 60) return "high"
  if (totalScore >= 35) return "medium"
  return "low"
}

function buildDedupeKey(result: DuckDuckGoImageResult) {
  const imageUrl = result.image?.trim() ?? ""
  const title = normalizeText(result.title ?? "")
  const pathname = imageUrl ? new URL(imageUrl).pathname.toLowerCase() : ""
  return `${pathname}|${title}`
}

function rankSuggestion(input: ProductImageSuggestionInput, query: string, result: DuckDuckGoImageResult, index: number): RankedSuggestion | null {
  const imageUrl = result.image?.trim()
  const thumbnailUrl = result.thumbnail?.trim() || imageUrl
  const sourcePage = result.url?.trim() || result.source?.trim() || imageUrl

  if (!imageUrl || !thumbnailUrl || !sourcePage) return null
  if (!isSupportedImageUrl(imageUrl)) return null

  const reasons: string[] = []
  const sourceDomain = getDomain(sourcePage)
  const trustScore = getTrustScore(sourceDomain, reasons)
  if (trustScore <= -100) return null

  const qualityScore = getQualityScore(result.width ?? null, result.height ?? null, reasons)
  const relevanceScore = getRelevanceScore(
    input,
    result.title?.trim() || path.basename(new URL(imageUrl).pathname),
    sourcePage,
    query,
    reasons,
  )
  const totalScore = trustScore + qualityScore + relevanceScore

  if (totalScore < 18) return null

  return {
    id: `${query}-${index}`,
    imageUrl,
    thumbnailUrl,
    title: result.title?.trim() || path.basename(new URL(imageUrl).pathname),
    sourcePage,
    sourceDomain,
    query,
    width: result.width ?? null,
    height: result.height ?? null,
    trustScore,
    qualityScore,
    relevanceScore,
    totalScore,
    matchLabel: getMatchLabel(totalScore),
    reasons,
    dedupeKey: buildDedupeKey(result),
  }
}

export async function suggestProductImages(input: ProductImageSuggestionInput) {
  const queries = await buildAiQueries(input)
  const seenKeys = new Set<string>()
  const suggestions: RankedSuggestion[] = []

  for (const query of queries) {
    const results = await searchDuckDuckGoImages(query)

    for (const [index, result] of results.entries()) {
      const ranked = rankSuggestion(input, query, result, index)
      if (!ranked) continue
      if (seenKeys.has(ranked.dedupeKey)) continue

      seenKeys.add(ranked.dedupeKey)
      suggestions.push(ranked)
    }
  }

  suggestions.sort((left, right) => {
    if (right.totalScore !== left.totalScore) return right.totalScore - left.totalScore
    if ((right.width ?? 0) !== (left.width ?? 0)) return (right.width ?? 0) - (left.width ?? 0)
    return left.sourceDomain.localeCompare(right.sourceDomain, "es")
  })

  return {
    queries,
    suggestions: suggestions.slice(0, 12),
  }
}
