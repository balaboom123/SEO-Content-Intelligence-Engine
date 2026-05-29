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
import type { SerpResult } from "@/types";

const TYPE_LABELS: Record<string, string> = {
  telecom_brand: "電信品牌",
  price: "價格",
  plan_feature: "方案特色",
  contract_term: "合約條件",
  speed: "網路速度",
  data_limit: "流量限制",
  promotion: "促銷活動",
};

interface Props {
  serpResults: SerpResult[];
}

export function SerpTable({ serpResults }: Props) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">排名</TableHead>
          <TableHead>標題</TableHead>
          <TableHead className="w-32">Entity 數量</TableHead>
          <TableHead>主要 Entity</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {serpResults.map((result) => {
          const topEntities = (result.entities ?? [])
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

          return (
            <TableRow key={result.id}>
              <TableCell className="font-bold text-lg">
                #{result.rank}
              </TableCell>
              <TableCell>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline font-medium"
                >
                  {result.title}
                </a>
                <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                  {result.snippet}
                </p>
              </TableCell>
              <TableCell className="font-semibold text-center">
                {result.entity_count}
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1">
                  {topEntities.map((entity, i) => (
                    <Badge key={i} variant="secondary" className="text-xs">
                      {entity.name}
                      <span className="ml-1 opacity-60">
                        ({TYPE_LABELS[entity.entity_type] ?? entity.entity_type})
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
