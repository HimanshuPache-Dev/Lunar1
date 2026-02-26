"use client"

import { AlertTriangle, Info, XOctagon } from "lucide-react"
import type { ValidationWarning } from "@/lib/types"

interface ValidationWarningsProps {
  warnings: ValidationWarning[]
}

const icons = {
  info: <Info className="h-3.5 w-3.5 shrink-0 text-primary" />,
  warning: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />,
  error: <XOctagon className="h-3.5 w-3.5 shrink-0 text-destructive" />,
}

const bannerStyles = {
  info: "border-primary/30 bg-primary/5",
  warning: "border-warning/30 bg-warning/5",
  error: "border-destructive/30 bg-destructive/5",
}

export function ValidationWarnings({ warnings }: ValidationWarningsProps) {
  if (warnings.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Validation Checks
      </span>
      {warnings.map((w, i) => (
        <div
          key={i}
          className={`flex items-start gap-2.5 rounded-md border px-3 py-2 ${bannerStyles[w.level]}`}
          role="alert"
        >
          {icons[w.level]}
          <p className="text-[11px] leading-relaxed text-foreground/90">
            {w.message}
          </p>
        </div>
      ))}
    </div>
  )
}
