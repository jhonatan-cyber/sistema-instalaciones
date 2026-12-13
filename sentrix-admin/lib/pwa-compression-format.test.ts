import { describe, expect, it } from "vitest";
import {
  minifyCSS,
  minifyHTML,
  minifyJavaScript,
  minifyJSON,
} from "./pwa-compression-format";

describe("PWA compression format helpers", () => {
  it("keeps HTML untouched at low compression and removes optional markup at high", () => {
    const html =
      '<!-- note -->\n<script type="text/javascript" defer="true">run()</script>';

    expect(minifyHTML(html, "low")).toBe(html);
    expect(minifyHTML(html, "high")).toBe("<script defer>run()</script>");
  });

  it("minifies CSS and applies high-level color and zero-unit reductions", () => {
    const css = "/* note */ .a { color: #aabbcc; margin: 0px 0px 0px 0px; }";

    expect(minifyCSS(css, "medium")).toBe(
      ".a{color:#aabbcc;margin:0px 0px 0px 0px}",
    );
    expect(minifyCSS(css, "high")).toBe(".a{color:#abc;margin:0}");
  });

  it("preserves JavaScript at low level and removes comments/spacing otherwise", () => {
    const js = "// note\nconst value = 1; /* inline */";

    expect(minifyJavaScript(js, "low")).toBe(js);
    expect(minifyJavaScript(js, "medium")).toBe("const value=1;");
  });

  it("minifies valid JSON while preserving parse failures for the caller", () => {
    expect(minifyJSON('{ "a": 1, "items": [true, false] }')).toBe(
      '{"a":1,"items":[true,false]}',
    );
    expect(() => minifyJSON("not json")).toThrow();
  });
});
