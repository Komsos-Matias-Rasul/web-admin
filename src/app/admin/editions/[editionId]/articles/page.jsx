import { ArticlesTable } from "@/components/articleManager/ArticlesTable"
import { PageHeader } from "@/components/PageHeader"
import { StatusActive, StatusPrivate, StatusPublic } from "@/components/VisibilityStatus"
import { WriteArticleButton } from "./WriteArticleButton"
import { BackButton } from "@/components/BackButton";
import { CategoriesTable } from "@/components/articleManager/CategoriesTable";

// @next-codemod-ignore Cache Components adoption: this segment temporarily allows blocking.
// Remove this opt-out after verifying the segment passes validation without it.
// See: https://nextjs.org/docs/app/guides/migrating-to-cache-components
export const instant = false;

export const metadata = {
  title: "Samara | Zaitun - Artikel",
  description: "Samara | Zaitun - Artikel",
};

// TODO: Secure page by check if the article is exists.
const ArticleManagerPage = async ({ params }) => {
  const param = await params
  let edPublishDate
  let edTitle
  let isActive
  try{
    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL
    const res = await fetch(`${backendUrl}/api/core/editions/${Number(param.editionId)}/info`, {
      cache: "no-store",
    })
    const jsonData = await res.json()
    if (!res.ok){
      return <p>Error</p>
    }
    edPublishDate = jsonData.data.publishedAt ?? jsonData.data.published_at
    const activeEditionId = jsonData.data.activeEdition ?? jsonData.data.active_edition
    isActive = Number(activeEditionId) === Number(jsonData.data.id)
    edTitle = jsonData.data.title
  } catch(err) {
    console.error(err)
  }

  return (
    <>
      <div className="mb-4">
        <BackButton />
      </div>
      <PageHeader title="Manage Articles" />
      <div className="flex flex-col gap-2 mt-4 py-4">
        <p>Edition Name: {edTitle}</p>
        <div className="flex gap-2 items-center">
          <label>Visibility:</label>
          { edPublishDate ? <StatusPublic /> : <StatusPrivate /> }
          { isActive && <StatusActive /> }
        </div>
        <div className="flex justify-end">
          <WriteArticleButton editionId={Number(param.editionId)} />
        </div>
      </div>
      <ArticlesTable editionId={Number(param.editionId)} />
      <CategoriesTable editionId={Number(param.editionId)} />
    </>
  )
}

export default ArticleManagerPage