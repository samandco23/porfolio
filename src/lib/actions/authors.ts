"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { getAuthor } from "@/lib/author-auth";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { articleSchema } from "@/lib/validators";

const registration = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(12).refine((password) => Buffer.byteLength(password) <= 72),
});

export async function registerAuthor(formData: FormData) {
  const input = registration.safeParse(Object.fromEntries(formData));
  if (!input.success) return "invalid" as const;
  const { email, name, password } = input.data;
  const requestHeaders = await headers();
  const ip = (requestHeaders.get("x-real-ip") ?? requestHeaders.get("x-forwarded-for"))?.split(",")[0]?.trim();
  const [emailLimit, ipLimit] = await Promise.all([
    rateLimit(`author-signup-email:${email}`, 3, 60 * 60 * 1000),
    ip ? rateLimit(`author-signup-ip:${ip}`, 8, 60 * 60 * 1000) : Promise.resolve({ ok: true }),
  ]);
  if (!emailLimit.ok || !ipLimit.ok) return "limited" as const;
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) return "exists" as const;
  try {
    await prisma.authorAccount.create({ data: { name, email, passwordHash: await bcrypt.hash(password, 12) } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return "exists" as const;
    throw error;
  }
  return "registered" as const;
}

const draftSchema = z.object({
  title: z.string().trim().min(2).max(160),
  excerpt: z.string().trim().max(400),
  content: z.string().trim().max(60000),
  tags: z.string().trim().max(480),
});
const submissionSchema = articleSchema.pick({ title: true, excerpt: true, content: true, tags: true }).extend({
  tags: draftSchema.shape.tags.and(articleSchema.shape.tags),
});

export async function saveAuthorArticle(formData: FormData) {
  const author = await getAuthor();
  if (!author) return { code: "unauthorized" } as const;
  const intent = formData.get("intent");
  if (intent !== "draft" && intent !== "submit") return { code: "invalid" } as const;
  const submitting = intent === "submit";
  const input = (submitting ? submissionSchema : draftSchema).safeParse(Object.fromEntries(formData));
  if (!input.success) return { code: submitting ? "incomplete" : "invalid" } as const;
  const limit = await rateLimit(`author-article-${intent}:${author.id}`, submitting ? 8 : 60, 60 * 60 * 1000);
  if (!limit.ok) return { code: "limited" } as const;
  const entryId = formData.get("id");
  const existingId = typeof entryId === "string" && entryId ? entryId : null;
  const submission = submitting ? { status: "PENDING" as const, submittedAt: new Date(), reviewFeedback: null } : {};
  const data = { ...input.data, ...submission };
  let id: string;
  if (existingId) {
    const result = await prisma.articleSubmission.updateMany({
      where: { id: existingId, authorId: author.id, status: { in: ["DRAFT", "REJECTED"] } },
      data,
    });
    if (result.count !== 1) return { code: "unavailable" } as const;
    id = existingId;
  } else {
    const created = await prisma.articleSubmission.create({
      data: { ...data, authorId: author.id },
      select: { id: true },
    });
    id = created.id;
  }
  revalidatePath("/auteurs");
  return { code: submitting ? "submitted" : "saved", id } as const;
}
