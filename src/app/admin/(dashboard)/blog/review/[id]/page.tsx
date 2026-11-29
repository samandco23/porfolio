import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminPath } from "@/lib/admin-path";
import { reviewArticle } from "@/lib/actions/article-review";
import { prisma } from "@/lib/db";

export const metadata = { title: "Valider un article" };

export default async function ReviewArticlePage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ result?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { result }] = await Promise.all([params, searchParams]);
  const entry = await prisma.articleSubmission.findUnique({
    where: { id },
    include: { author: { select: { name: true, email: true } } },
  });
  if (!entry || entry.status !== "PENDING") notFound();
  const action = reviewArticle.bind(null, id);
  return <div className="max-w-4xl space-y-6 break-words">
    <Link href={`${getAdminPath()}/blog/review`} className="btn-ghost">Articles à valider</Link>
    <div className="space-y-3">
      <h1 className="text-3xl font-semibold text-zinc-100">{entry.title}</h1>
      <p className="text-sm text-zinc-400">{entry.author.name} · {entry.author.email}</p>
      <p className="text-zinc-300">{entry.excerpt}</p>
      {entry.tags && <p className="text-sm text-zinc-400">{entry.tags}</p>}
    </div>
    <section className="card-dark space-y-3 p-6">
      <h2 className="font-semibold text-zinc-100">Article (Markdown)</h2>
      <p className="whitespace-pre-wrap text-zinc-300">{entry.content}</p>
    </section>
    <form action={action} className="card-dark space-y-4 p-6">
      {result === "invalid" && <p role="alert" className="text-sm text-red-400">Vérifie la décision et la longueur du message.</p>}
      <label className="block">
        <span className="label-dark">Retour à l’auteur en cas de renvoi (facultatif)</span>
        <textarea className="input-dark resize-y" name="feedback" rows={3} maxLength={1000} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" name="decision" value="reject" className="btn-ghost">Renvoyer pour correction</button>
        <button type="submit" name="decision" value="approve" className="btn-primary">Valider et publier</button>
      </div>
    </form>
  </div>;
}
