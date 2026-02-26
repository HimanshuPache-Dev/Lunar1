"use client"

import { useState, useCallback, useRef } from "react"
import { Header } from "./header"
import { SidebarControls } from "./sidebar-controls"
import { MetricsRow } from "./metrics-row"
import { AnnotatedImage } from "./annotated-image"
import { FreshnessPanel } from "./freshness-panel"
import { ExportSection } from "./export-section"
import { BoulderTable } from "./boulder-table"
import { MissionPanel } from "./mission-panel"
import { DiagnosticPanel } from "./diagnostic-panel"
import { ValidationWarnings } from "./validation-warnings"
import { TestResults } from "./test-results"
import {
  analyzeImage,
  toMissionMode,
  generateTestImage,
  validateAgainstGroundTruth,
  computeValidationWarnings,
} from "@/lib/processing"
import type {
  AnalysisResults,
  ViewMode,
  MissionModeData,
  DiagnosticData,
  ValidationWarning,
  TestResult,
} from "@/lib/types"

export function Dashboard() {
  const [viewMode, setViewMode] = useState<ViewMode>("scientific")
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [sensitivity, setSensitivity] = useState(0.5)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [results, setResults] = useState<AnalysisResults | null>(null)
  const [missionData, setMissionData] = useState<MissionModeData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [diagnostics, setDiagnostics] = useState<DiagnosticData | null>(null)
  const [validationWarnings, setValidationWarnings] = useState<ValidationWarning[]>([])
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [showDiagnostics, setShowDiagnostics] = useState(false)
  const [isTestRunning, setIsTestRunning] = useState(false)
  const imageRef = useRef<HTMLImageElement | null>(null)

  const handleImageUpload = useCallback((file: File) => {
    setError(null)
    setResults(null)
    setMissionData(null)
    setDiagnostics(null)
    setValidationWarnings([])
    setTestResult(null)

    const reader = new FileReader()
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      setImagePreview(dataUrl)

      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => {
        imageRef.current = img
      }
      img.onerror = () => {
        setError("Failed to load image. Please try a different file.")
      }
      img.src = dataUrl
    }
    reader.onerror = () => {
      setError("Failed to read file. Please try again.")
    }
    reader.readAsDataURL(file)
  }, [])

  const handleAnalyze = useCallback(async () => {
    if (!imageRef.current) return

    setIsAnalyzing(true)
    setError(null)

    try {
      // Small delay to let the UI update before heavy computation
      await new Promise((r) => setTimeout(r, 50))

      const analysisResults = await analyzeImage(imageRef.current, sensitivity)
      setResults(analysisResults)
      setDiagnostics(analysisResults.diagnostics)

      // Compute validation warnings
      const imgW = analysisResults.processedImageData?.width || 800
      const imgH = analysisResults.processedImageData?.height || 600
      const warnings = computeValidationWarnings(analysisResults, imgW, imgH)
      setValidationWarnings(warnings)

      // Also compute mission mode data
      const mission = toMissionMode(
        analysisResults.stats,
        analysisResults.freshness
      )
      setMissionData(mission)
    } catch {
      setError("Analysis failed. Please try a different image or adjust sensitivity.")
    } finally {
      setIsAnalyzing(false)
    }
  }, [sensitivity])

  const handleRunTest = useCallback(async () => {
    setIsTestRunning(true)
    setError(null)
    setTestResult(null)

    try {
      await new Promise((r) => setTimeout(r, 50))

      const { image, groundTruth, promise } = generateTestImage()
      await promise

      // Set the test image as the current image
      imageRef.current = image
      setImagePreview(image.src)

      // Run the pipeline on it
      const analysisResults = await analyzeImage(image, sensitivity)
      setResults(analysisResults)
      setDiagnostics(analysisResults.diagnostics)

      const imgW = analysisResults.processedImageData?.width || 600
      const imgH = analysisResults.processedImageData?.height || 400
      const warnings = computeValidationWarnings(analysisResults, imgW, imgH)
      setValidationWarnings(warnings)

      const mission = toMissionMode(analysisResults.stats, analysisResults.freshness)
      setMissionData(mission)

      // Compare against ground truth
      const result = validateAgainstGroundTruth(analysisResults, groundTruth)
      setTestResult(result)
      setShowDiagnostics(true)
    } catch {
      setError("Test image analysis failed. Please try again.")
    } finally {
      setIsTestRunning(false)
    }
  }, [sensitivity])

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header viewMode={viewMode} onViewModeChange={setViewMode} />

      <div className="flex flex-1 overflow-hidden">
        <SidebarControls
          imagePreview={imagePreview}
          sensitivity={sensitivity}
          onSensitivityChange={setSensitivity}
          onImageUpload={handleImageUpload}
          onAnalyze={handleAnalyze}
          onRunTest={handleRunTest}
          isAnalyzing={isAnalyzing}
          isTestRunning={isTestRunning}
          hasImage={!!imageRef.current}
          showDiagnostics={showDiagnostics}
          onToggleDiagnostics={setShowDiagnostics}
        />

        <main className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
              <p className="text-sm text-destructive-foreground">{error}</p>
            </div>
          )}

          {viewMode === "scientific" ? (
            <>
              {/* Validation Warnings */}
              <ValidationWarnings warnings={validationWarnings} />

              {/* Metrics Row */}
              <MetricsRow
                stats={results?.stats ?? null}
                warnings={validationWarnings}
              />

              {/* Test Results (only shown after running test) */}
              {testResult && <TestResults testResult={testResult} />}

              {/* Annotated Image */}
              <div className="flex min-h-[350px] flex-1">
                <AnnotatedImage
                  annotatedCanvas={results?.annotatedCanvas ?? null}
                  originalPreview={imagePreview}
                />
              </div>

              {/* Diagnostics Panel (togglable) */}
              {showDiagnostics && (
                <DiagnosticPanel diagnostics={diagnostics} />
              )}

              {/* Bottom Section: Freshness + Table + Export */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <FreshnessPanel freshness={results?.freshness ?? null} />
                <BoulderTable boulders={results?.boulders ?? []} />
                <ExportSection results={results} />
              </div>
            </>
          ) : (
            <>
              {/* Mission Mode View */}
              <MissionPanel data={missionData} />

              {/* Still show the annotated image in mission mode */}
              <div className="flex min-h-[350px] flex-1">
                <AnnotatedImage
                  annotatedCanvas={results?.annotatedCanvas ?? null}
                  originalPreview={imagePreview}
                />
              </div>

              <ExportSection results={results} />
            </>
          )}
        </main>
      </div>
    </div>
  )
}
