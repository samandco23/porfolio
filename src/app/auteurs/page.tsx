import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthor } from "@/lib/author-auth";
import { prisma } from "@/lib/db";
import { readPreferences } from "@/lib/server-preferences";
import { localizedPath } from "@/lib/locale-routes";
import { AuthorAccountForm, AuthorSignOut } from "./account-form";
import { SubmissionForm } from "./submission-form";
import { authorCopy } from "./copy";

export async function generateMetadata() {
  const { locale } = await readPreferences();
  return { title: authorCopy(locale).portal, robots: { index: false, follow: false } };
}

export default async function AuthorsPage({ searchParams }: { searchParams: Promise<{ article?: string | string[]; result?: string }> }) {
  const [{ locale }, author, { article, result }] = await Promise.all([readPreferences(), getAuthor(), searchParams]);
  const copy = authorCopy(locale);
  const base = localizedPath("/auteurs", locale);
  if (!author) return <section className="page-shell section-space">
    <h1 className="display-heading">{copy.portal}</h1>
    <p className="mt-4 max-w-xl text-zinc-400">{copy.intro}</p>
    <AuthorAccountForm locale={locale} base={base} />
  </section>;

  if (typeof article === "string" && article) {
    const draft = article === "new" ? undefined : await prisma.articleSubmission.findFirst({
      where: { id: article, authorId: author.id },
      select: { id: true, title: true, excerpt: true, content: true, tags: true, status: true, reviewFeedback: true },
    });
    if (article !== "new" && !draft) notFound();
    const editable = !draft || draft.status === "DRAFT" || draft.status === "REJECTED";
    return <section className="page-shell section-space">
      <Link href={base} className="btn-ghost">{copy.back}</Link>
      <h1 className="mt-4 text-3xl font-semibold text-zinc-100">{draft?.title ?? copy.newArticle}</h1>
      <div className="mt-6 max-w-3xl space-y-4">
        {draft && <p className="font-mono text-sm text-accent">{copy.state[draft.status]}</p>}
        {result === "saved" && <p role="status" className="text-sm text-zinc-300">{copy.saved}</p>}
        {draft?.reviewFeedback && <div className="card-dark space-y-2 p-4">
          <h2 className="font-semibold text-zinc-100">{copy.feedback}</h2>
          <p className="whitespace-pre-wrap break-words text-zinc-300">{draft.reviewFeedback}</p>
        </div>}
        {editable ? <SubmissionForm key={draft?.id ?? "new"} draft={draft ?? undefined} locale={locale} base={base} /> : (
          <div className="card-dark space-y-5 break-words p-6 text-zinc-300">
            <p>{draft?.excerpt}</p>
            <p className="whitespace-pre-wrap">{draft?.content}</p>
          </div>
        )}
      </div>
    </section>;
  }

  const articles = await prisma.articleSubmission.findMany({
    where: { authorId: author.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, status: true, article: { select: { slug: true, status: true } } },
  });
  return <section className="page-shell section-space">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="display-heading">{copy.myArticles}</h1>
      <AuthorSignOut locale={locale} base={base} />
    </div>
    <p className="mt-4 text-zinc-400">{copy.intro}</p>
    <Link href={`${base}?article=new`} className="btn-primary mt-6">{copy.newArticle}</Link>
    {result === "submitted" && <p role="status" className="mt-4 text-accent">{copy.submitted}</p>}
    {articles.length === 0 && <p className="mt-8 text-zinc-400">{copy.noArticles}</p>}
    <ul className="mt-8 space-y-3">
      {articles.map(({ id, title, status, article: published }) => <li key={id} className="card-dark flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <Link href={`${base}?article=${id}`} className="break-words font-semibold text-zinc-100 hover:text-accent">{title}</Link>
          <p className="mt-1 font-mono text-xs text-zinc-400">{copy.state[status]}</p>
        </div>
        {published?.status === "PUBLISHED" && <Link className="btn-ghost" href={localizedPath(`/blog/${published.slug}`, locale)}>{copy.viewArticle}</Link>}
      </li>)}
    </ul>
  </section>;
}
