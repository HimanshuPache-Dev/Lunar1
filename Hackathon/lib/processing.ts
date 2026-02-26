import type {
  Boulder,
  LandslideRegion,
  FreshnessResult,
  AnalysisResults,
  AnalysisStats,
  DiagnosticData,
  DiagnosticStep,
  ValidationWarning,
  TestGroundTruth,
  TestResult,
  TestMatchDetail,
} from "./types"

// ── STEP 1: Preprocessing ──────────────────────────────────────────────
function preprocessImage(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  maxWidth: number = 800
): ImageData {
  const scale = Math.min(1, maxWidth / image.naturalWidth)
  canvas.width = Math.round(image.naturalWidth * scale)
  canvas.height = Math.round(image.naturalHeight * scale)
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)

  // Convert to grayscale and normalize contrast
  const data = imageData.data
  let min = 255,
    max = 0
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    data[i] = data[i + 1] = data[i + 2] = gray
    if (gray < min) min = gray
    if (gray > max) max = gray
  }

  // Normalize contrast
  const range = max - min || 1
  for (let i = 0; i < data.length; i += 4) {
    const normalized = ((data[i] - min) / range) * 255
    data[i] = data[i + 1] = data[i + 2] = normalized
  }

  return imageData
}

// ── Utility: Get grayscale pixel ───────────────────────────────────────
function getGray(data: Uint8ClampedArray, width: number, x: number, y: number): number {
  const idx = (y * width + x) * 4
  return data[idx]
}

// ── STEP 2: Boulder Detection (Canny + Hough Circle) ──────────────────
function sobelEdgeDetection(
  imageData: ImageData
): { magnitude: Float32Array; width: number; height: number } {
  const { data, width, height } = imageData
  const magnitude = new Float32Array(width * height)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const gx =
        -getGray(data, width, x - 1, y - 1) +
        getGray(data, width, x + 1, y - 1) +
        -2 * getGray(data, width, x - 1, y) +
        2 * getGray(data, width, x + 1, y) +
        -getGray(data, width, x - 1, y + 1) +
        getGray(data, width, x + 1, y + 1)

      const gy =
        -getGray(data, width, x - 1, y - 1) +
        -2 * getGray(data, width, x, y - 1) +
        -getGray(data, width, x + 1, y - 1) +
        getGray(data, width, x - 1, y + 1) +
        2 * getGray(data, width, x, y + 1) +
        getGray(data, width, x + 1, y + 1)

      magnitude[y * width + x] = Math.sqrt(gx * gx + gy * gy)
    }
  }

  return { magnitude, width, height }
}

function detectBoulders(
  imageData: ImageData,
  sensitivity: number
): Boulder[] {
  const { magnitude, width, height } = sobelEdgeDetection(imageData)

  // Adaptive thresholding based on sensitivity
  const edgeThreshold = 80 - sensitivity * 40

  // Create edge map
  const edges = new Uint8Array(width * height)
  for (let i = 0; i < magnitude.length; i++) {
    edges[i] = magnitude[i] > edgeThreshold ? 1 : 0
  }

  // Simplified Hough Circle Transform
  const minRadius = Math.max(5, Math.round(Math.min(width, height) * 0.015))
  const maxRadius = Math.round(Math.min(width, height) * 0.12)
  const radiusSteps = Math.min(20, maxRadius - minRadius)
  const angleSteps = 36

  const accumulator: Map<string, number> = new Map()

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!edges[y * width + x]) continue

      for (let ri = 0; ri < radiusSteps; ri++) {
        const r = minRadius + Math.round((ri / radiusSteps) * (maxRadius - minRadius))
        for (let ai = 0; ai < angleSteps; ai++) {
          const angle = (ai / angleSteps) * 2 * Math.PI
          const cx = Math.round(x - r * Math.cos(angle))
          const cy = Math.round(y - r * Math.sin(angle))

          if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
            const key = `${Math.round(cx / 3) * 3},${Math.round(cy / 3) * 3},${r}`
            accumulator.set(key, (accumulator.get(key) || 0) + 1)
          }
        }
      }
    }
  }

  // Find peaks in accumulator
  const voteThreshold = angleSteps * (0.3 + sensitivity * 0.3)
  const candidates: { x: number; y: number; r: number; votes: number }[] = []

  accumulator.forEach((votes, key) => {
    if (votes >= voteThreshold) {
      const [x, y, r] = key.split(",").map(Number)
      candidates.push({ x, y, r, votes })
    }
  })

  // Sort by votes descending
  candidates.sort((a, b) => b.votes - a.votes)

  // Non-maximum suppression
  const boulders: Boulder[] = []
  const minDist = minRadius * 2

  for (const candidate of candidates) {
    if (boulders.length >= 50) break

    const tooClose = boulders.some((b) => {
      const dx = b.x - candidate.x
      const dy = b.y - candidate.y
      return Math.sqrt(dx * dx + dy * dy) < minDist
    })

    if (!tooClose) {
      boulders.push({
        id: boulders.length + 1,
        x: candidate.x,
        y: candidate.y,
        diameter: candidate.r * 2,
      })
    }
  }

  return boulders
}

