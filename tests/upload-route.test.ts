import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/admin/upload/route";
import { GET } from "@/app/api/media/[id]/route";
import { caseStudySchema, imageSource, webUrl } from "@/lib/project-content";
import { parseMomentPhotos } from "@/lib/moments";

const mocks = vi.hoisted(() => ({ auth: vi.fn(), create: vi.fn(), findUnique: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ requireAdmin: mocks.auth }));
vi.mock("@/lib/integrations", () => ({ cloudinaryConfigured: () => false }));
vi.mock("@/lib/db", () => ({ prisma: { uploadedImage: { create: mocks.create, findUnique: mocks.findUnique } } }));

beforeEach(() => {
  vi.resetAllMocks();
  mocks.auth.mockResolvedValue(undefined);
});
afterEach(() => vi.restoreAllMocks());

describe("admin upload endpoint", () => {
  it("rejects anonymous uploads before inspecting the file", async () => {
    mocks.auth.mockRejectedValue(new Error("Unauthorized"));
    const response = await POST(new Request("https://example.com/api/admin/upload", { method: "POST" }));
    expect(response.status).toBe(401);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("rejects cross-origin requests", async () => {
    const response = await POST(new Request("https://example.com/api/admin/upload", {
      method: "POST", headers: { origin: "https://attacker.example" },
    }));
    expect(response.status).toBe(403);
    expect(mocks.auth).not.toHaveBeenCalled();
  });

  it("stores and serves a validated image without Cloudinary", async () => {
    const id = "d2cc29f7-27a5-4e12-9ba5-187ab52f2aa9";
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aC1cAAAAASUVORK5CYII=", "base64");
    const image = { bytes: png, mediaType: "image/png" };
    mocks.create.mockResolvedValue({ id });
    mocks.findUnique.mockResolvedValue(image);
    const body = new FormData();
    body.set("file", new File([png], "image.png", { type: "image/png" }));

    const upload = await POST(new Request("https://example.com/api/admin/upload", { method: "POST", body }));
    expect(upload.status).toBe(200);
    const { url } = await upload.json();
    expect(url).toBe(`/api/media/${id}`);
    expect(mocks.create).toHaveBeenCalledWith({ data: image, select: { id: true } });
    expect(imageSource.parse(url)).toBe(url);
    expect(webUrl.safeParse(url).success).toBe(false);
    expect(caseStudySchema.parse({ screenshots: url }).screenshots).toBe(url);
    expect(parseMomentPhotos(JSON.stringify([{ url, caption: "Test" }]))).toEqual([{ url, caption: "Test" }]);

    const response = await GET(new Request(new URL(url, "https://example.com")), { params: Promise.resolve({ id }) });
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/png");
    expect(response.headers.get("Cache-Control")).toContain("immutable");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(png);
  });

  it("rejects disguised files even for an authenticated caller", async () => {
    const body = new FormData();
    body.set("file", new File(["malicious content"], "image.png", { type: "image/png" }));
    const response = await POST(new Request("https://example.com/api/admin/upload", { method: "POST", body }));
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
