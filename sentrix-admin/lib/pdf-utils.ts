













export function pdfStr(text: string | null | undefined): string {
  if (!text) return "";






  return text.normalize("NFC");
}





const LATIN1_FALLBACKS: Record<string, string> = {
  "\u2013": "-",
  "\u2014": "-",
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2026": "...",
  "\u00AB": "<<",
  "\u00BB": ">>",
};





export function sanitizePdfText(text: string | null | undefined): string {
  if (!text) return "";

  let result = text.normalize("NFC");


  for (const [char, replacement] of Object.entries(LATIN1_FALLBACKS)) {
    result = result.split(char).join(replacement);
  }



  result = result.replace(/[\u0100-\uFFFF]/g, (c) => {

    const decomposed = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return decomposed || "?";
  });

  return result;
}
