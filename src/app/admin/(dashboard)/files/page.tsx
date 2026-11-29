import Link from "next/link";
import { requireAdmin } from "@/lib/admin-auth";
import { getAdminPath } from "@/lib/admin-path";
import { prisma } from "@/lib/db";
import { DOCUMENT_PATH } from "@/lib/documents";
import { FileLinks, LibraryUpload } from "./file-library";

export const metadata = { title: "Bibliothèque de fichiers" };

const PAGE_SIZE = 30;

export default async function FilesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdmin();
  const [{ page }, count] = await Promise.all([searchParams, prisma.uploadedDocument.count()]);
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const current = Math.min(totalPages, Math.max(1, Math.floor(Number(page) || 1)));
  const files = await prisma.uploadedDocument.findMany({
    skip: (current - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, name: true, size: true },
  });
  const base = `${getAdminPath()}/files`;
  return <div className="max-w-4xl space-y-6">
    <h1 className="text-2xl font-semibold text-zinc-100">Bibliothèque de fichiers</h1>
    <p className="text-zinc-400">Importe les fichiers à partager. Le lien Markdown peut être inséré dans un article, un projet, un moment ou la biographie.</p>
    <div className="card-dark p-4"><LibraryUpload firstPage={current === 1} base={base} /></div>
    {files.length === 0 && <p className="text-zinc-400">Aucun fichier importé.</p>}
    <ul className="space-y-3">
      {files.map(({ id, name, size }) => <li key={id} className="card-dark space-y-2 p-4">
        <p className="break-all font-semibold text-zinc-100">{name}</p>
        <p className="text-xs text-zinc-400">{Math.max(1, Math.round(size / 1024))} Ko</p>
        <FileLinks name={name} path={`${DOCUMENT_PATH}${id}`} />
      </li>)}
    </ul>
    {totalPages > 1 && <nav aria-label="Pages de fichiers" className="flex flex-wrap items-center gap-3">
      {current > 1 && <Link className="btn-ghost" href={`${base}?page=${current - 1}`}>Précédent</Link>}
      <span className="text-sm text-zinc-400">{current} / {totalPages}</span>
      {current < totalPages && <Link className="btn-ghost" href={`${base}?page=${current + 1}`}>Suivant</Link>}
    </nav>}
  </div>;
}
