import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { prisma } from "@/lib/db";

/** Every admin mutation must verify its caller independently of page routing. */
export async function getAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "ADMIN") return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true },
  });
  return user ? session : null;
}

export async function requireAdmin(): Promise<void> {
  if (!await getAdminSession()) throw new Error("Unauthorized");
}
