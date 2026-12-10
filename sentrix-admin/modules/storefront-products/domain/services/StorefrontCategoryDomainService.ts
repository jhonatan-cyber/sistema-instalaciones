







function cleanStorefrontCategoryName(name: string): string {
  return name.replace(/\s+/g, " ").trim()
}

function toStorefrontCategoryTitleCase(value: string): string {
  const uppercaseWords = new Set(["ip", "sd", "tv", "utp", "wifi", "cctv", "dvr", "nvr"])

  return value
    .split(" ")
    .filter(Boolean)
    .map((word) => {
      const normalizedWord = word.toLowerCase()
      if (uppercaseWords.has(normalizedWord)) {
        return normalizedWord.toUpperCase()
      }
      return normalizedWord.charAt(0).toUpperCase() + normalizedWord.slice(1)
    })
    .join(" ")
}

function normalizeStorefrontCategoryComparable(value: string): string {
  return cleanStorefrontCategoryName(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
}

function stripStorefrontCategoryVariants(value: string): string {
  return cleanStorefrontCategoryName(value)
    .replace(/\b\d+\s*(mp|mpx|megapixel|megapixeles|megapixels)\b/gi, "")
    .replace(/\b\d+\s*(ch|canal|canales)\b/gi, "")
    .replace(/\b\d+\s*(gb|tb)\b/gi, "")
    .replace(/\(([^)]*(mp|mpx|megapixel|megapixeles|ch|canal|canales|gb|tb)[^)]*)\)/gi, "")
    .replace(/[-/]+$/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

const storefrontCategoryAliases = new Map<string, string>([
  ["camara analogica", "Camaras Analogicas"],
  ["camaras analogicas", "Camaras Analogicas"],
  ["camaras analogica", "Camaras Analogicas"],
  ["camara ip", "Camaras IP"],
  ["camaras ip", "Camaras IP"],
  ["grabador", "Grabadores"],
  ["grabadores", "Grabadores"],
  ["repetidor de wifi", "Repetidores De Wifi"],
  ["repetidores de wifi", "Repetidores De Wifi"],
  ["micro sd", "Micro SD"],
])







export function getStorefrontCommercialCategoryName(name: string): string {
  const cleanedName = cleanStorefrontCategoryName(name)
  const strippedName = stripStorefrontCategoryVariants(cleanedName)
  const comparableName = normalizeStorefrontCategoryComparable(
    strippedName || cleanedName,
  )

  return storefrontCategoryAliases.get(comparableName) ?? toStorefrontCategoryTitleCase(strippedName || cleanedName)
}





export function getStorefrontCommercialCategoryKey(name: string): string {
  return normalizeStorefrontCategoryComparable(
    getStorefrontCommercialCategoryName(name),
  )
}
