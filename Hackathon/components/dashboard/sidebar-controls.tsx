"use client"

import { useCallback, useRef } from "react"
import { Upload, ScanSearch, ImageIcon, FlaskConical, Microscope } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Switch } from "@/components/ui/switch"

interface SidebarControlsProps {
  imagePreview: string | null
  sensitivity: number
  onSensitivityChange: (val: number) => void
  onImageUpload: (file: File) => void
  onAnalyze: () => void
  onRunTest: () => void
  isAnalyzing: boolean
  isTestRunning: boolean
  hasImage: boolean
  showDiagnostics: boolean
  onToggleDiagnostics: (val: boolean) => void
}

export function SidebarControls({
  imagePreview,
  sensitivity,
  onSensitivityChange,
  onImageUpload,
  onAnalyze,
  onRunTest,
  isAnalyzing,
  isTestRunning,
  hasImage,
  showDiagnostics,
  onToggleDiagnostics,
}: SidebarControlsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (file && file.type.startsWith("image/")) {
        onImageUpload(file)
      }
    },
    [onImageUpload]
  )

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) {
        onImageUpload(file)
      }
    },
    [onImageUpload]
  )

  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-sidebar">
      <div className="flex flex-col gap-5 p-5">
        {/* Upload Section */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Image Upload
          </label>
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileInputRef.current?.click()}
            className="group flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-secondary/50 p-6 transition-colors hover:border-primary/50 hover:bg-secondary"
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click()
            }}
          >
            {imagePreview ? (
              <div className="relative w-full overflow-hidden rounded-md">
                <img
                  src={imagePreview}
                  alt="Uploaded lunar terrain image preview"
                  className="w-full rounded-md object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-background/60 opacity-0 transition-opacity group-hover:opacity-100">
                  <p className="text-xs font-medium text-foreground">
                    Click to replace
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-2 rounded-full bg-muted p-3">
                  <Upload className="h-5 w-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Drop image here
                </p>
                <p className="text-xs text-muted-foreground">
                  or click to browse
                </p>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Upload lunar terrain image"
          />
        </div>

        <Separator />

        {/* Sensitivity Slider */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Sensitivity
            </label>
            <span className="font-mono text-xs text-primary">
              {(sensitivity * 100).toFixed(0)}%
            </span>
          </div>
          <Slider
            value={[sensitivity * 100]}
            onValueChange={(val) => onSensitivityChange(val[0] / 100)}
            min={10}
            max={100}
            step={5}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Conservative</span>
            <span>Aggressive</span>
          </div>
        </div>

        <Separator />

        {/* Analyze Button */}
        <Button
          onClick={onAnalyze}
          disabled={!hasImage || isAnalyzing}
          className="w-full gap-2"
          size="lg"
        >
          {isAnalyzing ? (
            <>
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
              Processing...
            </>
          ) : (
            <>
              <ScanSearch className="h-4 w-4" />
              Analyze Terrain
            </>
          )}
        </Button>

        {/* Test Image Button */}
        <Button
          onClick={onRunTest}
          disabled={isAnalyzing || isTestRunning}
          variant="outline"
          className="w-full gap-2 border-dashed"
          size="sm"
        >
          {isTestRunning ? (
            <>
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
              Running Test...
            </>
          ) : (
            <>
              <FlaskConical className="h-3.5 w-3.5" />
              Run Test Image
            </>
          )}
        </Button>
        <p className="text-[10px] leading-relaxed text-muted-foreground">
          Generates a synthetic image with known features, then compares
          detections against ground truth to verify accuracy.
        </p>

        <Separator />

        {/* Show Diagnostics Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Microscope className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">
              Diagnostics
            </span>
          </div>
          <Switch
            checked={showDiagnostics}
            onCheckedChange={onToggleDiagnostics}
            aria-label="Toggle diagnostics panel"
          />
        </div>

        <Separator />

        {/* Legend */}
        <div className="flex flex-col gap-2 rounded-lg bg-secondary/50 p-3">
          <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Overlay Legend
          </p>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-full border-2 border-[#22c55e]" />
            <span className="text-xs text-foreground">Boulder Detection</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-3 w-3 rounded-sm bg-[#ef4444]/40" />
            <span className="text-xs text-foreground">Landslide Region</span>
          </div>
          <div className="flex items-center gap-2">
            <ImageIcon className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-foreground">Original Terrain</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
