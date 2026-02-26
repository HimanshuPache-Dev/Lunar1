"use client"

import { useEffect, useRef } from "react"
import { CheckCircle2, AlertTriangle, XCircle, Microscope } from "lucide-react"
import type { DiagnosticData } from "@/lib/types"

interface DiagnosticPanelProps {
  diagnostics: DiagnosticData | null
}

function DiagnosticCanvas({
  canvas,
  label,
}: {
  canvas: HTMLCanvasElement | null
  label: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvas || !canvasRef.current) return
    const ctx = canvasRef.current.getContext("2d")
    if (!ctx) return
    canvasRef.current.width = canvas.width
    canvasRef.current.height = canvas.height
    ctx.drawImage(canvas, 0, 0)
  }, [canvas])

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div className="overflow-hidden rounded-md border border-border bg-secondary/30">
        <canvas
          ref={canvasRef}
          className="h-auto w-full"
          aria-label={`Diagnostic view: ${label}`}
        />
      </div>
    </div>
  )
}

const statusIcon = {
  pass: <CheckCircle2 className="h-3.5 w-3.5 text-success" />,
  warn: <AlertTriangle className="h-3.5 w-3.5 text-warning" />,
  fail: <XCircle className="h-3.5 w-3.5 text-destructive" />,
}

const statusBorder = {
  pass: "border-success/30",
  warn: "border-warning/30",
  fail: "border-destructive/30",
}

const statusBg = {
  pass: "bg-success/5",
  warn: "bg-warning/5",
  fail: "bg-destructive/5",
}

export function DiagnosticPanel({ diagnostics }: DiagnosticPanelProps) {
  if (!diagnostics) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-8">
        <Microscope className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Run an analysis to see pipeline diagnostics
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Microscope className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">
          Pipeline Diagnostics
        </h3>
      </div>

      {/* Step status cards */}
      <div className="flex flex-col gap-2">
        {diagnostics.steps.map((step, i) => (
          <div
            key={i}
            className={`flex items-start gap-3 rounded-md border p-3 ${statusBorder[step.status]} ${statusBg[step.status]}`}
          >
            <div className="mt-0.5 shrink-0">{statusIcon[step.status]}</div>
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">
                  Step {i + 1}: {step.name}
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground">
                {step.description}
              </span>
              <span className="text-[11px] text-foreground/80">{step.detail}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Intermediate canvas thumbnails */}
      <div className="grid grid-cols-2 gap-3">
        <DiagnosticCanvas
          canvas={diagnostics.grayscaleCanvas}
          label="1. Grayscale"
        />
        <DiagnosticCanvas
          canvas={diagnostics.edgeMapCanvas}
          label="2. Edge Map"
        />
        <DiagnosticCanvas
          canvas={diagnostics.landslideMaskCanvas}
          label="3. Landslide Mask"
        />
        <DiagnosticCanvas
          canvas={diagnostics.houghHeatmapCanvas}
          label="4. Hough Heatmap"
        />
      </div>
    </div>
  )
}
