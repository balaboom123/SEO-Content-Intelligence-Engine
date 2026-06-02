"use client";

import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCopy } from "@/i18n/copy";
import { defaultLocale, type Locale } from "@/i18n/locale";
import type { Entity } from "@/types";

const COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#06b6d4",
];

interface Props {
  entities: Entity[];
  locale?: Locale;
}

export function EntityPieChart({
  entities,
  locale = defaultLocale,
}: Props) {
  const copy = getCopy(locale);
  const typeCounts = new Map<string, number>();

  for (const entity of entities) {
    typeCounts.set(
      entity.entity_type,
      (typeCounts.get(entity.entity_type) ?? 0) + entity.count
    );
  }

  const data = Array.from(typeCounts.entries()).map(([type, count]) => ({
    name:
      copy.dashboard.entityTypes[
        type as keyof typeof copy.dashboard.entityTypes
      ] ?? type,
    value: count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.dashboard.charts.byTypeTitle}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ name, percent }) =>
                `${name} ${((percent ?? 0) * 100).toFixed(0)}%`
              }
            >
              {data.map((_, index) => (
                <Cell key={index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
