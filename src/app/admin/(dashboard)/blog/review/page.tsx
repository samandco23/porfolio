import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminPath } from "@/lib/admin-path";
import { prisma } from "@/lib/db";

export const metadata = { title: "Articles à valider" };

export default async function ArticleReviewQueue({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  await requireAdmin();
  const [{ result }, submitted] = await Promise.all([
    searchParams,
    prisma.articleSubmission.findMany({
      where: { status: "PENDING" },
      orderBy: { submittedAt: "asc" },
      select: { id: true, title: true, excerpt: true, author: { select: { name: true } } },
    }),
  ]);
  const base = `${getAdminPath()}/blog`;
  const message = result === "published" ? "Article validé et publié."
    : result === "rejected" ? "Article renvoyé à l’auteur."
    : result === "handled" ? "Cette proposition a déjà été traitée." : null;
  return <div className="max-w-4xl space-y-5">
    <Link href={base} className="btn-ghost">Retour aux articles</Link>
    <h1 className="text-2xl font-semibold text-zinc-100">Articles à valider</h1>
    {message && <p role="status" className="text-accent">{message}</p>}
    {submitted.length === 0 && <p className="text-zinc-400">Aucun article en attente.</p>}
    <ul className="space-y-3">
      {submitted.map((entry) => <li key={entry.id} className="card-dark space-y-2 break-words p-5">
        <Link href={`${base}/review/${entry.id}`} className="font-semibold text-zinc-100 hover:text-accent">{entry.title}</Link>
        <p className="text-sm text-zinc-400">{entry.author.name}</p>
        <p className="text-zinc-300">{entry.excerpt}</p>
      </li>)}
    </ul>
  </div>;
}
