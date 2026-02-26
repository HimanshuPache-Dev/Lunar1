"use client"

import { Download, FileSpreadsheet, Image } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { AnalysisResults } from "@/lib/types"
import { downloadCSV, downloadAnnotatedImage } from "@/lib/processing"

interface ExportSectionProps {
  results: AnalysisResults | null
}

export function ExportSection({ results }: ExportSectionProps) {
  const hasResults = results && results.boulders.length > 0

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Download className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Export Results
        </h3>
      </div>

      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 gap-2"
          disabled={!hasResults}
          onClick={() => results && downloadCSV(results)}
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          CSV Data
        </Button>
        <Button
          variant="secondary"
          size="sm"
          className="flex-1 gap-2"
          disabled={!results?.annotatedCanvas}
          onClick={() =>
            results?.annotatedCanvas &&
            downloadAnnotatedImage(results.annotatedCanvas)
          }
        >
          <Image className="h-3.5 w-3.5" />
          Annotated Image
        </Button>
      </div>

      {hasResults && (
        <p className="text-[10px] text-muted-foreground">
          CSV contains {results.boulders.length} boulder records with coordinates and classification.
        </p>
      )}
    </div>
  )
}