// ── STEP 3: Landslide Detection (Laplacian Gradient) ──────────────────
function detectLandslides(
  imageData: ImageData,
  sensitivity: number
): { regions: LandslideRegion[]; mask: boolean[][] } {
  const { data, width, height } = imageData

  // Laplacian kernel
  const laplacian = new Float32Array(width * height)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const center = getGray(data, width, x, y)
      const lap =
        getGray(data, width, x - 1, y) +
        getGray(data, width, x + 1, y) +
        getGray(data, width, x, y - 1) +
        getGray(data, width, x, y + 1) -
        4 * center

      laplacian[y * width + x] = Math.abs(lap)
    }
  }

  // Threshold high-texture regions
  const textureThreshold = 30 - sensitivity * 15
  const mask: boolean[][] = Array.from({ length: height }, () =>
    Array(width).fill(false)
  )

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      mask[y][x] = laplacian[y * width + x] > textureThreshold
    }
  }

  // Connected components labeling (simplified flood fill)
  const labels = new Int32Array(width * height)
  let currentLabel = 0
  const regions: LandslideRegion[] = []

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (mask[y][x] && labels[y * width + x] === 0) {
        currentLabel++
        const queue: [number, number][] = [[x, y]]
        let minX = x,
          maxX = x,
          minY = y,
          maxY = y,
          area = 0

        while (queue.length > 0) {
          const [cx, cy] = queue.pop()!
          if (
            cx < 0 ||
            cx >= width ||
            cy < 0 ||
            cy >= height ||
            !mask[cy][cx] ||
            labels[cy * width + cx] !== 0
          )
            continue

          labels[cy * width + cx] = currentLabel
          area++
          minX = Math.min(minX, cx)
          maxX = Math.max(maxX, cx)
          minY = Math.min(minY, cy)
          maxY = Math.max(maxY, cy)

          queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1])
        }

        // Only keep significant regions
        const minArea = width * height * 0.005
        if (area > minArea) {
          regions.push({
            id: regions.length + 1,
            x: minX,
            y: minY,
            width: maxX - minX,
            height: maxY - minY,
            area,
          })
        }
      }
    }
  }

  return { regions, mask }
}

// ── STEP 4: Freshness Scoring ─────────────────────────────────────────
function calculateFreshness(imageData: ImageData): FreshnessResult {
  const { data, width, height } = imageData

  // Calculate Laplacian variance
  let sum = 0
  let sumSq = 0
  let count = 0

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const center = getGray(data, width, x, y)
      const lap =
        getGray(data, width, x - 1, y) +
        getGray(data, width, x + 1, y) +
        getGray(data, width, x, y - 1) +
        getGray(data, width, x, y + 1) -
        4 * center

      sum += lap
      sumSq += lap * lap
      count++
    }
  }

  const mean = sum / count
  const variance = sumSq / count - mean * mean

  // Normalize score to 0-1 range
  const normalizationFactor = 5000
  const score = Math.min(1, Math.max(0, variance / normalizationFactor))

  let classification: FreshnessResult["classification"]
  if (score < 0.3) classification = "Ancient"
  else if (score < 0.7) classification = "Moderate"
  else classification = "Recent"

  return { score, classification, variance }
}

