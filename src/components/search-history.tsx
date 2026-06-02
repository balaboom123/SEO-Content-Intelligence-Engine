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
import { getCopy } from "@/i18n/copy";
import { defaultLocale, type Locale } from "@/i18n/locale";
import type { Search } from "@/types";

interface Props {
  locale?: Locale;
}

export function SearchHistory({ locale = defaultLocale }: Props) {
  const copy = getCopy(locale);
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
    return <p className="text-muted-foreground">{copy.dashboard.historyLoading}</p>;
  }

  if (searches.length === 0) {
    return <p className="text-muted-foreground">{copy.dashboard.historyEmpty}</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{copy.dashboard.table.keyword}</TableHead>
          <TableHead>{copy.dashboard.table.status}</TableHead>
          <TableHead>{copy.dashboard.table.createdAt}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {searches.map((search) => (
          <TableRow key={search.id}>
            <TableCell>
              <Link
                href={`/${locale}/dashboard/${search.id}`}
                className="font-medium text-blue-600 hover:underline"
              >
                {search.keyword}
              </Link>
            </TableCell>
            <TableCell>
              <Badge variant={statusVariantMap[search.status] ?? "secondary"}>
                {copy.dashboard.status[search.status]}
              </Badge>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {new Date(search.created_at).toLocaleString(
                locale === "zh" ? "zh-TW" : "en-US"
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const statusVariantMap = {
  pending: "secondary",
  processing: "outline",
  completed: "default",
  failed: "destructive",
} as const;
