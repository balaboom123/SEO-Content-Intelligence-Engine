"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Search } from "@/types";

const statusMap: Record<
  string,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  pending: { label: "等待中", variant: "secondary" },
  processing: { label: "分析中", variant: "outline" },
  completed: { label: "完成", variant: "default" },
  failed: { label: "失敗", variant: "destructive" },
};

export function SearchHistory() {
  const [searches, setSearches] = useState<Search[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/searches")
      .then((res) => res.json())
      .then((data) => {
        setSearches(data.searches ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-muted-foreground">載入中...</p>;
  }

  if (searches.length === 0) {
    return (
      <p className="text-muted-foreground">
        尚無搜尋紀錄。輸入關鍵字開始您的第一次分析！
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>關鍵字</TableHead>
          <TableHead>狀態</TableHead>
          <TableHead>建立時間</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {searches.map((s) => {
          const status = statusMap[s.status] ?? statusMap.pending;
          return (
            <TableRow key={s.id}>
              <TableCell>
                <Link
                  href={`/dashboard/${s.id}`}
                  className="text-blue-600 hover:underline font-medium"
                >
                  {s.keyword}
                </Link>
              </TableCell>
              <TableCell>
                <Badge variant={status.variant}>{status.label}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {new Date(s.created_at).toLocaleString("zh-TW")}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
