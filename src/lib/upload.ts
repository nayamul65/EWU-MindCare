export type SupportedImageFormat = "jpeg" | "png" | "webp";

const MIME_TO_FORMAT: Record<string, SupportedImageFormat> = {
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * Inspects file magic bytes to verify the actual image format (JPEG, PNG, WebP).
 */
export function detectImageFormatFromBytes(bytes: Uint8Array): SupportedImageFormat | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: "RIFF" (0..3) and "WEBP" (8..11)
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }

  return null;
}

export function mimeTypeMatchesMagicBytes(mimeType: string, bytes: Uint8Array): SupportedImageFormat | null {
  const expected = MIME_TO_FORMAT[mimeType];
  if (!expected) return null;
  const detected = detectImageFormatFromBytes(bytes);
  if (!detected || detected !== expected) return null;
  return detected;
}
