import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const erpPublic = resolve(workspaceRoot, "sentrix-admin/public");
const storePublic = resolve(workspaceRoot, "sentrix-ecomerce/public");
const mobileImages = resolve(workspaceRoot, "sentrix-app/assets/images");
const sentrixSource = resolve(erpPublic, "img/sentrix.jpg");
let sentrixMark: Buffer = Buffer.alloc(0);

async function ensureDirectory(filePath: string): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true });
}

async function renderLogo(size: number): Promise<Buffer> {
  const markSize = Math.round(size * 0.78);
  const mark = await sharp(sentrixMark)
    .resize(markSize, markSize, { fit: "contain" })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite([
      {
        input: mark,
        left: Math.floor((size - markSize) / 2),
        top: Math.floor((size - markSize) / 2),
      },
    ])
    .png()
    .toBuffer();
}

async function writePng(filePath: string, size: number): Promise<void> {
  await ensureDirectory(filePath);
  await sharp(await renderLogo(size)).png().toFile(filePath);
}

async function writeWebp(filePath: string, size: number): Promise<void> {
  await ensureDirectory(filePath);
  await sharp(await renderLogo(size)).webp({ quality: 92 }).toFile(filePath);
}

async function writeAdaptiveLayer(
  filePath: string,
  size: number,
  inset: number,
  monochrome = false,
): Promise<void> {
  await ensureDirectory(filePath);
  const foregroundSize = size - inset * 2;
  let foreground: Buffer;

  if (monochrome) {
    const markSize = Math.round(foregroundSize * 0.78);
    const { data, info } = await sharp(sentrixMark)
      .resize(markSize, markSize, { fit: "contain" })
      .greyscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const mask = Buffer.alloc(info.width * info.height * 4);

    for (let pixel = 0; pixel < data.length; pixel += 1) {
      const alpha =
        data[pixel] <= 24 ? 0 : Math.round(((data[pixel] - 24) / 231) * 255);
      const offset = pixel * 4;
      mask[offset] = 255;
      mask[offset + 1] = 255;
      mask[offset + 2] = 255;
      mask[offset + 3] = alpha;
    }

    const monochromeMark = await sharp(mask, {
      raw: { width: info.width, height: info.height, channels: 4 },
    })
      .png()
      .toBuffer();
    foreground = await sharp({
      create: {
        width: foregroundSize,
        height: foregroundSize,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .composite([
        {
          input: monochromeMark,
          left: Math.floor((foregroundSize - info.width) / 2),
          top: Math.floor((foregroundSize - info.height) / 2),
        },
      ])
      .png()
      .toBuffer();
  } else {
    foreground = await renderLogo(foregroundSize);
  }

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: foreground, left: inset, top: inset }])
    .png()
    .toFile(filePath);
}

async function writeBackground(filePath: string, size: number): Promise<void> {
  await ensureDirectory(filePath);
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .png()
    .toFile(filePath);
}

async function main(): Promise<void> {
  sentrixMark = await sharp(sentrixSource)
    .rotate()
    .trim({ background: { r: 0, g: 0, b: 0 }, threshold: 20 })
    .png()
    .toBuffer();
  const sentrixData = sentrixMark.toString("base64");
  const ogImageSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#000000" />
  <image href="data:image/png;base64,${sentrixData}" x="48" y="59" width="512" height="512" preserveAspectRatio="xMidYMid meet" />
  <path d="M615 248h74" stroke="#1c9cc5" stroke-width="6" stroke-linecap="round" />
  <text x="615" y="341" fill="#f5f9ff" font-family="Arial, Helvetica, sans-serif" font-size="92" font-weight="700" letter-spacing="7">SENTRIX</text>
  <text x="619" y="398" fill="#22a5ce" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="600" letter-spacing="5">SEGURIDAD ELECTRÓNICA</text>
  <text x="619" y="454" fill="#c6d4e5" font-family="Arial, Helvetica, sans-serif" font-size="21">Cámaras IP · Videovigilancia · Tecnología</text>
</svg>`;

  await writePng(resolve(erpPublic, "img/logo.png"), 512);
  await writeWebp(resolve(erpPublic, "img/logo.webp"), 512);
  const brandIcons: readonly [string, number][] = [
    ["favicon-196", 196],
    ["apple-icon-180", 180],
    ["manifest-icon-192.maskable", 192],
    ["manifest-icon-512.maskable", 512],
  ];
  for (const [fileName, size] of brandIcons) {
    await writePng(resolve(erpPublic, `icons/${fileName}.png`), size);
    await writeWebp(resolve(erpPublic, `icons/${fileName}.webp`), size);
  }

  await writeWebp(resolve(storePublic, "logo.webp"), 512);
  for (const size of [192, 384, 512]) {
    await writePng(resolve(storePublic, `icons/icon-${size}x${size}.png`), size);
  }
  await ensureDirectory(resolve(storePublic, "og-image.jpg"));
  await sharp(Buffer.from(ogImageSvg))
    .jpeg({ quality: 92 })
    .toFile(resolve(storePublic, "og-image.jpg"));

  await writePng(resolve(mobileImages, "icon.png"), 1024);
  await writePng(resolve(mobileImages, "favicon.png"), 64);
  await writePng(resolve(mobileImages, "splash-icon.png"), 512);
  await writeAdaptiveLayer(
    resolve(mobileImages, "android-icon-foreground.png"),
    1024,
    64,
  );
  await writeAdaptiveLayer(
    resolve(mobileImages, "android-icon-monochrome.png"),
    1024,
    64,
    true,
  );
  await writeBackground(resolve(mobileImages, "android-icon-background.png"), 1024);

  console.log("Generated SENTRIX logo and icon assets for ERP, e-commerce, and Expo mobile.");
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});