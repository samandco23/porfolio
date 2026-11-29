import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/admin/files/route";
import { GET } from "@/app/api/files/[id]/route";
import { profileSchema } from "@/lib/validators";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), create: vi.fn(), find: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ requireAdmin: mocks.auth }));
vi.mock("@/lib/db", () => ({ prisma: { uploadedDocument: { create: mocks.create, findUnique: mocks.find } } }));

const origin = "https://example.test";
const id = "d2cc29f7-27a5-4e12-9ba5-187ab52f2aa9";

function upload(file: File, purpose?: string) {
  const body = new FormData();
  body.set("file", file);
  if (purpose) body.set("purpose", purpose);
  return POST(new Request(`${origin}/api/admin/files`, { method: "POST", body }));
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue(undefined);
});

describe("document uploads", () => {
  it("requires administrator authorization and rejects a fake PDF before storage", async () => {
    const fake = new File(["not a PDF"], "cv.pdf", { type: "application/pdf" });
    mocks.auth.mockRejectedValueOnce(new Error("Unauthorized"));
    expect((await upload(fake, "resume")).status).toBe(401);
    expect((await upload(fake, "resume")).status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("accepts an uploaded PDF path for the résumé", async () => {
    const name = "CV résumé.pdf";
    const bytes = Buffer.from("%PDF-1.7\n%%EOF");
    mocks.create.mockResolvedValue({ id, name });
    mocks.find.mockResolvedValue({ name, bytes, isPdf: true });
    const response = await upload(new File([bytes], name, { type: "application/pdf" }), "resume");
    expect(response.status).toBe(200);
    const { url } = await response.json();
    expect(profileSchema.shape.resumeUrl.parse(url)).toBe(`/api/files/${id}`);
    const download = await GET(new Request(origin + url), { params: Promise.resolve({ id }) });
    expect(download.headers.get("Content-Type")).toBe("application/pdf");
    expect(download.headers.get("Content-Disposition")).toContain("filename*=UTF-8''CV%20r%C3%A9sum%C3%A9.pdf");
    expect(Buffer.from(await download.arrayBuffer())).toEqual(bytes);
  });

  it("serves arbitrary non-PDF content as a download with sniffing disabled", async () => {
    const bytes = Buffer.from("<p>Example file</p>");
    mocks.find.mockResolvedValue({ name: "example.html", bytes, isPdf: false });
    const download = await GET(new Request(`${origin}/api/files/${id}`), { params: Promise.resolve({ id }) });
    expect(download.headers.get("Content-Type")).toBe("application/octet-stream");
    expect(download.headers.get("Content-Disposition")).toContain("attachment");
    expect(download.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
