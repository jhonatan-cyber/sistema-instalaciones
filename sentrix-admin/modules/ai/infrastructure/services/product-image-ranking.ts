import path from "path";
import type {
  ProductImageSuggestion,
  ProductImageSuggestionInput,
} from "./ProductImageSuggestionService";

export type DuckDuckGoImageResult = {
  title?: string;
  image?: string;
  thumbnail?: string;
  url?: string;
  source?: string;
  width?: number;
  height?: number;
};

export type RankedSuggestion = ProductImageSuggestion & {
  dedupeKey: string;
};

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
];

const softTrustedDomains = [
  "memorykings.com.pe",
  "syscamperu.com",
  "intcomex.com",
  "pcfactory.cl",
  "steren.com.mx",
  "venprotech.com",
  "aibitech.com",
];

const blockedDomains = [
  "pinterest.com",
  "facebook.com",
  "instagram.com",
  "tiktok.com",
  "youtube.com",
  "wikipedia.org",
];

export function normalizeText(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function tokenize(value: string | null | undefined) {
  return normalizeText(value)
    .split(/[^a-z0-9]+/i)
    .filter((token) => token.length >= 2);
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getDomain(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function isSupportedImageUrl(url: string) {
  if (!url) return false;
  if (!/^https?:\/\//i.test(url)) return false;

  const lower = url.toLowerCase();
  return !lower.includes("base64,");
}

export function getTrustScore(domain: string, reasons: string[]) {
  if (!domain) return 0;

  if (
    blockedDomains.some(
      (candidate) => domain === candidate || domain.endsWith(`.${candidate}`),
    )
  ) {
    reasons.push("Fuente descartable o poco confiable");
    return -100;
  }

  if (
    trustedDomains.some(
      (candidate) => domain === candidate || domain.endsWith(`.${candidate}`),
    )
  ) {
    reasons.push("Fuente priorizada");
    return 40;
  }

  if (
    softTrustedDomains.some(
      (candidate) => domain === candidate || domain.endsWith(`.${candidate}`),
    )
  ) {
    reasons.push("Fuente comercial util");
    return 20;
  }

  return 6;
}

export function getQualityScore(
  width: number | null | undefined,
  height: number | null | undefined,
  reasons: string[],
) {
  const w = width ?? 0;
  const h = height ?? 0;
  const minSide = Math.min(w || 0, h || 0);
  const maxSide = Math.max(w || 0, h || 0);

  if (minSide < 240 || maxSide < 320) {
    reasons.push("Resolucion muy baja");
    return -20;
  }

  if (minSide >= 900) {
    reasons.push("Alta resolucion");
    return 20;
  }

  if (minSide >= 500) {
    reasons.push("Resolucion adecuada");
    return 12;
  }

  reasons.push("Resolucion aceptable");
  return 4;
}

export function getRelevanceScore(
  input: ProductImageSuggestionInput,
  title: string,
  sourcePage: string,
  query: string,
  reasons: string[],
) {
  const titleComparable = normalizeText(`${title} ${sourcePage}`);
  const nameComparable = normalizeText(input.name);
  const brandComparable = normalizeText(input.brandName);
  const modelComparable = normalizeText(input.model);

  const nameTokens = tokenize(input.name);
  const categoryTokens = tokenize(input.categoryName);
  const isBrandLogo = input.assetKind === "brand_logo";

  let score = 0;

  if (modelComparable) {
    const modelRegex = new RegExp(
      `\\b${escapeRegex(modelComparable).replace(/\s+/g, "\\s+")}\\b`,
      "i",
    );
    if (modelRegex.test(titleComparable)) {
      score += 35;
      reasons.push("Modelo detectado");
    }
  }

  if (brandComparable && titleComparable.includes(brandComparable)) {
    score += 18;
    reasons.push("Marca detectada");
  }

  if (
    isBrandLogo &&
    (titleComparable.includes("logo") || titleComparable.includes("brand"))
  ) {
    score += 28;
    reasons.push("Logo detectado");
  }

  if (
    isBrandLogo &&
    (titleComparable.includes("official") ||
      titleComparable.includes("oficial"))
  ) {
    score += 10;
    reasons.push("Fuente oficial");
  }

  if (
    nameComparable &&
    titleComparable.includes(
      nameComparable.slice(0, Math.min(nameComparable.length, 32)),
    )
  ) {
    score += 15;
    reasons.push("Nombre muy cercano");
  }

  const tokenHits = nameTokens.filter((token) =>
    titleComparable.includes(token),
  ).length;
  if (tokenHits > 0) {
    score += Math.min(18, tokenHits * 4);
    reasons.push(`Coincidencia de nombre: ${tokenHits} termino(s)`);
  }

  const categoryHits = categoryTokens.filter((token) =>
    titleComparable.includes(token),
  ).length;
  if (categoryHits > 0) {
    score += Math.min(8, categoryHits * 2);
    reasons.push("Categoria compatible");
  }

  if (isBrandLogo && /(icon|favicon|avatar|profile)/i.test(titleComparable)) {
    score -= 14;
    reasons.push("Posible icono o avatar");
  }

  if (
    normalizeText(query) &&
    titleComparable.includes(normalizeText(query).split(" ")[0] ?? "")
  ) {
    score += 4;
  }

  return score;
}

export function getMatchLabel(totalScore: number): "high" | "medium" | "low" {
  if (totalScore >= 60) return "high";
  if (totalScore >= 35) return "medium";
  return "low";
}

function buildDedupeKey(result: DuckDuckGoImageResult) {
  const imageUrl = result.image?.trim() ?? "";
  const title = normalizeText(result.title ?? "");
  const pathname = imageUrl ? new URL(imageUrl).pathname.toLowerCase() : "";
  return `${pathname}|${title}`;
}

export function rankSuggestion(
  input: ProductImageSuggestionInput,
  query: string,
  result: DuckDuckGoImageResult,
  index: number,
): RankedSuggestion | null {
  const imageUrl = result.image?.trim();
  const thumbnailUrl = result.thumbnail?.trim() || imageUrl;
  const sourcePage = result.url?.trim() || result.source?.trim() || imageUrl;

  if (!imageUrl || !thumbnailUrl || !sourcePage) return null;
  if (!isSupportedImageUrl(imageUrl)) return null;

  const reasons: string[] = [];
  const sourceDomain = getDomain(sourcePage);
  const trustScore = getTrustScore(sourceDomain, reasons);
  if (trustScore <= -100) return null;

  const qualityScore = getQualityScore(
    result.width ?? null,
    result.height ?? null,
    reasons,
  );
  const relevanceScore = getRelevanceScore(
    input,
    result.title?.trim() || path.basename(new URL(imageUrl).pathname),
    sourcePage,
    query,
    reasons,
  );
  const totalScore = trustScore + qualityScore + relevanceScore;

  if (totalScore < 18) return null;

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
  };
}
