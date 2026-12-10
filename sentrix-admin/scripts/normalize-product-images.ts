import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const PRODUCTS_DIR = path.join(process.cwd(), "public", "img", "products");
const NORMALIZABLE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg"]);

async function normalizeImage(filePath: string): Promise<void> {
  const sourceBuffer = await fs.promises.readFile(filePath);
  const optimizedBuffer = await sharp(sourceBuffer, { failOn: "none" })
    .rotate()
    .resize({
      width: 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .flatten({ background: "#ffffff" })
    .webp({
      quality: 76,
      alphaQuality: 100,
      effort: 4,
    })
    .toBuffer();

  if (!optimizedBuffer || optimizedBuffer.length < 1024) {
    throw new Error(
      "Salida optimizada invalida (muy pequena), se omite escritura por seguridad.",
    );
  }

  await fs.promises.writeFile(filePath, optimizedBuffer);
}

async function main(): Promise<void> {
  if (!fs.existsSync(PRODUCTS_DIR)) {
    console.error(`No existe el directorio: ${PRODUCTS_DIR}`);
    process.exit(1);
  }

  const entries = await fs.promises.readdir(PRODUCTS_DIR, {
    withFileTypes: true,
  });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => NORMALIZABLE_EXTENSIONS.has(path.extname(name).toLowerCase()));

  let ok = 0;
  let failed = 0;
  let beforeBytes = 0;
  let afterBytes = 0;

  for (const fileName of files) {
    const filePath = path.join(PRODUCTS_DIR, fileName);
    try {
      const before = await fs.promises.stat(filePath);
      beforeBytes += before.size;
      await normalizeImage(filePath);
      const after = await fs.promises.stat(filePath);
      afterBytes += after.size;
      ok += 1;
      console.log(
        `OK ${fileName} (${Math.round(before.size / 1024)}KB -> ${Math.round(after.size / 1024)}KB)`,
      );
    } catch (error) {
      failed += 1;
      console.error(
        `FAIL ${fileName}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const saved = beforeBytes - afterBytes;
  const skipped =
    entries.filter((entry) => entry.isFile()).length - files.length;
  console.log("");
  console.log(`Procesadas: ${ok}, Fallidas: ${failed}, Omitidas: ${skipped}`);
  console.log(
    `Total: ${Math.round(beforeBytes / 1024)}KB -> ${Math.round(afterBytes / 1024)}KB`,
  );
  console.log(`Ahorro: ${Math.round(saved / 1024)}KB`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});