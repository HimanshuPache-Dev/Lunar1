export interface Boulder {
  id: number
  x: number
  y: number
  diameter: number
}

export interface LandslideRegion {
  id: number
  x: number
  y: number
  width: number
  height: number
  area: number
}

export interface FreshnessResult {
  score: number
  classification: "Ancient" | "Moderate" | "Recent"
  variance: number
}

export interface AnalysisResults {
  boulders: Boulder[]
  landslideRegions: LandslideRegion[]
  landslideMask: boolean[][]
  freshness: FreshnessResult
  stats: AnalysisStats
  processedImageData: ImageData | null
  annotatedCanvas: HTMLCanvasElement | null
}

export interface AnalysisStats {
  totalBoulders: number
  meanDiameter: number
  landslideCount: number
  activityScore: number
}

export interface MissionModeData {
  riskLevel: "Low" | "Medium" | "High"
  stabilityScore: number
  summary: string
}

export type ViewMode = "scientific" | "mission"

// ── Validation & Diagnostics Types ────────────────────────────────────

export interface DiagnosticData {
  grayscaleCanvas: HTMLCanvasElement
  edgeMapCanvas: HTMLCanvasElement
  landslideMaskCanvas: HTMLCanvasElement
  houghHeatmapCanvas: HTMLCanvasElement
  steps: DiagnosticStep[]
}

export interface DiagnosticStep {
  name: string
  description: string
  status: "pass" | "warn" | "fail"
  detail: string
}

export interface ValidationWarning {
  level: "info" | "warning" | "error"
  field: string
  message: string
}

export interface TestGroundTruth {
  boulders: { x: number; y: number; radius: number }[]
  landslideZones: { x: number; y: number; width: number; height: number }[]
}

export interface TestResult {
  truePositives: number
  falsePositives: number
  missed: number
  boulderAccuracy: number
  landslideOverlap: number
  groundTruth: TestGroundTruth
  details: TestMatchDetail[]
}

export interface TestMatchDetail {
  type: "tp" | "fp" | "missed"
  label: string
  x: number
  y: number
}
