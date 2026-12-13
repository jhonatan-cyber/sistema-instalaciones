export type CompressionLevel = "low" | "medium" | "high";

export function minifyHTML(html: string, level: CompressionLevel): string {
  let compressed = html;

  if (level !== "low") {
    compressed = compressed
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/\s+/g, " ")
      .replace(/>\s+</g, "><")
      .trim();
  }

  if (level === "high") {
    compressed = compressed
      .replace(/\s(type="text\/(css|javascript)")(?=\s|>)/g, "")
      .replace(
        /\s(checked|selected|disabled|readonly|multiple|autofocus|autoplay|controls|defer|hidden|loop|muted|open|required|reversed)="[^"]*"/g,
        " $1",
      );
  }

  return compressed;
}

export function minifyCSS(css: string, level: CompressionLevel): string {
  let compressed = css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,>+~])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();

  if (level === "high") {
    compressed = compressed
      .replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/gi, "#$1$2$3")
      .replace(/\b0(px|em|rem|%|vh|vw|pt|pc|in|cm|mm|ex|ch|vmin|vmax)\b/g, "0")
      .replace(/margin:0 0 0 0/g, "margin:0")
      .replace(/padding:0 0 0 0/g, "padding:0");
  }

  return compressed;
}

export function minifyJavaScript(js: string, level: CompressionLevel): string {
  if (level === "low") return js;

  return js
    .replace(/\/\/.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([=+\-*/%<>!&|^~?:;,(){}[\]])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

export function minifyJSON(json: string): string {
  return JSON.stringify(JSON.parse(json));
}
