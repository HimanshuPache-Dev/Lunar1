"use client"

import { Progress } from "@/components/ui/progress"
import type { FreshnessResult } from "@/lib/types"

interface FreshnessPanelProps {
  freshness: FreshnessResult | null
}

export function FreshnessPanel({ freshness }: FreshnessPanelProps) {
  const classificationColor = freshness
    ? freshness.classification === "Recent"
      ? "text-[#22c55e]"
      : freshness.classification === "Moderate"
        ? "text-warning"
        : "text-muted-foreground"
    : "text-muted-foreground"

  const progressColor = freshness
    ? freshness.classification === "Recent"
      ? "[&>div]:bg-[#22c55e]"
      : freshness.classification === "Moderate"
        ? "[&>div]:bg-warning"
        : "[&>div]:bg-muted-foreground"
    : ""

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Surface Freshness
        </h3>
        {freshness && (
          <span className={`text-xs font-semibold ${classificationColor}`}>
            {freshness.classification}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Progress
          value={freshness ? freshness.score * 100 : 0}
          className={`h-2 ${progressColor}`}
        />
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>Ancient (0.0)</span>
          <span>Moderate (0.5)</span>
          <span>Recent (1.0)</span>
        </div>
      </div>

      {freshness && (
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col rounded-md bg-secondary/50 p-2.5">
            <span className="text-[10px] text-muted-foreground">
              Laplacian Variance
            </span>
            <span className="font-mono text-sm font-semibold text-foreground">
              {freshness.variance.toFixed(1)}
            </span>
          </div>
          <div className="flex flex-col rounded-md bg-secondary/50 p-2.5">
            <span className="text-[10px] text-muted-foreground">
              Normalized Score
            </span>
            <span className="font-mono text-sm font-semibold text-foreground">
              {(freshness.score * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      )}

      {!freshness && (
        <p className="text-xs text-muted-foreground">
          Run analysis to compute surface freshness classification.
        </p>
      )}
    </div>
  )
}
