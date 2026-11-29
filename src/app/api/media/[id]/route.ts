import { prisma } from "@/lib/db";
import { ALLOWED_IMAGE_TYPES, UPLOADED_IMAGE_ID } from "@/lib/media";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UPLOADED_IMAGE_ID.test(id)) return new Response(null, { status: 404 });

  const image = await prisma.uploadedImage.findUnique({
    where: { id },
    select: { bytes: true, mediaType: true },
  });
  if (!image || !ALLOWED_IMAGE_TYPES.includes(image.mediaType)) {
    return new Response(null, { status: 404 });
  }

  return new Response(new Uint8Array(image.bytes), {
    headers: {
      "Content-Type": image.mediaType,
      "Content-Length": String(image.bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
