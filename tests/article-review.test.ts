import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveAuthorArticle } from "@/lib/actions/authors";
import { reviewArticle } from "@/lib/actions/article-review";

const mocks = vi.hoisted(() => ({
  author: vi.fn(), admin: vi.fn(), authorCreate: vi.fn(), authorUpdate: vi.fn(),
  transaction: vi.fn(), claim: vi.fn(), submission: vi.fn(), published: vi.fn(), link: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock("@/lib/author-auth", () => ({ getAuthor: mocks.author }));
vi.mock("@/lib/admin-auth", () => ({ requireAdmin: mocks.admin }));
vi.mock("@/lib/rate-limit", () => ({ rateLimit: vi.fn().mockResolvedValue({ ok: true }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: mocks.revalidateTag }));
vi.mock("next/navigation", () => ({ redirect: (path: string) => { throw new Error(path); } }));
vi.mock("@/lib/db", () => ({
  prisma: {
    articleSubmission: { create: mocks.authorCreate, updateMany: mocks.authorUpdate },
    $transaction: mocks.transaction,
  },
}));

function fields(values: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  return form;
}

const article = { title: "An article", excerpt: "An article summary.", content: "An article long enough to submit.", tags: "" };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.author.mockResolvedValue({ id: "author-1" });
  mocks.admin.mockResolvedValue(undefined);
  mocks.authorCreate.mockResolvedValue({ id: "draft-1" });
  mocks.authorUpdate.mockResolvedValue({ count: 0 });
  mocks.claim.mockResolvedValue({ count: 1 });
  mocks.submission.mockResolvedValue({ ...article, author: { name: "Contributor" } });
  mocks.published.mockResolvedValue({ id: "published-1" });
  mocks.transaction.mockImplementation((body) => body({
    articleSubmission: { updateMany: mocks.claim, findUniqueOrThrow: mocks.submission, update: mocks.link },
    article: { create: mocks.published },
  }));
});

describe("article submissions", () => {
  it("creates a pending submission and ignores caller-supplied ownership and publication status", async () => {
    await expect(saveAuthorArticle(fields({ ...article, intent: "submit", authorId: "another", status: "PUBLISHED" })))
      .resolves.toEqual({ code: "submitted", id: "draft-1" });
    expect(mocks.authorCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({ ...article, status: "PENDING", authorId: "author-1" }),
      select: { id: true },
    });
    expect(mocks.published).not.toHaveBeenCalled();
  });

  it("can update only owned drafts or articles returned for correction", async () => {
    await expect(saveAuthorArticle(fields({ ...article, id: "other-draft", intent: "draft" })))
      .resolves.toEqual({ code: "unavailable" });
    expect(mocks.authorUpdate).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "other-draft", authorId: "author-1", status: { in: ["DRAFT", "REJECTED"] } },
    }));
  });

  it("rejects a moderation request without administrator authorization", async () => {
    mocks.admin.mockRejectedValue(new Error("Unauthorized"));
    await expect(reviewArticle("draft-1", fields({ decision: "approve" }))).rejects.toThrow("Unauthorized");
    expect(mocks.transaction).not.toHaveBeenCalled();
  });

  it("publishes an approved submission once and preserves attribution", async () => {
    await expect(reviewArticle("draft-1", fields({ decision: "approve" }))).rejects.toThrow("result=published");
    expect(mocks.claim).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "draft-1", status: "PENDING" } }));
    expect(mocks.published).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ title: article.title, authorName: "Contributor", status: "PUBLISHED" }),
    }));
    expect(mocks.link).toHaveBeenCalledWith({ where: { id: "draft-1" }, data: { articleId: "published-1" } });
    expect(mocks.revalidateTag).toHaveBeenCalled();

    mocks.claim.mockResolvedValue({ count: 0 });
    await expect(reviewArticle("draft-1", fields({ decision: "approve" }))).rejects.toThrow("result=handled");
    expect(mocks.published).toHaveBeenCalledTimes(1);
  });

  it("returns the article to its author with feedback without publishing", async () => {
    await expect(reviewArticle("draft-1", fields({ decision: "reject", feedback: "Add an example." })))
      .rejects.toThrow("result=rejected");
    expect(mocks.claim).toHaveBeenCalledWith(expect.objectContaining({
      data: { status: "REJECTED", reviewFeedback: "Add an example." },
    }));
    expect(mocks.published).not.toHaveBeenCalled();
  });
});
