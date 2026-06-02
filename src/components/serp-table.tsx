"use client";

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
import type { SerpResult } from "@/types";

interface Props {
  serpResults: SerpResult[];
  locale?: Locale;
}

export function SerpTable({
  serpResults,
  locale = defaultLocale,
}: Props) {
  const copy = getCopy(locale);

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">{copy.dashboard.serpTable.rank}</TableHead>
          <TableHead>{copy.dashboard.serpTable.result}</TableHead>
          <TableHead className="w-32 text-center">
            {copy.dashboard.serpTable.entityCount}
          </TableHead>
          <TableHead>{copy.dashboard.serpTable.topEntities}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {serpResults.map((result) => {
          const topEntities = (result.entities ?? [])
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

          return (
            <TableRow key={result.id}>
              <TableCell className="text-lg font-bold">#{result.rank}</TableCell>
              <TableCell>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-blue-600 hover:underline"
                >
                  {result.title}
                </a>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {result.snippet}
                </p>
              </TableCell>
              <TableCell className="text-center font-semibold">
                {result.entity_count}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {topEntities.map((entity) => (
                    <Badge
                      key={`${result.id}-${entity.name}-${entity.entity_type}`}
                      variant="secondary"
                      className="text-xs"
                    >
                      {entity.name}
                      <span className="ml-1 opacity-60">
                        (
                        {copy.dashboard.entityTypes[entity.entity_type] ??
                          entity.entity_type}
                        )
                      </span>
                    </Badge>
                  ))}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
