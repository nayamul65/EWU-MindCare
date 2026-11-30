import { NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { requireApiUser } from "@/lib/auth";
import { ROLES } from "@/lib/constants";
import { logActivity } from "@/lib/activity";
import { mimeTypeMatchesMagicBytes } from "@/lib/upload";

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: Request) {
  const user = await requireApiUser([ROLES.ADMIN]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string" || !(file instanceof Blob)) {
      return NextResponse.json(
        { error: "No image file provided" },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Invalid image format. Allowed formats: JPEG, PNG, WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds 5 MB size limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const verifiedFormat = mimeTypeMatchesMagicBytes(file.type, bytes);
    if (!verifiedFormat) {
      return NextResponse.json(
        { error: "File content does not match a valid JPEG, PNG, or WebP image." },
        { status: 400 }
      );
    }

    const extensionMap: Record<string, string> = {
      jpeg: "jpg",
      png: "png",
      webp: "webp",
    };
    const extension = extensionMap[verifiedFormat] || "jpg";
    const filename = `slide-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${extension}`;

    const uploadsDir = path.join(process.cwd(), "public", "uploads", "slides");
    await mkdir(uploadsDir, { recursive: true });

    const filePath = path.join(uploadsDir, filename);
    await writeFile(filePath, Buffer.from(bytes));

    const imageUrl = `/uploads/slides/${filename}`;

    await logActivity({
      actorId: user.id,
      actorRole: ROLES.ADMIN,
      action: "SLIDE_IMAGE_UPLOADED",
      entityType: "HeroSlide",
      details: `Uploaded hero slide image: ${filename} (${Math.round(file.size / 1024)} KB)`,
    });

    return NextResponse.json({
      success: true,
      imageUrl,
      filename,
      size: file.size,
    });
  } catch (error) {
    console.error("Slide upload failed:", error);
    return NextResponse.json(
      { error: "Failed to upload image. Please try again." },
      { status: 500 }
    );
  }
}
