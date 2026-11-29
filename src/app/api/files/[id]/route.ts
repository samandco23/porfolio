import { prisma } from "@/lib/db";
import { DOCUMENT_ID } from "@/lib/documents";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!DOCUMENT_ID.test(id)) return new Response(null, { status: 404 });
  const document = await prisma.uploadedDocument.findUnique({
    where: { id },
    select: { name: true, bytes: true, isPdf: true },
  });
  if (!document) return new Response(null, { status: 404 });

  const fallback = document.name.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-zA-Z0-9._-]/g, "_");
  const encodedName = encodeURIComponent(document.name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`);
  return new Response(new Uint8Array(document.bytes), {
    headers: {
      "Content-Type": document.isPdf ? "application/pdf" : "application/octet-stream",
      "Content-Disposition": `attachment; filename="${fallback}"; filename*=UTF-8''${encodedName}`,
      "Content-Length": String(document.bytes.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox",
    },
  });
}
