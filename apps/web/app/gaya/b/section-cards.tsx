// Kiranism/next-shadcn-dashboard-starter · src/app/dashboard/overview/layout.tsx
"use client";
import { metrics } from "../demo-data";
import { Badge } from "./_ui/badge";
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "./_ui/card";

export function SectionCards() {
  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4">
      {metrics.map((metric) => (
        <Card key={metric.label} className="@container/card">
          <CardHeader>
            <CardDescription>{metric.label}</CardDescription>
            <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
              {metric.value}
            </CardTitle>
            <CardAction>
              <Badge variant="outline">{metric.short}</Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="flex-col items-start gap-1.5 text-sm">
            <div className="line-clamp-1 flex gap-2 font-medium">{metric.detail}</div>
            <div className="text-muted-foreground">{metric.note}</div>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
