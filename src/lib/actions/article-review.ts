"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminPath } from "@/lib/admin-path";
import { prisma } from "@/lib/db";
import { PUBLIC_CACHE_TAG } from "@/lib/public-cache";
import { slugify } from "@/lib/utils";

export async function reviewArticle(id: string, formData: FormData) {
  await requireAdmin();
  const base = getAdminPath();
  const decision = formData.get("decision");
  const feedback = String(formData.get("feedback") ?? "").trim();
  if ((decision !== "approve" && decision !== "reject") || feedback.length > 1000) {
    redirect(`${base}/blog/review/${encodeURIComponent(id)}?result=invalid`);
  }
  const approved = decision === "approve";
  const processed = await prisma.$transaction(async (tx) => {
    const changed = await tx.articleSubmission.updateMany({
      where: { id, status: "PENDING" },
      data: { status: approved ? "APPROVED" : "REJECTED", reviewFeedback: approved ? null : feedback || null },
    });
    if (changed.count !== 1) return false;
    if (approved) {
      const submission = await tx.articleSubmission.findUniqueOrThrow({
        where: { id },
        include: { author: { select: { name: true } } },
      });
      const slug = slugify(submission.title).slice(0, 64).replace(/^-+|-+$/g, "") || "article";
      const article = await tx.article.create({
        data: {
          title: submission.title,
          slug: `${slug}-${id}`,
          excerpt: submission.excerpt,
          content: submission.content,
          tags: JSON.stringify(submission.tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 12)),
          authorName: submission.author.name,
          status: "PUBLISHED",
          publishedAt: new Date(),
        },
        select: { id: true },
      });
      await tx.articleSubmission.update({ where: { id }, data: { articleId: article.id } });
    }
    return true;
  });
  if (processed && approved) {
    revalidateTag(PUBLIC_CACHE_TAG);
    revalidatePath("/", "layout");
  }
  revalidatePath("/auteurs");
  revalidatePath(`${base}/blog`);
  redirect(`${base}/blog/review?result=${!processed ? "handled" : approved ? "published" : "rejected"}`);
}
