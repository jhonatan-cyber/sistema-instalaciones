import sharp from "sharp";
import {
  sanitizeUploadName,
  saveUploadBuffer,
} from "@/lib/server/upload-storage";
import { OrderValidationError } from "../../domain/errors";

export async function saveOrderVoucherImage(input: {
  fileName: string;
  mimeType: string;
  dataBase64: string;
  orderCode: string;
}): Promise<string | null> {
  const rawBuffer = Buffer.from(input.dataBase64, "base64");
  if (rawBuffer.length === 0) return null;
  if (rawBuffer.length > 5 * 1024 * 1024) {
    throw new OrderValidationError(
      "INVALID_VOUCHER_IMAGE",
      "El voucher supera 5 MB",
    );
  }

  const image = sharp(rawBuffer);
  const metadata = await image.metadata().catch(() => null);
  if (!metadata?.format || !["jpeg", "png", "webp"].includes(metadata.format)) {
    throw new OrderValidationError(
      "INVALID_VOUCHER_IMAGE",
      "El voucher no contiene una imagen válida",
    );
  }

  const optimizedBuffer = await image
    .rotate()
    .resize({
      width: 1800,
      height: 1800,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();

  const saved = await saveUploadBuffer({
    buffer: optimizedBuffer,
    bucket: "warranties",
    extension: "webp",
    prefix: `voucher-${sanitizeUploadName(input.orderCode)}`,
  });

  return saved.publicPath;
}
