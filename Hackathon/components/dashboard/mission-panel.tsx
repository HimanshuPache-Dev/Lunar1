"use client"

import { Shield, AlertTriangle, ShieldAlert } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import type { MissionModeData } from "@/lib/types"

interface MissionPanelProps {
  data: MissionModeData | null
}

export function MissionPanel({ data }: MissionPanelProps) {
  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-card p-8">
        <Shield className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Run analysis to generate mission assessment
        </p>
      </div>
    )
  }

  const riskConfig = {
    Low: {
      icon: Shield,
      color: "text-[#22c55e]",
      bg: "bg-[#22c55e]/10",
      border: "border-[#22c55e]/20",
    },
    Medium: {
      icon: AlertTriangle,
      color: "text-warning",
      bg: "bg-warning/10",
      border: "border-warning/20",
    },
    High: {
      icon: ShieldAlert,
      color: "text-[#ef4444]",
      bg: "bg-[#ef4444]/10",
      border: "border-[#ef4444]/20",
    },
  }

  const config = riskConfig[data.riskLevel]
  const RiskIcon = config.icon

  return (
    <div className="flex flex-col gap-4">
      {/* Risk Level Card */}
      <div
        className={`flex items-center gap-4 rounded-lg border ${config.border} ${config.bg} p-5`}
      >
        <div className="rounded-lg bg-background/50 p-3">
          <RiskIcon className={`h-8 w-8 ${config.color}`} />
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Risk Assessment
          </span>
          <span className={`text-2xl font-bold ${config.color}`}>
            {data.riskLevel} Risk
          </span>
        </div>
      </div>

      {/* Stability Score */}
      <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Stability Index
          </span>
          <span className="font-mono text-lg font-bold text-foreground">
            {data.stabilityScore.toFixed(1)}%
          </span>
        </div>
        <Progress value={data.stabilityScore} className="h-2.5" />
      </div>

      {/* Summary */}
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Mission Summary
        </h3>
        <p className="text-sm leading-relaxed text-foreground">
          {data.summary}
        </p>
      </div>
    </div>
  )
}