// ── STEP 5: Statistics Engine ─────────────────────────────────────────
function calculateStats(
  boulders: Boulder[],
  landslideRegions: LandslideRegion[],
  freshness: FreshnessResult
): AnalysisStats {
  const totalBoulders = boulders.length
  const meanDiameter =
    totalBoulders > 0
      ? boulders.reduce((sum, b) => sum + b.diameter, 0) / totalBoulders
      : 0
  const landslideCount = landslideRegions.length
  const activityScore =
    (freshness.score * 0.4 +
      Math.min(1, landslideCount / 10) * 0.3 +
      Math.min(1, totalBoulders / 30) * 0.3) *
    100

  return {
    totalBoulders,
    meanDiameter: Math.round(meanDiameter * 10) / 10,
    landslideCount,
    activityScore: Math.round(activityScore * 10) / 10,
  }
}

// ── STEP 6: Visualization ─────────────────────────────────────────────
function createAnnotatedVisualization(
  image: HTMLImageElement,
  boulders: Boulder[],
  landslideMask: boolean[][],
  canvasWidth: number,
  canvasHeight: number
): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvasWidth
  canvas.height = canvasHeight
  const ctx = canvas.getContext("2d")!

  // Draw original image
  ctx.drawImage(image, 0, 0, canvasWidth, canvasHeight)

  // Overlay landslide mask (red transparent)
  ctx.fillStyle = "rgba(239, 68, 68, 0.25)"
  for (let y = 0; y < Math.min(landslideMask.length, canvasHeight); y++) {
    for (let x = 0; x < Math.min(landslideMask[0]?.length || 0, canvasWidth); x++) {
      if (landslideMask[y][x]) {
        ctx.fillRect(x, y, 1, 1)
      }
    }
  }

  // Draw boulder circles (green)
  ctx.strokeStyle = "#22c55e"
  ctx.lineWidth = 2
  for (const boulder of boulders) {
    ctx.beginPath()
    ctx.arc(boulder.x, boulder.y, boulder.diameter / 2, 0, Math.PI * 2)
    ctx.stroke()

    // Draw ID label
    ctx.fillStyle = "#22c55e"
    ctx.font = "10px monospace"
    ctx.fillText(`#${boulder.id}`, boulder.x + boulder.diameter / 2 + 3, boulder.y - 3)
  }

  return canvas
}

// ── Diagnostic Canvas Renderers ───────────────────────────────────────

function renderGrayscaleCanvas(imageData: ImageData): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = imageData.width
  c.height = imageData.height
  const ctx = c.getContext("2d")!
  ctx.putImageData(imageData, 0, 0)
  return c
}

function renderEdgeMapCanvas(imageData: ImageData, sensitivity: number): HTMLCanvasElement {
  const { magnitude, width, height } = sobelEdgeDetection(imageData)
  const c = document.createElement("canvas")
  c.width = width
  c.height = height
  const ctx = c.getContext("2d")!
  const out = ctx.createImageData(width, height)
  const edgeThreshold = 80 - sensitivity * 40
  for (let i = 0; i < magnitude.length; i++) {
    const v = magnitude[i] > edgeThreshold ? 255 : 0
    out.data[i * 4] = v
    out.data[i * 4 + 1] = magnitude[i] > edgeThreshold ? 255 : Math.min(255, magnitude[i])
    out.data[i * 4 + 2] = v
    out.data[i * 4 + 3] = 255
  }
  ctx.putImageData(out, 0, 0)
  return c
}

function renderLandslideMaskCanvas(mask: boolean[][], width: number, height: number): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = width
  c.height = height
  const ctx = c.getContext("2d")!
  const out = ctx.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      if (mask[y]?.[x]) {
        out.data[idx] = 239
        out.data[idx + 1] = 68
        out.data[idx + 2] = 68
        out.data[idx + 3] = 255
      } else {
        out.data[idx] = 15
        out.data[idx + 1] = 15
        out.data[idx + 2] = 25
        out.data[idx + 3] = 255
      }
    }
  }
  ctx.putImageData(out, 0, 0)
  return c
}

