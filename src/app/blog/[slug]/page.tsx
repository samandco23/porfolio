import { notFound } from "next/navigation";
import { getArticleBySlug, getProfile } from "@/lib/localized-queries";
import { ArticleDetail } from "@/components/article-detail";
import { ViewTracker } from "@/components/view-tracker";
import { pageMetadata, serializeJsonLd } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site-url";
import { localizedPath } from "@/lib/locale-routes";
import { readPreferences } from "@/lib/server-preferences";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) return { title: "Article not found", robots: { index: false } };
  return pageMetadata({ title: article.title, description: article.excerpt,
    path: `/blog/${article.slug}`, kind: "article", slug: article.slug, authorName: article.authorName,
    publishedAt: article.publishedAt ?? article.createdAt, updatedAt: article.updatedAt });
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();
  const [profile, { locale }] = await Promise.all([getProfile(), readPreferences()]);
  const siteUrl = profile?.siteUrl || getSiteUrl();
  const authorName = article.authorName || profile?.fullName;
  const structuredData = {
    "@context": "https://schema.org", "@type": "BlogPosting",
    headline: article.title, description: article.excerpt,
    url: new URL(localizedPath(`/blog/${article.slug}`, locale), siteUrl).toString(),
    image: article.coverUrl ? new URL(article.coverUrl, siteUrl).href : undefined,
    datePublished: new Date(article.publishedAt ?? article.createdAt).toISOString(),
    dateModified: new Date(article.updatedAt).toISOString(),
    author: authorName ? { "@type": "Person", name: authorName } : undefined,
    keywords: article.tagList.join(", "),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }} />
    <ArticleDetail article={article} />
    <ViewTracker kind="article" slug={slug} />
  </>;
}
