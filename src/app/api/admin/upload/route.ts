import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { MAX_IMAGE_BYTES } from "@/lib/media";
import { InvalidImageError, uploadImage } from "@/lib/image-upload";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Upload from the portfolio administration." }, { status: 403 });
  }
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Sign in to upload an image." }, { status: 401 });
  }
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 65536) {
    return NextResponse.json({ error: "Choose an image up to 4 MB." }, { status: 413 });
  }
  let file: File;
  try {
    const data = await request.formData();
    const entry = data.get("file");
    if (!(entry instanceof File)) throw new Error("Choose an image to upload.");
    file = entry;
  } catch {
    return NextResponse.json({ error: "Choose an image to upload." }, { status: 400 });
  }
  try {
    return NextResponse.json({ url: await uploadImage(file) });
  } catch (error) {
    if (error instanceof InvalidImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "Image upload failed. Please try again." }, { status: 502 });
  }
}