function renderHoughHeatmapCanvas(
  imageData: ImageData,
  sensitivity: number
): HTMLCanvasElement {
  const { magnitude, width, height } = sobelEdgeDetection(imageData)
  const edgeThreshold = 80 - sensitivity * 40

  const edges = new Uint8Array(width * height)
  for (let i = 0; i < magnitude.length; i++) {
    edges[i] = magnitude[i] > edgeThreshold ? 1 : 0
  }

  const minRadius = Math.max(5, Math.round(Math.min(width, height) * 0.015))
  const maxRadius = Math.round(Math.min(width, height) * 0.12)
  const radiusSteps = Math.min(20, maxRadius - minRadius)
  const angleSteps = 36

  // Build a 2D accumulator (collapsed across radii) for heatmap display
  const heatmap = new Float32Array(width * height)
  let heatMax = 0

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!edges[y * width + x]) continue
      for (let ri = 0; ri < radiusSteps; ri++) {
        const r = minRadius + Math.round((ri / radiusSteps) * (maxRadius - minRadius))
        for (let ai = 0; ai < angleSteps; ai++) {
          const angle = (ai / angleSteps) * 2 * Math.PI
          const cx = Math.round(x - r * Math.cos(angle))
          const cy = Math.round(y - r * Math.sin(angle))
          if (cx >= 0 && cx < width && cy >= 0 && cy < height) {
            heatmap[cy * width + cx] += 1
            if (heatmap[cy * width + cx] > heatMax) heatMax = heatmap[cy * width + cx]
          }
        }
      }
    }
  }

  const c = document.createElement("canvas")
  c.width = width
  c.height = height
  const ctx = c.getContext("2d")!
  const out = ctx.createImageData(width, height)
  for (let i = 0; i < heatmap.length; i++) {
    const norm = heatMax > 0 ? heatmap[i] / heatMax : 0
    // Cool-to-hot coloring: black -> blue -> cyan -> yellow -> red
    let r = 0, g = 0, b = 0
    if (norm < 0.25) {
      b = Math.round(norm * 4 * 255)
    } else if (norm < 0.5) {
      b = 255
      g = Math.round((norm - 0.25) * 4 * 255)
    } else if (norm < 0.75) {
      g = 255
      r = Math.round((norm - 0.5) * 4 * 255)
      b = Math.round((0.75 - norm) * 4 * 255)
    } else {
      r = 255
      g = Math.round((1 - norm) * 4 * 255)
    }
    out.data[i * 4] = r
    out.data[i * 4 + 1] = g
    out.data[i * 4 + 2] = b
    out.data[i * 4 + 3] = 255
  }
  ctx.putImageData(out, 0, 0)
  return c
}

function buildDiagnosticSteps(
  imageData: ImageData,
  boulders: Boulder[],
  landslideRegions: LandslideRegion[],
  landslideMask: boolean[][],
  freshness: FreshnessResult,
): DiagnosticStep[] {
  const w = imageData.width
  const h = imageData.height
  const totalPixels = w * h

  // Step 1 diagnostic: check contrast range
  const { data } = imageData
  let pMin = 255, pMax = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i] < pMin) pMin = data[i]
    if (data[i] > pMax) pMax = data[i]
  }
  const contrastRange = pMax - pMin
  const step1Status = contrastRange > 100 ? "pass" : contrastRange > 40 ? "warn" : "fail"

  // Step 2 diagnostic: boulder count sanity
  const step2Status = boulders.length === 0 ? "warn" : boulders.length > 40 ? "warn" : "pass"

  // Step 3 diagnostic: mask coverage
  let maskCount = 0
  for (let y = 0; y < landslideMask.length; y++) {
    for (let x = 0; x < (landslideMask[0]?.length || 0); x++) {
      if (landslideMask[y][x]) maskCount++
    }
  }
  const coverage = maskCount / totalPixels
  const step3Status = coverage === 0 ? "warn" : coverage > 0.6 ? "warn" : "pass"

  // Step 4 diagnostic: freshness score extremes
  const step4Status = freshness.score <= 0.01 || freshness.score >= 0.99 ? "warn" : "pass"

  return [
    {
      name: "Preprocessing",
      description: "Grayscale + contrast normalization",
      status: step1Status,
      detail: step1Status === "pass"
        ? `Good contrast range (${contrastRange.toFixed(0)})`
        : step1Status === "warn"
        ? `Low contrast range (${contrastRange.toFixed(0)}) -- features may be hard to detect`
        : `Very low contrast (${contrastRange.toFixed(0)}) -- image may be too flat`,
    },
    {
      name: "Boulder Detection",
      description: "Sobel edges + Hough circles",
      status: step2Status,
      detail: step2Status === "pass"
        ? `Detected ${boulders.length} boulders -- within normal range`
        : boulders.length === 0
        ? "No boulders found -- try increasing sensitivity"
        : `High count (${boulders.length}) -- possible false positives, reduce sensitivity`,
    },
    {
      name: "Landslide Detection",
      description: "Laplacian texture + connected components",
      status: step3Status,
      detail: step3Status === "pass"
        ? `${landslideRegions.length} zone(s), ${(coverage * 100).toFixed(1)}% coverage -- normal`
        : coverage === 0
        ? "No texture zones found -- image may be too smooth"
        : `${(coverage * 100).toFixed(1)}% coverage -- likely over-sensitive`,
    },
    {
      name: "Freshness Scoring",
      description: "Laplacian variance classification",
      status: step4Status,
      detail: step4Status === "pass"
        ? `Score ${(freshness.score * 100).toFixed(1)}% (${freshness.classification}) -- plausible`
        : `Extreme score (${(freshness.score * 100).toFixed(1)}%) -- verify image quality`,
    },
  ]
}

