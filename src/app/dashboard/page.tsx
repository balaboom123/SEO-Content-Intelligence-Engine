import { KeywordInput } from "@/components/keyword-input";
import { SearchHistory } from "@/components/search-history";

export default function DashboardPage() {
  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-2xl font-bold mb-4">關鍵字分析</h2>
        <KeywordInput />
      </section>
      <section>
        <h2 className="text-2xl font-bold mb-4">搜尋紀錄</h2>
        <SearchHistory />
      </section>
    </div>
  );
}
