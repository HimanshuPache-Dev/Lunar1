"use client"

import { Circle, Mountain, Activity, Gauge, AlertTriangle } from "lucide-react"
import type { AnalysisStats, ValidationWarning } from "@/lib/types"

interface MetricsRowProps {
  stats: AnalysisStats | null
  warnings?: ValidationWarning[]
}

const metrics = [
  {
    key: "totalBoulders" as const,
    label: "Total Boulders",
    icon: Circle,
    format: (v: number) => v.toString(),
    accent: "text-[#22c55e]",
    bg: "bg-[#22c55e]/10",
  },
  {
    key: "meanDiameter" as const,
    label: "Mean Diameter",
    icon: Gauge,
    format: (v: number) => `${v}px`,
    accent: "text-primary",
    bg: "bg-primary/10",
  },
  {
    key: "landslideCount" as const,
    label: "Landslide Zones",
    icon: Mountain,
    format: (v: number) => v.toString(),
    accent: "text-[#ef4444]",
    bg: "bg-[#ef4444]/10",
  },
  {
    key: "activityScore" as const,
    label: "Activity Score",
    icon: Activity,
    format: (v: number) => `${v}%`,
    accent: "text-warning",
    bg: "bg-warning/10",
  },
]

export function MetricsRow({ stats, warnings = [] }: MetricsRowProps) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {metrics.map((metric) => {
        const Icon = metric.icon
        const value = stats ? stats[metric.key] : null
        const hasWarning = warnings.some((w) => w.field === metric.key)

        return (
          <div
            key={metric.key}
            className={`flex items-center gap-3 rounded-lg border bg-card p-4 ${
              hasWarning ? "border-warning/50" : "border-border"
            }`}
          >
            <div className={`rounded-md p-2 ${metric.bg}`}>
              <Icon className={`h-4 w-4 ${metric.accent}`} />
            </div>
            <div className="flex flex-1 flex-col">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {metric.label}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-xl font-bold text-foreground">
                  {value !== null ? metric.format(value) : "--"}
                </span>
                {hasWarning && (
                  <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-label="Validation warning on this metric" />
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