// ── MAIN ANALYSIS PIPELINE ────────────────────────────────────────────
export async function analyzeImage(
  image: HTMLImageElement,
  sensitivity: number
): Promise<AnalysisResults & { diagnostics: DiagnosticData }> {
  // Step 1: Preprocessing
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")!
  const processedImageData = preprocessImage(canvas, ctx, image)

  // Step 2: Boulder Detection
  const boulders = detectBoulders(processedImageData, sensitivity)

  // Step 3: Landslide Detection
  const { regions: landslideRegions, mask: landslideMask } = detectLandslides(
    processedImageData,
    sensitivity
  )

  // Step 4: Freshness Score
  const freshness = calculateFreshness(processedImageData)

  // Step 5: Statistics
  const stats = calculateStats(boulders, landslideRegions, freshness)

  // Step 6: Visualization
  const annotatedCanvas = createAnnotatedVisualization(
    image,
    boulders,
    landslideMask,
    canvas.width,
    canvas.height
  )

  // Build diagnostic data
  const grayscaleCanvas = renderGrayscaleCanvas(processedImageData)
  const edgeMapCanvas = renderEdgeMapCanvas(processedImageData, sensitivity)
  const landslideMaskCanvas = renderLandslideMaskCanvas(landslideMask, canvas.width, canvas.height)
  const houghHeatmapCanvas = renderHoughHeatmapCanvas(processedImageData, sensitivity)
  const steps = buildDiagnosticSteps(processedImageData, boulders, landslideRegions, landslideMask, freshness)

  const diagnostics: DiagnosticData = {
    grayscaleCanvas,
    edgeMapCanvas,
    landslideMaskCanvas,
    houghHeatmapCanvas,
    steps,
  }

  return {
    boulders,
    landslideRegions,
    landslideMask,
    freshness,
    stats,
    processedImageData,
    annotatedCanvas,
    diagnostics,
  }
}

// ── STEP 7: CSV Export ────────────────────────────────────────────────
export function generateCSV(results: AnalysisResults): string {
  const headers = "Boulder ID,X,Y,Diameter,Classification\n"
  const rows = results.boulders
    .map(
      (b) =>
        `${b.id},${b.x},${b.y},${b.diameter},${results.freshness.classification}`
    )
    .join("\n")

  return headers + rows
}

