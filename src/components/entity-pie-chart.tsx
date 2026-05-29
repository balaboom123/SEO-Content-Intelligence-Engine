"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entity } from "@/types";

const COLORS = [
  "#3b82f6", "#10b981", "#f59e0b", "#ef4444",
  "#8b5cf6", "#ec4899", "#06b6d4",
];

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
  entities: Entity[];
}

export function EntityPieChart({ entities }: Props) {
  const typeCounts = new Map<string, number>();
  for (const e of entities) {
    typeCounts.set(
      e.entity_type,
      (typeCounts.get(e.entity_type) ?? 0) + e.count
    );
  }

  const data = Array.from(typeCounts.entries()).map(([type, count]) => ({
    name: TYPE_LABELS[type] ?? type,
    value: count,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Entity 類型分布</CardTitle>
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
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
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
