"use client"

import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Target,
  Layers,
} from "lucide-react"
import type { TestResult } from "@/lib/types"

interface TestResultsProps {
  testResult: TestResult | null
}

export function TestResults({ testResult }: TestResultsProps) {
  if (!testResult) return null

  const boulderPassed = testResult.boulderAccuracy >= 60
  const landslidePassed = testResult.landslideOverlap >= 40

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Target className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">
          Test Validation Results
        </h3>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col items-center gap-1 rounded-md border border-success/30 bg-success/5 p-3">
          <CheckCircle2 className="h-5 w-5 text-success" />
          <span className="font-mono text-lg font-bold text-foreground">
            {testResult.truePositives}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            True Pos.
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-md border border-warning/30 bg-warning/5 p-3">
          <AlertTriangle className="h-5 w-5 text-warning" />
          <span className="font-mono text-lg font-bold text-foreground">
            {testResult.falsePositives}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            False Pos.
          </span>
        </div>
        <div className="flex flex-col items-center gap-1 rounded-md border border-destructive/30 bg-destructive/5 p-3">
          <XCircle className="h-5 w-5 text-destructive" />
          <span className="font-mono text-lg font-bold text-foreground">
            {testResult.missed}
          </span>
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Missed
          </span>
        </div>
      </div>

      {/* Accuracy bars */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Target className="h-3 w-3 text-muted-foreground" />
              <span className="text-[11px] font-medium text-foreground">
                Boulder Detection Accuracy
              </span>
            </div>
            <span
              className={`font-mono text-xs font-bold ${boulderPassed ? "text-success" : "text-destructive"}`}
            >
              {testResult.boulderAccuracy}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full transition-all ${boulderPassed ? "bg-success" : "bg-destructive"}`}
              style={{ width: `${Math.min(100, testResult.boulderAccuracy)}%` }}
            />
          </div>
          <span className="text-[10px] text-muted-foreground">
            {boulderPassed
              ? "Acceptable -- pipeline correctly identifies known features"
              : "Below threshold -- pipeline may need sensitivity adjustment"}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Layers className="h-3 w-3 text-muted-foreground" />
              <span className="text-[11px] font-medium text-foreground">
                Landslide Zone Overlap
              </span>
            </div>
            <span
              className={`font-mono text-xs font-bold ${landslidePassed ? "text-success" : "text-destructive"}`}
            >
              {testResult.landslideOverlap}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className={`h-full rounded-full transition-all ${landslidePassed ? "bg-success" : "bg-destructive"}`}
              style={{ width: `${Math.min(100, testResult.landslideOverlap)}%` }}
            />
          </div>
          <span className="text-[10px] text-muted-foreground">
            {landslidePassed
              ? "Acceptable -- texture detection aligns with ground truth"
              : "Below threshold -- rough regions not fully captured"}
          </span>
        </div>
      </div>

      {/* Detailed match log */}
      <div className="flex flex-col gap-1">
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Match Details
        </span>
        <div className="max-h-40 overflow-y-auto rounded-md bg-secondary/30 p-2">
          {testResult.details.map((d, i) => (
            <div key={i} className="flex items-start gap-2 py-1">
              {d.type === "tp" && (
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-success" />
              )}
              {d.type === "fp" && (
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-warning" />
              )}
              {d.type === "missed" && (
                <XCircle className="mt-0.5 h-3 w-3 shrink-0 text-destructive" />
              )}
              <span className="font-mono text-[10px] leading-relaxed text-foreground/80">
                {d.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