export function downloadCSV(results: AnalysisResults) {
  const csv = generateCSV(results)
  const blob = new Blob([csv], { type: "text/csv" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = "lunar_analysis.csv"
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadAnnotatedImage(canvas: HTMLCanvasElement) {
  const url = canvas.toDataURL("image/png")
  const a = document.createElement("a")
  a.href = url
  a.download = "lunar_annotated.png"
  a.click()
}

// ── TEST IMAGE GENERATOR ──────────────────────────────────────────────

export function generateTestImage(): { image: HTMLImageElement; groundTruth: TestGroundTruth; promise: Promise<void> } {
  const width = 600
  const height = 400
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")!

  // Gradient background (smooth gray)
  for (let y = 0; y < height; y++) {
    const gray = 60 + Math.round((y / height) * 40)
    ctx.fillStyle = `rgb(${gray},${gray},${gray})`
    ctx.fillRect(0, y, width, 1)
  }

  // Add gentle random noise to background
  const bgData = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < bgData.data.length; i += 4) {
    const noise = Math.round((Math.random() - 0.5) * 10)
    bgData.data[i] = Math.max(0, Math.min(255, bgData.data[i] + noise))
    bgData.data[i + 1] = bgData.data[i]
    bgData.data[i + 2] = bgData.data[i]
  }
  ctx.putImageData(bgData, 0, 0)

  // Ground truth circles (known boulders)
  const gtBoulders = [
    { x: 120, y: 100, radius: 25 },
    { x: 300, y: 80, radius: 18 },
    { x: 450, y: 150, radius: 30 },
    { x: 200, y: 280, radius: 20 },
    { x: 500, y: 300, radius: 22 },
  ]

  // Draw circles with visible edges (lighter fill, dark edge ring)
  for (const b of gtBoulders) {
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
    ctx.fillStyle = `rgb(${110 + Math.round(Math.random() * 20)},${110 + Math.round(Math.random() * 20)},${110 + Math.round(Math.random() * 20)})`
    ctx.fill()

    ctx.beginPath()
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2)
    ctx.strokeStyle = `rgb(${40 + Math.round(Math.random() * 15)},${40 + Math.round(Math.random() * 15)},${40 + Math.round(Math.random() * 15)})`
    ctx.lineWidth = 3
    ctx.stroke()
  }

  // Ground truth landslide zones (rough textured rectangles)
  const gtLandslides = [
    { x: 30, y: 180, width: 100, height: 70 },
    { x: 370, y: 250, width: 80, height: 90 },
  ]

  for (const zone of gtLandslides) {
    const zoneData = ctx.getImageData(zone.x, zone.y, zone.width, zone.height)
    for (let i = 0; i < zoneData.data.length; i += 4) {
      const noise = Math.round((Math.random() - 0.5) * 120)
      const base = 80 + noise
      zoneData.data[i] = Math.max(0, Math.min(255, base))
      zoneData.data[i + 1] = zoneData.data[i]
      zoneData.data[i + 2] = zoneData.data[i]
    }
    ctx.putImageData(zoneData, zone.x, zone.y)
  }

  const dataUrl = canvas.toDataURL("image/png")
  const img = new Image()
  img.crossOrigin = "anonymous"
  const loadPromise = new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error("Failed to load test image"))
  })
  img.src = dataUrl

  return {
    image: img,
    groundTruth: { boulders: gtBoulders, landslideZones: gtLandslides },
    promise: loadPromise,
  }
}

// ── VALIDATION: Compare Results vs Ground Truth ───────────────────────

export function validateAgainstGroundTruth(
  results: AnalysisResults,
  groundTruth: TestGroundTruth
): TestResult {
  const details: TestMatchDetail[] = []
  const matched = new Set<number>()

  // Match detected boulders to ground truth
  for (const gt of groundTruth.boulders) {
    let bestDist = Infinity
    let bestIdx = -1

    for (let i = 0; i < results.boulders.length; i++) {
      if (matched.has(i)) continue
      const b = results.boulders[i]
      const dx = b.x - gt.x
      const dy = b.y - gt.y
      const dist = Math.sqrt(dx * dx + dy * dy)
      const tolerance = gt.radius * 2.5
      if (dist < tolerance && dist < bestDist) {
        bestDist = dist
        bestIdx = i
      }
    }

    if (bestIdx >= 0) {
      matched.add(bestIdx)
      details.push({
        type: "tp",
        label: `GT boulder (r=${gt.radius}) matched detection #${results.boulders[bestIdx].id}`,
        x: gt.x,
        y: gt.y,
      })
    } else {
      details.push({
        type: "missed",
        label: `GT boulder (r=${gt.radius}) at (${gt.x},${gt.y}) -- not detected`,
        x: gt.x,
        y: gt.y,
      })
    }
  }

  // Remaining detections are false positives
  for (let i = 0; i < results.boulders.length; i++) {
    if (!matched.has(i)) {
      const b = results.boulders[i]
      details.push({
        type: "fp",
        label: `Detection #${b.id} at (${b.x},${b.y}) -- no matching ground truth`,
        x: b.x,
        y: b.y,
      })
    }
  }

  const truePositives = details.filter((d) => d.type === "tp").length
  const falsePositives = details.filter((d) => d.type === "fp").length
  const missed = details.filter((d) => d.type === "missed").length
  const boulderAccuracy =
    groundTruth.boulders.length > 0
      ? (truePositives / groundTruth.boulders.length) * 100
      : 0

  // Landslide overlap check
  let totalGtArea = 0
  let overlappingArea = 0
  for (const zone of groundTruth.landslideZones) {
    for (let y = zone.y; y < zone.y + zone.height && y < results.landslideMask.length; y++) {
      for (let x = zone.x; x < zone.x + zone.width && x < (results.landslideMask[0]?.length || 0); x++) {
        totalGtArea++
        if (results.landslideMask[y]?.[x]) overlappingArea++
      }
    }
  }
  const landslideOverlap = totalGtArea > 0 ? (overlappingArea / totalGtArea) * 100 : 0

  return {
    truePositives,
    falsePositives,
    missed,
    boulderAccuracy: Math.round(boulderAccuracy * 10) / 10,
    landslideOverlap: Math.round(landslideOverlap * 10) / 10,
    groundTruth,
    details,
  }
}

