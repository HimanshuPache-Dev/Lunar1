"use client"

import { Moon, Orbit } from "lucide-react"
import type { ViewMode } from "@/lib/types"

interface HeaderProps {
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
}

export function Header({ viewMode, onViewModeChange }: HeaderProps) {
  return (
    <header className="flex items-center justify-between border-b border-border bg-card px-6 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
          <Moon className="h-5 w-5 text-primary" />
        </div>
        <div>
          <h1 className="text-base font-semibold text-foreground tracking-tight">
            Lunar Terrain Analysis
          </h1>
          <p className="text-xs text-muted-foreground">
            Surface Feature Detection & Classification
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-lg bg-secondary p-1">
        <button
          onClick={() => onViewModeChange("scientific")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            viewMode === "scientific"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Orbit className="h-3.5 w-3.5" />
          Scientific
        </button>
        <button
          onClick={() => onViewModeChange("mission")}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            viewMode === "mission"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <Moon className="h-3.5 w-3.5" />
          Mission
        </button>
      </div>
    </header>
  )
}
