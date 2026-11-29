import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import { DOCUMENT_PATH, MAX_DOCUMENT_BYTES } from "@/lib/documents";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Upload from the portfolio administration." }, { status: 403 });
  }
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Sign in as an administrator to upload a file." }, { status: 401 });
  }
  const tooLarge = { error: "Choose a file up to 4 MB." };
  if (Number(request.headers.get("content-length")) > MAX_DOCUMENT_BYTES + 65536) {
    return NextResponse.json(tooLarge, { status: 413 });
  }
  let data: FormData;
  try {
    data = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  const entry = data.get("file");
  if (!(entry instanceof File) || !entry.size) {
    return NextResponse.json({ error: "Choose a non-empty file." }, { status: 400 });
  }
  if (entry.size > MAX_DOCUMENT_BYTES) return NextResponse.json(tooLarge, { status: 413 });
  const name = Array.from(entry.name.replace(/[\\/\p{C}]/gu, "_").trim()).slice(0, 180).join("") || "document";
  try {
    const bytes = Buffer.from(await entry.arrayBuffer());
    const isPdf = bytes.subarray(0, 5).toString("ascii") === "%PDF-" &&
      bytes.subarray(-1024).toString("ascii").trimEnd().endsWith("%%EOF");
    if ((data.get("purpose") === "resume" || /\.pdf$/i.test(name)) && !isPdf) {
      return NextResponse.json({ error: "Choose a valid PDF." }, { status: 400 });
    }
    const document = await prisma.uploadedDocument.create({
      data: { name, size: bytes.byteLength, isPdf, bytes },
      select: { id: true, name: true },
    });
    return NextResponse.json({ url: `${DOCUMENT_PATH}${document.id}`, name: document.name });
  } catch {
    return NextResponse.json({ error: "File upload failed. Please try again." }, { status: 502 });
  }
}