// ── VALIDATION WARNINGS ───────────────────────────────────────────────

export function computeValidationWarnings(
  results: AnalysisResults,
  imageWidth: number,
  imageHeight: number
): ValidationWarning[] {
  const warnings: ValidationWarning[] = []
  const { stats, freshness, landslideMask, boulders } = results

  if (stats.totalBoulders > 40) {
    warnings.push({
      level: "warning",
      field: "totalBoulders",
      message: "High false-positive rate likely. Try reducing sensitivity.",
    })
  }

  if (stats.totalBoulders === 0) {
    warnings.push({
      level: "info",
      field: "totalBoulders",
      message: "No features detected. Try increasing sensitivity.",
    })
  }

  if (freshness.score <= 0.01 || freshness.score >= 0.99) {
    warnings.push({
      level: "warning",
      field: "freshness",
      message: "Extreme freshness score -- verify image quality.",
    })
  }

  if (stats.activityScore > 90) {
    warnings.push({
      level: "warning",
      field: "activityScore",
      message: "Unusually high activity. Results may include noise.",
    })
  }

  // Mask coverage
  let maskPixels = 0
  const totalPixels = imageWidth * imageHeight
  for (let y = 0; y < landslideMask.length; y++) {
    for (let x = 0; x < (landslideMask[0]?.length || 0); x++) {
      if (landslideMask[y][x]) maskPixels++
    }
  }
  const coverage = maskPixels / totalPixels

  if (coverage > 0.6) {
    warnings.push({
      level: "error",
      field: "landslideCount",
      message: `Mask covers ${(coverage * 100).toFixed(0)}% of image. Likely over-sensitive.`,
    })
  }

  if (coverage === 0 && stats.landslideCount === 0) {
    warnings.push({
      level: "info",
      field: "landslideCount",
      message: "No texture regions found. Image may be too smooth or sensitivity too low.",
    })
  }

  // Mean diameter sanity check
  const maxDimension = Math.max(imageWidth, imageHeight)
  if (stats.meanDiameter > maxDimension * 0.25) {
    warnings.push({
      level: "error",
      field: "meanDiameter",
      message: "Detected features unreasonably large -- may be image artifacts.",
    })
  }

  return warnings
}

// ── Mission Mode Conversion ───────────────────────────────────────────
export function toMissionMode(stats: AnalysisStats, freshness: FreshnessResult) {
  let riskLevel: "Low" | "Medium" | "High"
  if (stats.activityScore < 30) riskLevel = "Low"
  else if (stats.activityScore < 65) riskLevel = "Medium"
  else riskLevel = "High"

  const stabilityScore = Math.max(0, 100 - stats.activityScore)

  const summary = `Terrain analysis indicates ${riskLevel.toLowerCase()} geological risk. ${stats.totalBoulders} circular features detected with a mean diameter of ${stats.meanDiameter}px. ${stats.landslideCount} high-texture region(s) identified. Surface freshness classified as "${freshness.classification}" (score: ${(freshness.score * 100).toFixed(1)}%). Stability index: ${stabilityScore.toFixed(1)}%.`

  return { riskLevel, stabilityScore, summary }
}
