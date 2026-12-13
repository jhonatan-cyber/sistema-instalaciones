import OpenAI from "openai";
import {
  rankSuggestion,
  type DuckDuckGoImageResult,
  type RankedSuggestion,
} from "./product-image-ranking";

export type ProductImageSuggestionInput = {
  productCatalogId?: string | null;
  assetKind?: "product" | "brand_logo";
  name: string;
  brandName?: string | null;
  model?: string | null;
  categoryName?: string | null;
  description?: string | null;
};

export type ProductImageSuggestion = {
  id: string;
  imageUrl: string;
  thumbnailUrl: string;
  title: string;
  sourcePage: string;
  sourceDomain: string;
  query: string;
  width?: number | null;
  height?: number | null;
  trustScore: number;
  qualityScore: number;
  relevanceScore: number;
  totalScore: number;
  matchLabel: "high" | "medium" | "low";
  reasons: string[];
};

let aiClient: OpenAI | null | undefined;

function getAiClient() {
  if (aiClient !== undefined) return aiClient;

  const apiKey = process.env.AI_API_KEY?.trim();
  const baseURL = process.env.AI_BASE_URL?.trim();

  if (!apiKey) {
    aiClient = null;
    return aiClient;
  }

  aiClient = new OpenAI({
    baseURL: baseURL || "https://api.openai.com/v1",
    apiKey,
    timeout: 60_000,
    maxRetries: 2,
  });

  return aiClient;
}

function normalizeQueryPart(value: string | null | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function fallbackQueries(input: ProductImageSuggestionInput) {
  const name = normalizeQueryPart(input.name);
  const brandName = normalizeQueryPart(input.brandName);
  const model = normalizeQueryPart(input.model);
  const categoryName = normalizeQueryPart(input.categoryName);

  if (input.assetKind === "brand_logo") {
    const candidates = [
      `${name} logo`,
      `${name} official logo`,
      `${name} brand logo png`,
      `${brandName || name} logo png`,
      `${name} marca logo`,
    ];

    return Array.from(new Set(candidates.filter(Boolean))).slice(0, 5);
  }

  const candidates = [
    [brandName, model, name].filter(Boolean).join(" "),
    [brandName, name].filter(Boolean).join(" "),
    [name, model].filter(Boolean).join(" "),
    [brandName, categoryName, model].filter(Boolean).join(" "),
    [name, categoryName].filter(Boolean).join(" "),
  ];

  return Array.from(new Set(candidates.filter(Boolean))).slice(0, 5);
}

async function buildAiQueries(input: ProductImageSuggestionInput) {
  const client = getAiClient();
  if (!client) return fallbackQueries(input);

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
            format: {
              queries: [
                input.assetKind === "brand_logo"
                  ? "marca logo oficial"
                  : "marca modelo nombre",
              ],
            },
          }),
        },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "";
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return fallbackQueries(input);

    const parsed = JSON.parse(match[0]) as { queries?: string[] };
    const queries = Array.isArray(parsed.queries)
      ? parsed.queries
          .filter((value): value is string => typeof value === "string")
          .map((value) => value.trim())
          .filter(Boolean)
      : [];

    return queries.length > 0 ? queries.slice(0, 5) : fallbackQueries(input);
  } catch {
    return fallbackQueries(input);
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
  );

  if (!response.ok) return null;

  const html = await response.text();
  const match =
    html.match(/vqd='([^']+)'/) ||
    html.match(/vqd="([^"]+)"/) ||
    html.match(/"vqd":"([^"]+)"/);

  return match?.[1] ?? null;
}

async function searchDuckDuckGoImages(query: string) {
  const vqd = await getDuckDuckGoVqd(query);
  if (!vqd) return [];

  const response = await fetch(
    `https://duckduckgo.com/i.js?l=us-en&o=json&q=${encodeURIComponent(query)}&vqd=${encodeURIComponent(vqd)}&f=,,,&p=1`,
    {
      headers: {
        "user-agent": "Mozilla/5.0",
        referer: "https://duckduckgo.com/",
      },
      cache: "no-store",
    },
  );

  if (!response.ok) return [];

  const payload = (await response.json()) as {
    results?: DuckDuckGoImageResult[];
  };
  return Array.isArray(payload.results) ? payload.results : [];
}

export async function suggestProductImages(input: ProductImageSuggestionInput) {
  const queries = await buildAiQueries(input);
  const seenKeys = new Set<string>();
  const suggestions: RankedSuggestion[] = [];

  for (const query of queries) {
    const results = await searchDuckDuckGoImages(query);

    for (const [index, result] of results.entries()) {
      const ranked = rankSuggestion(input, query, result, index);
      if (!ranked) continue;
      if (seenKeys.has(ranked.dedupeKey)) continue;

      seenKeys.add(ranked.dedupeKey);
      suggestions.push(ranked);
    }
  }

  suggestions.sort((left, right) => {
    if (right.totalScore !== left.totalScore)
      return right.totalScore - left.totalScore;
    if ((right.width ?? 0) !== (left.width ?? 0))
      return (right.width ?? 0) - (left.width ?? 0);
    return left.sourceDomain.localeCompare(right.sourceDomain, "es");
  });

  return {
    queries,
    suggestions: suggestions.slice(0, 12),
  };
}
