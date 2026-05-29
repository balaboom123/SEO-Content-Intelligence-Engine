import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Search, BarChart3, Share2 } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="container mx-auto px-4 py-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">SEO Intelligence</h1>
        <div className="flex gap-3">
          <Link href="/login">
            <Button variant="ghost">登入</Button>
          </Link>
          <Link href="/signup">
            <Button>開始使用</Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-5xl font-bold tracking-tight mb-6">
          SEO 競爭對手分析引擎
        </h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          輸入任意關鍵字，自動分析 Google 前 10 名文章的 Entity 分布與主題分群，
          一鍵匯出 Google Sheets。
        </p>
        <Link href="/signup">
          <Button size="lg" className="text-lg px-8 py-6">
            免費開始分析
          </Button>
        </Link>

        <div className="grid md:grid-cols-3 gap-8 mt-20 text-left">
          <div className="p-6 rounded-lg border bg-white">
            <Search className="h-10 w-10 mb-4 text-blue-600" />
            <h3 className="text-lg font-semibold mb-2">SERP 即時擷取</h3>
            <p className="text-muted-foreground">
              透過 Serper.dev API 取得 Google 搜尋第一頁前 10 名結果，支援任意關鍵字。
            </p>
          </div>
          <div className="p-6 rounded-lg border bg-white">
            <BarChart3 className="h-10 w-10 mb-4 text-green-600" />
            <h3 className="text-lg font-semibold mb-2">Entity 智慧分析</h3>
            <p className="text-muted-foreground">
              運用 GPT-4o-mini 識別品牌、資費、方案特色等 Entity，並進行主題分群。
            </p>
          </div>
          <div className="p-6 rounded-lg border bg-white">
            <Share2 className="h-10 w-10 mb-4 text-purple-600" />
            <h3 className="text-lg font-semibold mb-2">一鍵匯出 GSheet</h3>
            <p className="text-muted-foreground">
              分析結果自動匯出至 Google Sheets，方便團隊協作與後續分析。
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
