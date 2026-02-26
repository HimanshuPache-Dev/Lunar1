"use client"

import { useRef, useEffect } from "react"
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AnnotatedImageProps {
  annotatedCanvas: HTMLCanvasElement | null
  originalPreview: string | null
}

export function AnnotatedImage({
  annotatedCanvas,
  originalPreview,
}: AnnotatedImageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const zoomRef = useRef(1)
  const panRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!canvasRef.current || !annotatedCanvas) return

    const displayCanvas = canvasRef.current
    const ctx = displayCanvas.getContext("2d")
    if (!ctx) return

    displayCanvas.width = annotatedCanvas.width
    displayCanvas.height = annotatedCanvas.height

    ctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height)
    ctx.save()
    ctx.translate(panRef.current.x, panRef.current.y)
    ctx.scale(zoomRef.current, zoomRef.current)
    ctx.drawImage(annotatedCanvas, 0, 0)
    ctx.restore()
  }, [annotatedCanvas])

  const redraw = () => {
    if (!canvasRef.current || !annotatedCanvas) return
    const ctx = canvasRef.current.getContext("2d")
    if (!ctx) return

    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    ctx.save()
    ctx.translate(panRef.current.x, panRef.current.y)
    ctx.scale(zoomRef.current, zoomRef.current)
    ctx.drawImage(annotatedCanvas, 0, 0)
    ctx.restore()
  }

  const handleZoom = (direction: "in" | "out") => {
    if (direction === "in") {
      zoomRef.current = Math.min(4, zoomRef.current * 1.25)
    } else {
      zoomRef.current = Math.max(0.25, zoomRef.current * 0.8)
    }
    redraw()
  }

  const handleReset = () => {
    zoomRef.current = 1
    panRef.current = { x: 0, y: 0 }
    redraw()
  }

  if (!annotatedCanvas && !originalPreview) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card p-12">
        <div className="mb-4 rounded-full bg-muted p-4">
          <ZoomIn className="h-8 w-8 text-muted-foreground" />
        </div>
        <p className="text-sm font-medium text-foreground">
          No image loaded
        </p>
        <p className="text-xs text-muted-foreground">
          Upload a lunar surface image to begin analysis
        </p>
      </div>
    )
  }

  if (!annotatedCanvas && originalPreview) {
    return (
      <div className="relative flex-1 overflow-hidden rounded-lg border border-border bg-card">
        <div className="absolute left-3 top-3 z-10 rounded-md bg-background/80 px-2 py-1 text-[10px] font-medium text-muted-foreground backdrop-blur-sm">
          ORIGINAL
        </div>
        <img
          src={originalPreview}
          alt="Original lunar terrain awaiting analysis"
          className="h-full w-full object-contain"
        />
      </div>
    )
  }

  return (
    <div className="relative flex-1 overflow-hidden rounded-lg border border-border bg-card">
      <div className="absolute left-3 top-3 z-10 rounded-md bg-background/80 px-2 py-1 text-[10px] font-medium text-primary backdrop-blur-sm">
        ANALYZED
      </div>
      <div className="absolute right-3 top-3 z-10 flex gap-1">
        <Button
          variant="secondary"
          size="icon"
          className="h-7 w-7"
          onClick={() => handleZoom("in")}
          aria-label="Zoom in"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-7 w-7"
          onClick={() => handleZoom("out")}
          aria-label="Zoom out"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-7 w-7"
          onClick={handleReset}
          aria-label="Reset zoom"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>
      <canvas
        ref={canvasRef}
        className="h-full w-full object-contain"
        aria-label="Annotated lunar terrain analysis showing detected boulders and landslide regions"
      />
    </div>
  )
}
