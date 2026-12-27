import { BackButton } from "@/components/BackButton";
import { PageHeader } from "@/components/PageHeader";

const ArticleNotFound = () => {
  return (
    <main>
      <div className="mb-4">
        <BackButton />
      </div>
      <PageHeader title="Tulis Artikel" />
      <div className="text-rose-600 bg-rose-200 border border-rose-600/50 px-8 py-4 rounded-lg">
        404 Not Found - Artikel tidak ditemukan.
      </div>
    </main>
  );
};

export default ArticleNotFound;
