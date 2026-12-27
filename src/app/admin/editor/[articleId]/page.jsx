import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader"
import WriteArticle from "@/components/WriteArticle"
import { BackButton } from "@/components/BackButton";
import { normalizeEditorData, sanitizePlainText } from "@/helpers/text";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = {
  title: "Samara | Editorial - Tulis Artikel",
  description: "Samara | Editorial - Tulis Artikel",
};

const EditArticlePage = async ({ params }) => {
  const param = await params
  const rawArticleId = typeof param?.articleId === "string" ? param.articleId : ""
  const articleId = /^\d+$/.test(rawArticleId) ? Number(rawArticleId) : NaN
  if (!Number.isSafeInteger(articleId) || articleId <= 0) {
    notFound()
  }

  let initialData
  let isNotFound = false

  try {
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL
    const res = await fetch(`${backendUrl}/api/core/articles/${articleId}`, {
      cache: "no-store",
    })
    const jsonData = await res.json().catch(() => null)
    if (res.status === 404) {
      isNotFound = true
    } else if (!res.ok) {
      const reason = jsonData?.data?.error ?? res.statusText
      const traceId = jsonData?._id ? ` (${jsonData._id})` : ""
      throw new Error(`${res.status} ${reason}${traceId}`)
    } else {
      const data = jsonData?.data
      if (!data || typeof data !== "object" || Array.isArray(data) || Object.keys(data).length === 0) {
        isNotFound = true
      } else {
        let contents = { blocks: [] }
        if (typeof data.contents === "string" && data.contents.trim() !== "") {
          try {
            const parsed = JSON.parse(data.contents)
            if (parsed && Array.isArray(parsed.blocks)) {
              contents = parsed
            }
          } catch (_parseErr) {
            contents = { blocks: [] }
          }
        } else if (data.contents && Array.isArray(data.contents.blocks)) {
          contents = data.contents
        }
        contents = normalizeEditorData(contents)
        const lastUpdate = data.updatedAt
          ? new Date(data.updatedAt).toLocaleString('id-US', {
              dateStyle: 'long',
              timeStyle: 'short',
            })
          : "-"
        initialData = {
          title: sanitizePlainText(data.title || "") || "Untitled Article",
          contents,
          lastUpdate,
        }
      }
    }
  } catch (err) {
    console.error(err)
    return (
      <main>
        <PageHeader title="Tulis Artikel" />
        <div className="text-rose-600 bg-rose-200 border border-rose-600/50 px-8 py-4 rounded-lg">
          {err.message}
        </div>
      </main>
    )
  }

  if (isNotFound) {
    notFound()
  }
  
  return (
    <main>
      <div className="mb-4">
        <BackButton />
      </div>
      <PageHeader title="Tulis Artikel" />
      <div className="flex gap-4 text-dark-primary/75 text-lg mb-2">
        <label className="font-semibold">Judul artikel:</label>
        <p>{initialData.title}</p>
      </div>
      <div>
        <WriteArticle
          articleContents={initialData.contents}
          articleId={articleId}
          articleLastUpdate={initialData.lastUpdate}
          />
      </div>
    </main>
  )
}

export default EditArticlePage