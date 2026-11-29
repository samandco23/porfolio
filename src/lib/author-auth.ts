import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/db";

export const getAuthor = cache(async () => {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "AUTHOR" || !session.user.id) return null;
  return prisma.authorAccount.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true },
  });
});
