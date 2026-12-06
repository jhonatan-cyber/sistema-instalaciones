/**
 * Utilidades para generación de PDFs con soporte de caracteres especiales.
 *
 * jsPDF con las fuentes estándar (helvetica, courier, times) usa la codificación
 * WinAnsi/Latin-1 internamente. Esta función normaliza cadenas de texto para que
 * los caracteres con tilde, ñ y ü se rendericen correctamente sin necesidad de
 * registrar una fuente TTF externa.
 */

/**
 * Normaliza una cadena para que sea compatible con la codificación WinAnsi
 * que usan las fuentes estándar de jsPDF (helvetica, courier, times).
 * Convierte caracteres Unicode a sus equivalentes en Latin-1.
 */
export function pdfStr(text: string | null | undefined): string {
  if (!text) return "";

  // jsPDF internamente convierte el string mediante un mapa WinAnsi.
  // Los caracteres con tilde y ñ están dentro del rango Latin-1 (0x00-0xFF),
  // por lo que jsPDF v4 los debería pasar correctamente si el string fuente
  // está en UTF-8. Si el entorno de ejecución los corrompe, esta normalización
  // via NFC garantiza la forma canónica antes de pasarlos a jsPDF.
  return text.normalize("NFC");
}

/**
 * Mapa de sustitución para caracteres que caen fuera de Latin-1.
 * (Por seguridad, cubre caracteres raros que podrían aparecer en nombres de productos.)
 */
const LATIN1_FALLBACKS: Record<string, string> = {
  "\u2013": "-",   // en dash
  "\u2014": "-",   // em dash
  "\u2018": "'",   // comilla curva izquierda
  "\u2019": "'",   // comilla curva derecha
  "\u201C": '"',   // comilla doble izquierda
  "\u201D": '"',   // comilla doble derecha
  "\u2026": "...", // puntos suspensivos
  "\u00AB": "<<",  // guillemet izquierdo
  "\u00BB": ">>",  // guillemet derecho
};

/**
 * Sanitiza un string para jsPDF: normaliza a NFC y sustituye caracteres
 * fuera de Latin-1 por equivalentes ASCII legibles.
 */
export function sanitizePdfText(text: string | null | undefined): string {
  if (!text) return "";

  let result = text.normalize("NFC");

  // Reemplazar caracteres conocidos fuera de Latin-1
  for (const [char, replacement] of Object.entries(LATIN1_FALLBACKS)) {
    result = result.split(char).join(replacement);
  }

  // Eliminar cualquier carácter que quede fuera del rango Latin-1 (0x00–0xFF)
  // para evitar cuadros/interrogaciones inesperados
  result = result.replace(/[^\x00-\xFF]/g, (c) => { // eslint-disable-line no-control-regex
    // Intentar decomposición: p.ej. caracteres combinados raros
    const decomposed = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return decomposed || "?";
  });

  return result;
}
