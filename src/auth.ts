import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

const authSecret = process.env.NEXTAUTH_SECRET;

export function assertAuthSecretConfigured(): void {
  const secret = process.env.NEXTAUTH_SECRET;
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
    throw new Error("Set NEXTAUTH_SECRET to a unique value of at least 32 characters in production.");
  }
}

declare module "next-auth" {
  interface User {
    role?: "ADMIN" | "AUTHOR";
  }
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "AUTHOR";
      name?: string | null;
      email?: string | null;
    };
  }
}

export const authOptions: NextAuthOptions = {
  secret: authSecret,
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 }, // 12h
  pages: { signIn: "/auteurs" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        portal: { label: "Portal", type: "text" },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) return null;

        const email = credentials.email.trim().toLowerCase();
        if (email.length > 160) return null;
        const isAuthor = credentials.portal === "author";
        if (isAuthor && Buffer.byteLength(credentials.password) > 72) return null;
        const scope = isAuthor ? "author-login" : "admin";
        const emailLimit = await rateLimit(`${scope}-email:${email}`, 20, 15 * 60 * 1000);
        const forwardedIp = req.headers?.["x-real-ip"] ?? req.headers?.["x-forwarded-for"];
        const ip = Array.isArray(forwardedIp)
          ? forwardedIp[0]?.split(",")[0]?.trim()
          : forwardedIp?.split(",")[0]?.trim();
        const ipLimit = ip
          ? await rateLimit(`${scope}-ip:${ip}`, 10, 15 * 60 * 1000)
          : { ok: true };
        if (!emailLimit.ok || !ipLimit.ok) return null;

        const user = isAuthor
          ? await prisma.authorAccount.findUnique({ where: { email } })
          : await prisma.user.findUnique({ where: { email } });
        if (!user) return null;

        const valid = await bcrypt.compare(credentials.password, user.passwordHash);
        if (!valid) return null;

        return { id: user.id, email: user.email, name: user.name, role: isAuthor ? "AUTHOR" : "ADMIN" };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.uid === "string") {
        session.user.id = token.uid;
        session.user.role = token.role === "AUTHOR" ? "AUTHOR" : "ADMIN";
      }
      return session;
    },
  },
};
