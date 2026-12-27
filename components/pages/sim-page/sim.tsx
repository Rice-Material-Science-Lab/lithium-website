"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useState, useEffect, useRef, useMemo, useCallback } from "react"
import DisplayHexGrid from "@/components/pages/sim-page/hex-grid"
import { Input } from "@/components/ui/input"
import {
  Atom,
  Camera,
  Check,
  Columns2,
  HelpCircle,
  Maximize2,
  Minimize2,
  Pause,
  Play,
} from "lucide-react"
import AtomColorKey from "@/components/pages/sim-page/atom-color-key"
import AtomCountsChart from "@/components/pages/sim-page/atom-counts-chart"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../ui/select"
import HelpDialog from "./help-dialog"
import ParamsCard from "./cards/params-card"
import { Slider } from "@/components/ui/slider"
import { CellInfo } from "@/lib/types"
import { Reveal } from "../homepage/layout-primitives"
import { cn } from "@/lib/utils"
import { SnapshotGallery, useSimSnapshots } from "./snapshot-gallery"
import IntercalationPanel, {
  appendHistory,
  intercalationTotals,
  readIntercalationStats,
  supportsIntercalation,
  type IntercalationHistoryPoint,
  type IntercalationStats,
} from "./intercalation-panel"

// Intercalation stats cost O(gap columns x lattice) in the current WASM
// (~5 ms at 60x25, ~190 ms at 200x100), so they are read only while their
// tab is open, and auto-refresh waits at least 10x the last read's cost.
const INTERCALATION_MIN_INTERVAL_MS = 500
const INTERCALATION_SLOW_MS = 100

// Saved lattice frames. 1× shows one frame every 400ms; 4× and 16× are the time-lapse.
const REPLAY_SPEEDS = [1, 4, 16] as const
type ReplaySpeed = (typeof REPLAY_SPEEDS)[number]
const REPLAY_BASE_MS = 400

interface CustomWasmModule {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cwrap<T extends (...args: any[]) => any = (...args: unknown[]) => unknown>(
    ident: string,
    returnType: "string" | "number" | "boolean" | "array" | null,
    argTypes?: ("string" | "number" | "boolean" | "array")[],
    opts?: { async?: boolean }
  ): T

  ccall(
    ident: string,
    returnType: "string" | "number" | "boolean" | "array" | null,
    argTypes: ("string" | "number" | "boolean" | "array")[],
    args: unknown[],
    opts?: { async?: boolean }
  ): unknown

  HEAP8: Int8Array
  HEAPU8: Uint8Array
  HEAP16: Int16Array
  HEAPU16: Uint16Array
  HEAP32: Int32Array
  HEAPU32: Uint32Array
  HEAPF32: Float32Array
  HEAPF64: Float64Array

  _get_lattice(): number
  _get_width(): number
  _get_height(): number
  _malloc(size: number): number
  _free(ptr: number): void
  _run_batch(
    d0Ptr: number,
    TPtr: number,
    e0Ptr: number,
    e1Ptr: number,
    numRuns: number,
    nx: number,
    ny: number,
    stepsPerRun: number,
    baseSeed: number,
    nuF: number,
    nuD: number,
    nuP: number
  ): void
  _get_batch_json(): number
  _init_simulation(): void
  _run_steps(steps: number): void
  _get_step(): number
  _get_time(): number
  _cleanup_simulation(): void
  _force_update_frontend(): void
  _get_wall_time(): number
  _update_simulation_params(): void

  _get_stats_json(): number
  _get_stats_json_len(): number
  // Added in lithium-kmc PR #78; optional so a cached pre-#78 build still types.
  _get_intercalation_json?(): number
  _get_intercalation_json_len?(): number
  _set_stats_interval(interval: number): void
  _get_stats_interval(): number
  _get_terminated(): number
  _mark_carbon(x: number, y: number): void
  _unmark_carbon(x: number, y: number): void
  _finalize_carbon_placement(): void
  _pause(): void
  _play(): void
  _stop(): void
  _get_cell_coordination(x: number, y: number): number
  _get_snapshot_count(): number
  _get_snapshot_step(idx: number): number
  _get_snapshot_lattice(idx: number): number
}

function copySnapshotLattice(
  mod: CustomWasmModule,
  buffer: ArrayBuffer,
  idx: number,
  cells: number
): number[] | null {
  const ptr = mod._get_snapshot_lattice(idx)
  if (!ptr || cells < 1) return null
  return Array.from(new Int8Array(buffer, ptr, cells))
}

function generateStartingLattice(w: number, h: number) {
  const arr = []

  for (let i = 0; i < w; i++) {
    arr.push(3)
  }

  for (let i = 0; i < (h - 1) * w; i++) {
    arr.push(0)
  }

  return arr
}

const CARBON_VALUE = 5

function applyCarbonOverlay(
  base: number[],
  w: number,
  carbonSites: Set<string>
) {
  const out = base.slice()
  for (const key of carbonSites.keys()) {
    const [x, y] = key.split(",").map(Number)
    // Guard x/y individually: a key from a wider grid (x >= w) would
    // otherwise wrap into the next row and warp the preview.
    if (x < 0 || x >= w || y < 0) continue
    const idx = y * w + x
    if (idx < out.length) {
      out[idx] = CARBON_VALUE
    }
  }
  return out
}

// Fixed graphite lattice for an nx*ny grid. Columns are straight lines of
// the hex lattice that start on the substrate every other x (one empty
// lattice line between neighbours), `height` atoms long, capped so the top
// two rows stay free for drops.
//   60 deg: nearest-neighbour direction -> a continuous, perfectly straight
//           chain of touching atoms leaning right.
//   30 deg: second-neighbour direction -> a straight line whose atoms sit
//           one lattice step apart (they share neighbours but not an edge).
//   90 deg: one lattice column per stack (same x on every row; it zigzags
//           by half a cell on screen because of the odd-r offset). This is
//           the only layout that leaves whole empty columns between the
//           stacks, which is what the intercalation stats count as gaps.
// Odd rows are shifted half a cell right (odd-r layout, same as the C++).
export type GraphiteAngle = "60" | "30" | "90"
export type GraphiteSpec = { height: number; angle: GraphiteAngle }

// Carbon bond merged in lithium-website PR 59. Column height is the page
// default that PR left in place. The 0.30 eV gallery barrier is the engine
// default in lithium-kmc PR 83; this page cannot set it.
const DEFAULT_CARBON_ENERGY = -0.35
const DEFAULT_GRAPHITE_HEIGHT = 15

function graphiteKeys(nx: number, ny: number, spec: GraphiteSpec): string[] {
  const h = Math.min(Math.max(1, Math.floor(spec.height)), Math.max(1, ny - 3))
  const extra = spec.angle === "30" ? 1 : 0
  const starts: number[] = []
  for (let x = 0; x < nx; x += 2) starts.push(x)
  // Periodic x: keep the one-line gap across the wrap seam too.
  if (starts.length > 1 && nx - starts[starts.length - 1] <= 1) starts.pop()
  const keys = new Set<string>()
  for (const x0 of starts) {
    let x = x0
    for (let y = 1; y <= h; y++) {
      keys.add(`${((x % nx) + nx) % nx},${y}`)
      // up-right neighbour (+1 cell for 30 deg); 90 deg stays in its column
      if (spec.angle !== "90") x += (y & 1 ? 1 : 0) + extra
    }
  }
  return [...keys]
}

type CarbonSnapshot = {
  sites: Set<string>
  graphite: Set<string>
  spec: GraphiteSpec | null
}

// Re-fit stored carbon to a (possibly different) grid size: hand-drawn
// sites are clipped to the grid, and the graphite lattice is regenerated
// for the new width/height instead of reusing old coordinates.
function fitCarbonToGrid(
  sites: Set<string>,
  graphite: Set<string>,
  spec: GraphiteSpec | null,
  nx: number,
  ny: number
): { sites: Set<string>; graphite: Set<string> } {
  const out = new Set<string>()
  for (const key of sites) {
    if (graphite.has(key)) continue
    const [x, y] = key.split(",").map(Number)
    if (x >= 0 && x < nx && y >= 1 && y < ny) out.add(key)
  }
  const g = new Set<string>(spec === null ? [] : graphiteKeys(nx, ny, spec))
  for (const key of g) out.add(key)
  return { sites: out, graphite: g }
}

export default function SimPageClientView() {
  const [isLiveMode, setIsLiveMode] = useState(false)

  const [wasmModule, setWasmModule] = useState<CustomWasmModule | null>(null)
  const [wasmError, setWasmError] = useState<string | null>(null)
  const [batchError, setBatchError] = useState<string | null>(null)

  const [gridDimensions, setGridDimensions] = useState<[number, number]>([
    60, 25,
  ])
  const [stepsRan, setStepsRan] = useState(0)
  const [runTime, setRunTime] = useState(0)
  const [width, setWidth] = useState(String(gridDimensions[0]))
  const [height, setHeight] = useState(String(gridDimensions[1]))

  const [simState, setSimState] = useState<number[]>(
    generateStartingLattice(...gridDimensions)
  )
  const [hasRunOnce, setHasRunOnce] = useState(false)
  const [simTerminated, setSimTerminated] = useState(false)
  const [drawingCarbon, setDrawingCarbon] = useState(false)
  const [carbonSites, setCarbonSites] = useState<Set<string>>(new Set())
  const [carbonUndoStack, setCarbonUndoStack] = useState<CarbonSnapshot[]>([])
  // Cells that belong to the graphite lattice, and the column height it was
  // built with (null = no lattice). Lets the lattice be rebuilt for a new
  // grid size instead of keeping stale coordinates.
  const [graphiteSites, setGraphiteSites] = useState<Set<string>>(new Set())
  const [graphiteSpec, setGraphiteSpec] = useState<GraphiteSpec | null>(null)
  const CARBON_SPECIES_COLORS = ["var(--lattice-carbon)"]
  const [carbonEnergy, setCarbonEnergy] = useState(DEFAULT_CARBON_ENERGY)
  const [selectedCell, setSelectedCell] = useState<CellInfo | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const fullscreenRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(
        fullscreenRef.current !== null &&
          document.fullscreenElement === fullscreenRef.current
      )
    }
    document.addEventListener("fullscreenchange", handleFullscreenChange)
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }, [])

  const toggleFullscreen = () => {
    const el = fullscreenRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document
        .exitFullscreen()
        .catch((e) => console.error("Failed to exit fullscreen:", e))
    } else {
      el.requestFullscreen().catch((e) =>
        console.error("Failed to enter fullscreen:", e)
      )
    }
  }

  const CELL_STATE_LABELS: Record<number, string> = {
    0: "Empty",
    1: "Free",
    2: "Deposited",
    3: "Substrate",
    4: "Passivated",
    5: "Carbon",
  }

  // Carbon as it applies to the grid currently shown. Before the first run
  // it's re-fitted to the Width/Height inputs (non-destructively, so typing
  // an intermediate size doesn't throw away drawn sites).
  const effectiveCarbon = useMemo(
    () =>
      hasRunOnce
        ? { sites: carbonSites, graphite: graphiteSites }
        : fitCarbonToGrid(
            carbonSites,
            graphiteSites,
            graphiteSpec,
            gridDimensions[0],
            gridDimensions[1]
          ),
    [
      hasRunOnce,
      carbonSites,
      graphiteSites,
      graphiteSpec,
      gridDimensions,
    ]
  )

  // Live preview: before the first run, reflect drawn carbon sites
  // directly on the displayed grid so users can see what they're placing.
  useEffect(() => {
    if (hasRunOnce) return

    function setDefaultSimState() {
      setSimState(
        applyCarbonOverlay(
          generateStartingLattice(...gridDimensions),
          gridDimensions[0],
          effectiveCarbon.sites
        )
      )
    }

    setDefaultSimState()
  }, [effectiveCarbon, gridDimensions, hasRunOnce])

  // Keep the displayed lattice in sync with the Width/Height inputs
  // before the first run, so carbon can be drawn at the correct size
  // without needing to press Run first (drawing happens on the grid as
  // currently sized, not the size that would result from a future run).
  useEffect(() => {
    if (hasRunOnce) return
    const nx = Math.max(1, Number(width) || 0)
    const ny = Math.max(1, Number(height) || 0)
    if (nx === gridDimensions[0] && ny === gridDimensions[1]) return
    ;(() => setGridDimensions([nx, ny]))()
  }, [width, height, hasRunOnce, gridDimensions])

  const [temp, setTemp] = useState(300)
  const [dropRate, setDropRate] = useState(1000)
  const [bondedEnergy, setBondedEnergy] = useState(-0.28)
  const [atomSubstrate, setAtomSubstrate] = useState(-0.5)
  const [freeAttFreq, setFreeAttFreq] = useState(5000000000)
  const [depAttFreq, setDepAttFreq] = useState(5000000000)
  // Flat passivation rate for exposed DEPOSITED atoms (no barrier).
  const [passAttFreq, setPassAttFreq] = useState(1000)
  const [stepsToRun, setStepsToRun] = useState("1000000")
  const [updateInterval, setUpdateInterval] = useState("10000")
  const [seed, setSeed] = useState("") // blank = random each run

  const [statsData, setStatsData] = useState<
    {
      deposited: number
      empty: number
      fill: number
      free: number
      passivated: number
      step: number
      substrate: number
      time: number
      total_rate: number
      nu_p_used: number
    }[]
  >([])

  const STORAGE_KEY = "lkmc-sim-params-v5"

  // Restore saved params on mount (grid size is stored separately).
  useEffect(() => {
    function restoreLocalStorageParams() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return
        const saved = JSON.parse(raw)

        const clamp = (val: number, min: number, max: number) =>
          Math.min(max, Math.max(min, val))

        if (typeof saved.temp === "number") setTemp(clamp(saved.temp, 100, 600))
        if (typeof saved.dropRate === "number")
          setDropRate(clamp(saved.dropRate, 1, 200000))
        if (typeof saved.bondedEnergy === "number")
          setBondedEnergy(clamp(saved.bondedEnergy, -2.0, 0))
        if (typeof saved.atomSubstrate === "number")
          setAtomSubstrate(clamp(saved.atomSubstrate, -2.0, 0))
        if (typeof saved.freeAttFreq === "number")
          setFreeAttFreq(clamp(saved.freeAttFreq, 1e8, 1e10))
        if (typeof saved.depAttFreq === "number")
          setDepAttFreq(clamp(saved.depAttFreq, 1e8, 1e10))
        if (typeof saved.passAttFreq === "number")
          setPassAttFreq(clamp(saved.passAttFreq, 0, 1e6))
        if (typeof saved.carbonEnergy === "number")
          setCarbonEnergy(clamp(saved.carbonEnergy, -2.0, 0))
        if (typeof saved.stepsToRun === "string")
          setStepsToRun(saved.stepsToRun)
        if (typeof saved.updateInterval === "string")
          setUpdateInterval(saved.updateInterval)
        if (typeof saved.seed === "string") setSeed(saved.seed)
      } catch (e) {
        console.error("Failed to restore saved parameters:", e)
      }
    }

    restoreLocalStorageParams()
  }, [])

  // Persist params whenever they change.
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          temp,
          dropRate,
          bondedEnergy,
          atomSubstrate,
          freeAttFreq,
          depAttFreq,
          passAttFreq,
          carbonEnergy,
          stepsToRun,
          updateInterval,
          seed,
        })
      )
    } catch (e) {
      console.error("Failed to save parameters:", e)
    }
  }, [
    temp,
    dropRate,
    bondedEnergy,
    atomSubstrate,
    freeAttFreq,
    depAttFreq,
    passAttFreq,
    carbonEnergy,
    stepsToRun,
    updateInterval,
    seed,
  ])

  const animFrameRef = useRef<number | null>(null)
  const remainingStepsRef = useRef(0)
  const batchSizeRef = useRef(10000)
  const prevCarbonSitesRef = useRef<Set<string>>(new Set())
  const isPausedRef = useRef(false)
  const tickFnRef = useRef<(() => void) | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [wasStopped, setWasStopped] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [historyMode, setHistoryMode] = useState(false)
  const [snapshotCount, setSnapshotCount] = useState(0)
  const [snapshotIndex, setSnapshotIndex] = useState(0)
  const [snapshotStep, setSnapshotStep] = useState(0)
  const [replaying, setReplaying] = useState(false)
  const [replaySpeed, setReplaySpeed] = useState<ReplaySpeed>(1)
  const [compareOn, setCompareOn] = useState(false)
  const [beforeLattice, setBeforeLattice] = useState<number[] | null>(null)
  const [beforeStep, setBeforeStep] = useState(0)
  const latestLiveStateRef = useRef<number[]>([])
  const historyModeRef = useRef(false)
  const snapshotCountRef = useRef(0)
  const snapshotIndexRef = useRef(0)
  // Before / after keeps the run's first saved frame beside the live one.
  const compareOnRef = useRef(false)
  const beforeReadyRef = useRef(false)
  const [intercalation, setIntercalation] = useState<IntercalationStats | null>(
    null
  )
  const [intercalationSlow, setIntercalationSlow] = useState(false)
  const [intercalationHistory, setIntercalationHistory] = useState<
    IntercalationHistoryPoint[]
  >([])
  const activeTabRef = useRef("atom-counts")
  const intercalationTimingRef = useRef({ at: -Infinity, cost: 0 })

  useEffect(() => {
    historyModeRef.current = historyMode
  }, [historyMode])

  const gridContainerRef = useRef<HTMLDivElement | null>(null)
  const gridContentRef = useRef<HTMLDivElement | null>(null)

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function getWasmBuffer(mod: any): ArrayBuffer | null {
    if (mod?.HEAP8?.buffer && mod.HEAP8.buffer.byteLength > 0) {
      return mod.HEAP8.buffer
    }
    if (mod?.wasmMemory?.buffer && mod.wasmMemory.buffer.byteLength > 0) {
      return mod.wasmMemory.buffer
    }
    if (mod?.buffer instanceof ArrayBuffer && mod.buffer.byteLength > 0) {
      return mod.buffer
    }
    if (mod?.asm?.memory?.buffer) {
      return mod.asm.memory.buffer
    }
    return null
  }

  useEffect(() => {
    let active = true

    const initWasm = async () => {
      try {
        // Timestamp-bust in dev; use the build-time content hash in prod so
        // browsers cache lkmc-wasm.{js,wasm} until their bytes change.
        const isDev = process.env.NODE_ENV !== "production"
        const WASM_VERSION = process.env.LKMC_WASM_VERSION
        const scriptUrl = isDev
          ? `/lkmc-wasm.js?v=${Date.now()}`
          : `/lkmc-wasm.js?v=${WASM_VERSION}`
        const wasmGlueCode = await import(
          /* @vite-ignore */ /* webpackIgnore: true */ scriptUrl
        )

        const moduleFactory =
          wasmGlueCode.default || wasmGlueCode.Module || wasmGlueCode

        if (typeof moduleFactory === "function" && active) {
          // Also bust the .wasm fetch URL, since glue JS requests it separately.
          const wasmCacheBust = Date.now()
          const initializedModule = await moduleFactory({
            locateFile: (path: string) => {
              if (path.endsWith(".wasm")) {
                return isDev
                  ? `/${path}?v=${wasmCacheBust}`
                  : `/${path}?v=${WASM_VERSION}`
              }
              return path
            },
          })
          if (active) {
            console.log(
              "WASM module (re)initialized at",
              new Date().toISOString()
            )
            setWasmModule(initializedModule)

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ;(window as any).updateSimulation = (step: number) => {
              if (!active) return
              try {
                const latticePointer = initializedModule._get_lattice()
                const width = initializedModule._get_width()
                const height = initializedModule._get_height()
                const statsJsonPointer = initializedModule._get_stats_json()

                if (
                  !latticePointer ||
                  !statsJsonPointer ||
                  width === 0 ||
                  height === 0
                ) {
                  console.error(
                    "Simulation not initialized or returned null pointer."
                  )
                  return
                }

                const buffer = getWasmBuffer(initializedModule)
                if (!buffer) {
                  console.error("WebAssembly Memory buffer is not available.")
                  return
                }

                // Use the exact string length so we never read past the heap inside C++.
                const jsonByteLength = initializedModule._get_stats_json_len()
                const safeLength = Math.max(
                  0,
                  Math.min(jsonByteLength, buffer.byteLength - statsJsonPointer)
                )

                let statsData: ReturnType<typeof JSON.parse> = []

                try {
                  const jsonStringBytes = new Uint8Array(
                    buffer,
                    statsJsonPointer,
                    safeLength
                  )
                  const decodedJsonString = new TextDecoder("utf-8").decode(
                    jsonStringBytes
                  )
                  statsData = JSON.parse(decodedJsonString)
                } catch (e) {
                  // A malformed stats frame (e.g. a transient nan/inf
                  // value during simulation jamming) is recoverable --
                  // we already fall back to the empty statsData default
                  // above, so this doesn't need to surface as a
                  // dev-overlay-triggering error, just a quiet warning.
                  console.warn(
                    "Skipped malformed stats frame from WASM memory:",
                    e
                  )
                }

                const totalElements = width * height
                const memoryView = new Int8Array(
                  buffer,
                  latticePointer,
                  totalElements
                )
                const snapshotData = Array.from(memoryView)

                setStepsRan(step)
                setRunTime(initializedModule._get_wall_time())
                latestLiveStateRef.current = snapshotData
                const savedFrames = initializedModule._get_snapshot_count()
                snapshotCountRef.current = savedFrames
                setSnapshotCount(savedFrames)
                if (
                  compareOnRef.current &&
                  !beforeReadyRef.current &&
                  savedFrames > 0
                ) {
                  const first = copySnapshotLattice(
                    initializedModule,
                    buffer,
                    0,
                    totalElements
                  )
                  if (first) {
                    beforeReadyRef.current = true
                    setBeforeLattice(first)
                    setBeforeStep(initializedModule._get_snapshot_step(0))
                  }
                }
                if (!historyModeRef.current) {
                  setSimState(snapshotData)
                }

                setStatsData(statsData)
                if (statsData.length > 0) {
                  const row = statsData[statsData.length - 1]
                  console.log(
                    `step=${row.step} time=${row.time} empty=${row.empty} free=${row.free} deposited=${row.deposited} passivated=${row.passivated} nu_p_used=${row.nu_p_used}`
                  )
                }

                // Intercalation history: computed in JS from the lattice copy
                // above (O(nx*ny), sub-millisecond), so it is recorded every
                // frame whether or not the tab is open.
                const totals = intercalationTotals(snapshotData, width, height)
                if (totals.gaps > 0) {
                  setIntercalationHistory((prev) =>
                    appendHistory(prev, {
                      step,
                      time: initializedModule._get_time(),
                      intercalated: totals.intercalated,
                      plating: totals.plating,
                    })
                  )
                }

                // Last on purpose: building the intercalation JSON can grow
                // the WASM heap and detach `buffer`, so every read of
                // `buffer` above must already be done.
                if (activeTabRef.current === "intercalation") {
                  const startedAt = performance.now()
                  const last = intercalationTimingRef.current
                  if (
                    startedAt - last.at >=
                    Math.max(INTERCALATION_MIN_INTERVAL_MS, last.cost * 10)
                  ) {
                    const stats = readIntercalationStats(
                      initializedModule,
                      () => getWasmBuffer(initializedModule)
                    )
                    const cost = performance.now() - startedAt
                    intercalationTimingRef.current = {
                      at: performance.now(),
                      cost,
                    }
                    setIntercalationSlow(cost > INTERCALATION_SLOW_MS)
                    setIntercalation(stats)
                    // Same frame, same lattice: the JS totals behind the
                    // history must agree with the WASM. A mismatch means
                    // lithium-kmc changed the Stage 5 rules.
                    if (
                      stats &&
                      (stats.intercalated_total !== totals.intercalated ||
                        stats.plating_total !== totals.plating ||
                        stats.gap_columns.length !== totals.gaps)
                    ) {
                      console.warn(
                        "Intercalation history disagrees with get_intercalation_json; update intercalationTotals()",
                        { wasm: stats, js: totals }
                      )
                    }
                  }
                }
              } catch (e) {
                console.error("updateSimulation callback failed:", e)
              }
            }

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ;(window as any).onSimulationTerminated = () => {
              if (!active) return
              setSimTerminated((already) => {
                if (!already) {
                  alert(
                    "Simulation jammed: every entry column is full and no further event is possible. Adjust parameters and press Run to restart."
                  )
                }
                return true
              })
              if (animFrameRef.current) {
                cancelAnimationFrame(animFrameRef.current)
                animFrameRef.current = null
              }
            }
          }
        } else if (!moduleFactory) {
          console.error("The default export from lkmc-wasm.js is undefined.")
          if (active) setWasmError("The simulator engine could not be initialized. Reload the page to try again.")
        }
      } catch (err) {
        console.error("Failed to natively import WebAssembly glue code:", err)
        if (active) setWasmError("Could not load the simulator engine. Check your connection and reload the page.")
      }
    }

    initWasm()

    return () => {
      active = false
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).onSimUpdate
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).updateSimulation
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).onSimulationTerminated
    }
  }, [])

  const handleStartSim = (dimensions?: [number, number]) => {
    if (!wasmModule) return

    // cancel current sim
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
    }

    // fallback dimensions
    const [nx, ny] = dimensions ?? gridDimensions
    // Parse here (point of use) rather than on every keystroke, so the
    // input field can hold an in-progress string like "" or "01" while
    // typing without fighting the controlled-input cursor.
    const stepsToRunNum = Math.max(1, Number(stepsToRun) || 0)
    const updateIntervalNum = Math.max(1, Number(updateInterval) || 1)

    const trimmedSeed = seed.trim()
    const randomSeed =
      trimmedSeed !== "" && !Number.isNaN(Number(trimmedSeed))
        ? Math.floor(Number(trimmedSeed))
        : Math.floor(Math.random() * 1000000)

    wasmModule.ccall(
      "set_params",
      null,
      [
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
      ],
      [
        nx, // width
        ny, // height
        dropRate, // d0
        temp, // T
        bondedEnergy, // e0
        atomSubstrate, // e1
        freeAttFreq, // nu_f
        depAttFreq, // nu_d
        passAttFreq, // nu_p
        carbonEnergy, // carbon_energy
        randomSeed, // seed
      ]
    )

    setHasRunOnce(true)
    setWasStopped(false)
    setSimTerminated(false)
    setIsRunning(true)
    setIsPaused(false)
    isPausedRef.current = false
    setHistoryMode(false)
    historyModeRef.current = false
    setReplaying(false)
    snapshotCountRef.current = 0
    snapshotIndexRef.current = 0
    setSnapshotCount(0)
    setSnapshotIndex(0)
    setSnapshotStep(0)
    beforeReadyRef.current = false
    setBeforeLattice(null)
    setBeforeStep(0)
    setSimState(generateStartingLattice(nx, ny))

    wasmModule._init_simulation()

    // Apply user-drawn carbon (graphite anode) sites, then rebuild the
    // rate table once for all of them together.

    // Re-fit carbon to this run's grid size (clip drawn sites, rebuild the
    // graphite lattice for the new width/height), commit it, then place it.
    const fitted = fitCarbonToGrid(
      carbonSites,
      graphiteSites,
      graphiteSpec,
      nx,
      ny
    )
    setCarbonSites(fitted.sites)
    setGraphiteSites(fitted.graphite)
    prevCarbonSitesRef.current = fitted.sites
    for (const key of fitted.sites) {
      const [cx, cy] = key.split(",").map(Number)
      wasmModule._mark_carbon(cx, cy)
    }
    wasmModule._finalize_carbon_placement()

    // Keep the stats-recording cadence (used by the chart) in sync with
    // the visual refresh cadence below, so a transient state like FREE
    // is just as likely to show up on the graph as on the lattice.
    batchSizeRef.current = updateIntervalNum
    wasmModule._set_stats_interval(batchSizeRef.current)

    remainingStepsRef.current = stepsToRunNum

    function tick() {
      if (!wasmModule || remainingStepsRef.current <= 0) return

      // While paused, stop rescheduling; Resume restarts the loop.
      if (isPausedRef.current) return

      if (wasmModule._get_terminated()) {
        remainingStepsRef.current = 0
        setSimTerminated(true)
        setIsRunning(false)
        return
      }

      // Read live so Update Frequency changes apply mid-run.
      const batchSize = Math.max(1, batchSizeRef.current)

      if (remainingStepsRef.current >= batchSize) {
        wasmModule._run_steps(batchSize)
        remainingStepsRef.current -= batchSize
      } else {
        wasmModule._run_steps(remainingStepsRef.current)
        remainingStepsRef.current = 0
        wasmModule._force_update_frontend()
        setIsRunning(false)
      }

      animFrameRef.current = requestAnimationFrame(tick)
    }

    tickFnRef.current = tick
    tick()
  }

  const handleStopSim = () => {
    if (!wasmModule) return
    if (
      stepsRan > 0 &&
      !window.confirm(
        "Stop the simulation? Progress will be discarded and you'll need to press Run to start over."
      )
    ) {
      return
    }
    wasmModule._stop()
    setWasStopped(true)
    isPausedRef.current = false
    setIsPaused(false)
    setIsRunning(false)
    remainingStepsRef.current = 0
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    wasmModule._force_update_frontend()
  }

  const handlePauseSim = () => {
    if (!wasmModule) return
    isPausedRef.current = true
    setIsPaused(true)
    wasmModule._pause() // keeps backend playback_state_ in sync
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
  }

  const handleResumeSim = () => {
    if (!wasmModule) return
    isPausedRef.current = false
    setIsPaused(false)
    wasmModule._play()
    tickFnRef.current?.()
  }

  useEffect(() => {
    const handlePauseSim = () => {
      if (!wasmModule) return
      isPausedRef.current = true
      setIsPaused(true)
      wasmModule._pause() // keeps backend playback_state_ in sync
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current)
        animFrameRef.current = null
      }
    }

    const handleResumeSim = () => {
      if (!wasmModule) return
      isPausedRef.current = false
      setIsPaused(false)
      wasmModule._play()
      tickFnRef.current?.()
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.code !== "Space") return
      // A control that already handled Space (e.g. a select option) owns it.
      if (e.defaultPrevented) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      const role = target?.getAttribute("role")
      if (
        target?.closest(
          '[role="listbox"], [role="option"], [role="combobox"], [role="menu"], [role="menuitem"], [role="checkbox"]'
        ) ||
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "BUTTON" ||
        tag === "SELECT" ||
        tag === "A" ||
        target?.isContentEditable ||
        role === "switch" ||
        role === "tab" ||
        role === "radio" ||
        role === "slider"
      ) {
        return
      }
      if (!isRunning && !isPaused) return
      e.preventDefault()
      if (isPaused) {
        handleResumeSim()
      } else {
        handlePauseSim()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isRunning, isPaused, wasmModule])

  // Carbon exactly as it applies to the visible grid, used as the base for
  // any edit (so edits always act on what the user actually sees).
  const currentCarbon = (): { sites: Set<string>; graphite: Set<string> } =>
    effectiveCarbon

  const pushCarbonUndo = () =>
    setCarbonUndoStack((stack) =>
      [
        ...stack,
        {
          sites: new Set(carbonSites),
          graphite: new Set(graphiteSites),
          spec: graphiteSpec,
        },
      ].slice(-100)
    )

  // Running sim without Live Mode: push carbon edits straight to the sim.
  // (With Live Mode on, the carbon-sync effect below does this.)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const pushCarbonDiffToSim = (before: Set<string>, after: Set<string>) => {
    if (!wasmModule || !hasRunOnce || isLiveMode) return
    let changed = false
    for (const key of after) {
      if (!before.has(key)) {
        const [x, y] = key.split(",").map(Number)
        wasmModule._mark_carbon(x, y)
        changed = true
      }
    }
    for (const key of before) {
      if (!after.has(key)) {
        const [x, y] = key.split(",").map(Number)
        wasmModule._unmark_carbon(x, y)
        changed = true
      }
    }
    if (changed) {
      wasmModule._finalize_carbon_placement()
      wasmModule._force_update_frontend()
    }
  }

  const toggleCarbonSite = (x: number, y: number) => {
    // Ensure substrate not turned to carbon
    const index = y * gridDimensions[0] + x
    if (simState[index] === 3) return

    const base = currentCarbon()
    const key = `${x},${y}`
    const next = new Set<string>(base.sites)
    const nextGraphite = new Set<string>(base.graphite)
    if (next.has(key)) {
      next.delete(key)
      nextGraphite.delete(key)
    } else {
      next.add(key)
    }
    pushCarbonUndo()
    setCarbonSites(next)
    setGraphiteSites(nextGraphite)
  }

  const undoCarbonSite = () => {
    if (carbonUndoStack.length === 0) return
    const prev = carbonUndoStack[carbonUndoStack.length - 1]
    setCarbonSites(prev.sites)
    setGraphiteSites(prev.graphite)
    setGraphiteSpec(prev.spec)
    setCarbonUndoStack((stack) => stack.slice(0, -1))
  }

  // Placing or clearing the graphite lattice defines the starting
  // condition of a run, so it resets the simulation: all atoms, steps and
  // stats are wiped and the lattice shows the new carbon layout. Press Run
  // to start a fresh simulation on it.
  const resetSimulation = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    remainingStepsRef.current = 0
    isPausedRef.current = false
    wasmModule?._stop()
    setIsRunning(false)
    setIsPaused(false)
    setWasStopped(false)
    setSimTerminated(false)
    setHistoryMode(false)
    historyModeRef.current = false
    setReplaying(false)
    snapshotCountRef.current = 0
    snapshotIndexRef.current = 0
    setSnapshotCount(0)
    setSnapshotIndex(0)
    setSnapshotStep(0)
    setStatsData([])
    setIntercalation(null)
    setIntercalationHistory([])
    intercalationTimingRef.current = { at: -Infinity, cost: 0 }
    setStepsRan(0)
    setRunTime(0)
    setSelectedCell(null)
    setHasRunOnce(false)
  }

  // On-demand read (tab opened, Refresh pressed). Not throttled: the user
  // asked for it.
  const refreshIntercalation = () => {
    if (!wasmModule || !hasRunOnce) return
    const startedAt = performance.now()
    const stats = readIntercalationStats(wasmModule, () =>
      getWasmBuffer(wasmModule)
    )
    const cost = performance.now() - startedAt
    intercalationTimingRef.current = { at: performance.now(), cost }
    setIntercalationSlow(cost > INTERCALATION_SLOW_MS)
    setIntercalation(stats)
  }

  // Returns false if the user cancels the reset.
  const confirmReset = (action: string) => {
    if (!hasRunOnce) return true
    if (
      stepsRan > 0 &&
      !window.confirm(
        `${action} resets the simulation: current atoms and progress are cleared. Continue?`
      )
    ) {
      return false
    }
    resetSimulation()
    return true
  }

  const clearCarbon = () => {
    const before = currentCarbon().sites
    if (before.size === 0) return
    if (!confirmReset("Clearing the carbon")) return
    pushCarbonUndo()
    setCarbonSites(new Set<string>())
    setGraphiteSites(new Set<string>())
    setGraphiteSpec(null)
  }

  const [graphiteHeight, setGraphiteHeight] = useState(
    String(DEFAULT_GRAPHITE_HEIGHT)
  )
  const [graphiteAngle, setGraphiteAngle] = useState<GraphiteAngle>("60")

  // Fixed graphite lattice of straight columns (see graphiteKeys). Replaces
  // any previous lattice (hand-drawn cells are kept) and resets the sim, so
  // the lattice always takes priority over whatever atoms were there.
  // Returns false when a running simulation is left in place.
  const placeGraphiteLattice = (spec: GraphiteSpec) => {
    if (!confirmReset("Drawing the graphite lattice")) return false
    const [nx, ny] = gridDimensions
    const fitted: GraphiteSpec = {
      height: Math.max(1, Math.floor(spec.height) || DEFAULT_GRAPHITE_HEIGHT),
      angle: spec.angle,
    }
    const base = currentCarbon()
    const next = new Set<string>(base.sites)
    for (const key of base.graphite) next.delete(key)
    const nextGraphite = new Set<string>(graphiteKeys(nx, ny, fitted))
    for (const key of nextGraphite) next.add(key)

    pushCarbonUndo()
    setCarbonSites(next)
    setGraphiteSites(nextGraphite)
    setGraphiteSpec(fitted)
    setGraphiteHeight(String(fitted.height))
    setGraphiteAngle(fitted.angle)
    return true
  }

  const addGraphiteLattice = () => {
    placeGraphiteLattice({
      height: Math.max(
        1,
        Math.floor(Number(graphiteHeight) || DEFAULT_GRAPHITE_HEIGHT)
      ),
      angle: graphiteAngle,
    })
  }

  // Continue the current run for N more steps (after it finished or while
  // paused). Not available after Stop, a reset, or a jam.
  const [continueSteps, setContinueSteps] = useState("100000")
  const canContinue =
    !!wasmModule &&
    hasRunOnce &&
    !simTerminated &&
    !wasStopped &&
    stepsRan > 0 &&
    (!isRunning || isPaused)
  const continueSim = () => {
    if (!wasmModule || !tickFnRef.current || !canContinue) return
    const n = Math.max(1, Math.floor(Number(continueSteps) || 0))
    remainingStepsRef.current += n
    isPausedRef.current = false
    setIsPaused(false)
    setIsRunning(true)
    wasmModule._play()
    tickFnRef.current()
  }

  const inspectCell = (x: number, y: number) => {
    if (!wasmModule || !hasRunOnce) return
    const idx = y * gridDimensions[0] + x
    const state = simState[idx] ?? -1
    const coordination = wasmModule._get_cell_coordination(x, y)
    setSelectedCell({ x, y, state, coordination })
  }

  const loadSnapshot = useCallback(
    (idx: number, opts?: { keepReplay?: boolean }) => {
      if (!wasmModule) return
      const count = snapshotCountRef.current
      if (count < 1) return
      const clampedIdx = Math.max(0, Math.min(idx, count - 1))
      const ptr = wasmModule._get_snapshot_lattice(clampedIdx)
      if (!ptr) return

      const buffer = getWasmBuffer(wasmModule)
      if (!buffer) return

      const [nx, ny] = gridDimensions
      const view = new Int8Array(buffer, ptr, nx * ny)
      setSimState(Array.from(view))
      snapshotIndexRef.current = clampedIdx
      setSnapshotIndex(clampedIdx)
      setSnapshotStep(wasmModule._get_snapshot_step(clampedIdx))
      historyModeRef.current = true
      setHistoryMode(true)
      if (!opts?.keepReplay) setReplaying(false)
    },
    [gridDimensions, wasmModule]
  )

  // Walk saved frames. This does not pause or resume the simulation itself.
  useEffect(() => {
    if (!replaying) return
    const id = window.setInterval(() => {
      const count = snapshotCountRef.current
      const index = snapshotIndexRef.current
      if (count < 2 || index >= count - 1) {
        setReplaying(false)
        return
      }
      loadSnapshot(index + 1, { keepReplay: true })
    }, Math.round(REPLAY_BASE_MS / replaySpeed))
    return () => window.clearInterval(id)
  }, [loadSnapshot, replaying, replaySpeed])

  const toggleReplay = () => {
    if (replaying) {
      setReplaying(false)
      return
    }
    if (!wasmModule || snapshotCountRef.current < 2) return
    loadSnapshot(0, { keepReplay: true })
    setReplaying(true)
  }

  const toggleCompare = () => {
    const next = !compareOn
    compareOnRef.current = next
    setCompareOn(next)
    if (!next || !wasmModule || beforeReadyRef.current) return
    const buffer = getWasmBuffer(wasmModule)
    if (!buffer) return
    const nx = wasmModule._get_width()
    const ny = wasmModule._get_height()
    const first = copySnapshotLattice(wasmModule, buffer, 0, nx * ny)
    if (!first) return
    beforeReadyRef.current = true
    setBeforeLattice(first)
    setBeforeStep(wasmModule._get_snapshot_step(0))
  }

  const returnToLive = () => {
    setReplaying(false)
    historyModeRef.current = false
    setHistoryMode(false)
    setSimState(latestLiveStateRef.current)
  }

  const downloadCSV = (filename: string, rows: string[]) => {
    const blob = new Blob([rows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = filename
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportStatsCSV = () => {
    if (statsData.length === 0) return
    const header =
      "step,time,empty,free,deposited,passivated,substrate,fill,total_rate,nu_p_used"
    const rows = statsData.map(
      (r) =>
        `${r.step},${r.time},${r.empty},${r.free},${r.deposited},${r.passivated},${r.substrate},${r.fill},${r.total_rate},${r.nu_p_used}`
    )
    downloadCSV(`lkmc-stats-step${stepsRan}.csv`, [header, ...rows])
  }
  const exportIntercalationCSV = () => {
    if (intercalationHistory.length === 0) return
    const rows = intercalationHistory.map(
      (r) => `${r.step},${r.time},${r.intercalated},${r.plating}`
    )
    downloadCSV(`lkmc-intercalation-step${stepsRan}.csv`, [
      "step,time,intercalated,plating",
      ...rows,
    ])
  }
  const exportLatticeCSV = () => {
    const [nx, ny] = gridDimensions
    if (simState.length === 0) return
    const rows: string[] = []
    for (let y = 0; y < ny; y++) {
      rows.push(simState.slice(y * nx, (y + 1) * nx).join(","))
    }
    downloadCSV(`lkmc-lattice-step${stepsRan}.csv`, rows)
  }

  const [batchParam, setBatchParam] = useState<"temp" | "dropRate">("temp")
  const [batchMin, setBatchMin] = useState("250")
  const [batchMax, setBatchMax] = useState("400")
  const [batchCount, setBatchCount] = useState("5")
  const [batchSteps, setBatchSteps] = useState("200000")
  const [batchResults, setBatchResults] = useState<Record<string, number>[]>([])
  const [batchRunning, setBatchRunning] = useState(false)
  const [batchProgress, setBatchProgress] = useState({ done: 0, total: 0 })
  const [helpOpen, setHelpOpen] = useState(false)

  // Saved snapshots for the gallery tab (kept in this browser only).
  const {
    snapshots,
    add: addSnapshot,
    remove: removeSnapshot,
    rename: renameSnapshot,
    storageFull,
  } = useSimSnapshots()
  const [justSaved, setJustSaved] = useState(false)

  const saveSnapshot = () => {
    const [nx, ny] = gridDimensions
    if (simState.length !== nx * ny) return
    addSnapshot({
      width: nx,
      height: ny,
      cells: simState.map((v) => Math.max(0, Math.min(5, v))).join(""),
      step: historyMode ? snapshotStep : stepsRan,
      time: runTime,
      params: {
        temp,
        dropRate,
        bondedEnergy,
        atomSubstrate,
        freeAttFreq,
        depAttFreq,
        passAttFreq,
        carbonEnergy,
        carbonSites: effectiveCarbon.sites.size,
      },
    })
    setJustSaved(true)
    window.setTimeout(() => setJustSaved(false), 1600)
  }

  const runBatch = () => {
    if (!wasmModule) return
    const count = Number(batchCount)
    const min = Number(batchMin)
    const max = Number(batchMax)
    const stepsPerRun = Number(batchSteps)
    if (!Number.isFinite(min) || !Number.isFinite(max) || min > max) {
      setBatchError("Enter valid numbers with Min less than or equal to Max.")
      return
    }
    if (!Number.isInteger(count) || count < 1) {
      setBatchError("Runs must be a whole number of at least 1.")
      return
    }
    if (!Number.isInteger(stepsPerRun) || stepsPerRun < 1) {
      setBatchError("Steps per run must be a whole number of at least 1.")
      return
    }
    setBatchError(null)
    const [nx, ny] = gridDimensions

    const d0Arr = new Float64Array(count)
    const TArr = new Float64Array(count)
    const e0Arr = new Float64Array(count)
    const e1Arr = new Float64Array(count)

    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0 : i / (count - 1)
      const value = min + t * (max - min)
      d0Arr[i] = batchParam === "dropRate" ? value : dropRate
      TArr[i] = batchParam === "temp" ? value : temp
      e0Arr[i] = bondedEnergy
      e1Arr[i] = atomSubstrate
    }

    const bytesPerArr = count * 8
    const d0Ptr = wasmModule._malloc(bytesPerArr)
    const TPtr = wasmModule._malloc(bytesPerArr)
    const e0Ptr = wasmModule._malloc(bytesPerArr)
    const e1Ptr = wasmModule._malloc(bytesPerArr)

    wasmModule.HEAPF64.set(d0Arr, d0Ptr / 8)
    wasmModule.HEAPF64.set(TArr, TPtr / 8)
    wasmModule.HEAPF64.set(e0Arr, e0Ptr / 8)
    wasmModule.HEAPF64.set(e1Arr, e1Ptr / 8)

    setBatchRunning(true)
    setBatchProgress({ done: 0, total: count })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(window as any).onBatchRunProgress = (done: number, total: number) => {
      setBatchProgress({ done, total })
    }

    // Yield one frame so the "Running..." state paints before the
    // synchronous, blocking batch loop starts.
    requestAnimationFrame(() => {
      wasmModule._run_batch(
        d0Ptr,
        TPtr,
        e0Ptr,
        e1Ptr,
        count,
        nx,
        ny,
        stepsPerRun,
        Math.floor(Math.random() * 1000000),
        freeAttFreq,
        depAttFreq,
        passAttFreq
      )

      wasmModule._free(d0Ptr)
      wasmModule._free(TPtr)
      wasmModule._free(e0Ptr)
      wasmModule._free(e1Ptr)

      const jsonStr = wasmModule.ccall("get_batch_json", "string", [], [])
      let results: Record<string, number>[] = []
      try {
        results = JSON.parse(jsonStr as string)
      } catch (e) {
        console.error("Failed to parse batch results:", e)
        setBatchError("The simulator returned unreadable batch results. Try running fewer steps.")
      }

      setBatchResults(results)
      setBatchRunning(false)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      delete (window as any).onBatchRunProgress
    })
  }

  const exportBatchCSV = () => {
    if (batchResults.length === 0) return
    const header =
      "index,d0,T,e0,e1,steps_run,final_step,final_time,fill_pct,passivated,terminated,wall_time"
    const rows = batchResults.map(
      (r) =>
        `${r.index},${r.d0},${r.T},${r.e0},${r.e1},${r.steps_run},${r.final_step},${r.final_time},${r.fill_pct},${r.passivated},${r.terminated},${r.wall_time}`
    )
    downloadCSV("lkmc-batch-results.csv", [header, ...rows])
  }

  const PRESETS: Record<
    string,
    {
      temp: number
      dropRate: number
      bondedEnergy: number
      atomSubstrate: number
      freeAttFreq: number
      depAttFreq: number
      passAttFreq: number
    }
  > = {
    "Dense growth": {
      temp: 350,
      dropRate: 50000,
      bondedEnergy: -0.6,
      atomSubstrate: -0.8,
      freeAttFreq: 8e9,
      depAttFreq: 8e9,
      // Total passivation sums across exposed atoms, so keep this low.
      passAttFreq: 80,
    },
    "Sparse / dendritic": {
      temp: 200,
      dropRate: 500,
      bondedEnergy: -0.15,
      atomSubstrate: -0.3,
      freeAttFreq: 2e9,
      depAttFreq: 2e9,
      passAttFreq: 80,
    },
    "SEI-heavy": {
      temp: 300,
      dropRate: 2000,
      bondedEnergy: -0.28,
      atomSubstrate: -0.5,
      freeAttFreq: 5e9,
      depAttFreq: 5e9,
      // Intentionally elevated so this preset clearly demonstrates SEI growth.
      passAttFreq: 50000,
    },
    // Drop rate tuned for visible plating outside 90-degree carbon galleries.
    "Graphite plating": {
      temp: 300,
      dropRate: 10000,
      bondedEnergy: -0.28,
      atomSubstrate: -0.5,
      freeAttFreq: 5e9,
      depAttFreq: 5e9,
      passAttFreq: 1000,
    },
  }

  const applyPreset = (name: string) => {
    const preset = PRESETS[name]
    if (!preset) return
    if (
      name === "Graphite plating" &&
      !placeGraphiteLattice({
        height: DEFAULT_GRAPHITE_HEIGHT,
        angle: "90",
      })
    ) {
      return
    }
    setTemp(preset.temp)
    setDropRate(preset.dropRate)
    setBondedEnergy(preset.bondedEnergy)
    setAtomSubstrate(preset.atomSubstrate)
    setFreeAttFreq(preset.freeAttFreq)
    setDepAttFreq(preset.depAttFreq)
    setPassAttFreq(preset.passAttFreq)
    if (name === "Graphite plating") {
      setCarbonEnergy(DEFAULT_CARBON_ENERGY)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const nx = Math.max(1, Number(width) || 0)
    const ny = Math.max(1, Number(height) || 0)
    const newDimensions: [number, number] = [nx, ny]
    setGridDimensions(newDimensions)

    handleStartSim(newDimensions)
  }

  useEffect(() => {
    if (!wasmModule || !isLiveMode) return

    wasmModule.ccall(
      "update_simulation_params",
      null,
      [
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
        "number",
      ],
      [
        dropRate,
        temp,
        freeAttFreq,
        depAttFreq,
        passAttFreq,
        bondedEnergy,
        atomSubstrate,
        carbonEnergy,
      ]
    )
  }, [
    isLiveMode,
    dropRate,
    temp,
    freeAttFreq,
    depAttFreq,
    passAttFreq,
    bondedEnergy,
    atomSubstrate,
    carbonEnergy,
    wasmModule,
  ])

  // Update Frequency: live-adjust the stats/visual batch cadence.
  useEffect(() => {
    if (!wasmModule || !isLiveMode) return
    const updateIntervalNum = Math.max(1, Number(updateInterval) || 1)
    batchSizeRef.current = updateIntervalNum
    wasmModule._set_stats_interval(updateIntervalNum)
  }, [isLiveMode, updateInterval, wasmModule])

  // Steps: live-adjust how many more steps the current run will execute,
  // treating a live edit as "steps remaining from now" rather than
  // "total steps for this run" (the latter has no meaning mid-run).
  useEffect(() => {
    if (!wasmModule || !isLiveMode || !hasRunOnce) return
    const stepsToRunNum = Math.max(1, Number(stepsToRun) || 0)
    remainingStepsRef.current = stepsToRunNum
  }, [isLiveMode, stepsToRun, hasRunOnce, wasmModule])

  // Carbon sites: push added/removed sites to the running sim and rebuild
  // rates once, instead of requiring a full restart to see new anode sites.
  useEffect(() => {
    if (!wasmModule || !isLiveMode || !hasRunOnce) {
      prevCarbonSitesRef.current = carbonSites
      return
    }

    const prev = prevCarbonSitesRef.current
    let changed = false

    for (const key of carbonSites) {
      if (!prev.has(key)) {
        const [cx, cy] = key.split(",").map(Number)
        wasmModule._mark_carbon(cx, cy)
        changed = true
      }
    }

    for (const key of prev) {
      if (!carbonSites.has(key)) {
        const [cx, cy] = key.split(",").map(Number)
        wasmModule._unmark_carbon(cx, cy)
        changed = true
      }
    }

    if (changed) {
      wasmModule._finalize_carbon_placement()
    }

    prevCarbonSitesRef.current = carbonSites
  }, [carbonSites, isLiveMode, hasRunOnce, wasmModule])

  return (
    <>
      <main
        id="main-content"
        className="relative flex h-dvh w-full flex-col overflow-x-hidden overflow-y-auto lg:overflow-hidden"
      >
        <div className="relative z-10 flex h-auto w-full flex-col p-3 pt-28 sm:p-5 sm:pt-32 lg:h-full lg:overflow-hidden lg:px-5 lg:pt-24 lg:pb-5">
          <div className="flex shrink-0 items-center gap-3 px-4 pb-2 lg:pr-20">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand">
              <Atom aria-hidden="true" className="h-5 w-5 text-brand-foreground" />
            </div>
            <div className="flex-1">
              <h1 className="text-lg font-bold text-brand sm:text-2xl">
                LKMC Electrodeposition Simulator
              </h1>
              <p className="text-xs text-muted-foreground">
                Lattice Kinetic Monte Carlo &middot; 2D Electrodeposition
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5 rounded-xl"
              onClick={() => setHelpOpen(true)}
            >
              <HelpCircle aria-hidden="true" size={15} />
              How to use
            </Button>
          </div>
          {wasmError && (
            <div
              role="alert"
              className="mx-4 mb-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-sm text-foreground"
            >
              <span>{wasmError}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-xl"
                onClick={() => window.location.reload()}
              >
                Reload page
              </Button>
            </div>
          )}
          <div className="flex min-h-0 flex-1 flex-col gap-4 p-2 sm:p-4 lg:flex-row">
            <Reveal className="order-2 w-full lg:order-1 lg:w-[30%]">
              <ParamsCard
                handleSubmit={handleSubmit}
                isLiveMode={isLiveMode}
                setIsLiveMode={setIsLiveMode}
                width={width}
                setWidth={setWidth}
                height={height}
                setHeight={setHeight}
                drawingCarbon={drawingCarbon}
                setDrawingCarbon={setDrawingCarbon}
                carbonEnergy={carbonEnergy}
                setCarbonEnergy={setCarbonEnergy}
                carbonSites={effectiveCarbon.sites}
                carbonUndoStack={carbonUndoStack}
                clearCarbon={clearCarbon}
                setCarbonSites={setCarbonSites}
                undoCarbonSite={undoCarbonSite}
                graphiteHeight={graphiteHeight}
                setGraphiteHeight={setGraphiteHeight}
                graphiteAngle={graphiteAngle}
                setGraphiteAngle={setGraphiteAngle}
                continueSteps={continueSteps}
                setContinueSteps={setContinueSteps}
                continueSim={continueSim}
                canContinue={canContinue}
                addGraphiteLattice={addGraphiteLattice}
                temp={temp}
                setTemp={setTemp}
                dropRate={dropRate}
                setDropRate={setDropRate}
                stepsToRun={stepsToRun}
                setStepsToRun={setStepsToRun}
                updateInterval={updateInterval}
                setUpdateInterval={setUpdateInterval}
                seed={seed}
                setSeed={setSeed}
                bondedEnergy={bondedEnergy}
                setBondedEnergy={setBondedEnergy}
                atomSubstrate={atomSubstrate}
                setAtomSubstrate={setAtomSubstrate}
                freeAttFreq={freeAttFreq}
                setFreeAttFreq={setFreeAttFreq}
                depAttFreq={depAttFreq}
                setDepAttFreq={setDepAttFreq}
                passAttFreq={passAttFreq}
                setPassAttFreq={setPassAttFreq}
                presetNames={Object.keys(PRESETS)}
                applyPreset={applyPreset}
                wasmModule={wasmModule}
                isPaused={isPaused}
                handleResumeSim={handleResumeSim}
                handlePauseSim={handlePauseSim}
                isRunning={isRunning}
                handleStopSim={handleStopSim}
              />
            </Reveal>

            <div className="order-1 flex min-h-0 flex-1 flex-col gap-4 lg:order-2">
              <Reveal className="flex h-[68svh] min-h-100 flex-1 lg:min-h-0" delay={0.1}>
                <Card
                  ref={fullscreenRef}
                  className={cn(
                    "flex min-h-0 flex-1 flex-col items-center justify-between gap-0 rounded-2xl border p-4",
                    isFullscreen && "rounded-none border-0 bg-background p-6"
                  )}
                >
                  <div className="flex min-h-0 w-full grow flex-col justify-between gap-2 sm:flex-row">
                    <div className="flex grow flex-col">
                      <div className="flex h-full w-full flex-1 gap-4">
                        <div className="flex h-full flex-1 grow flex-col items-center">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5 rounded-full border border-border px-3 py-1">
                              <span
                                aria-hidden="true"
                                className={
                                  "h-2 w-2 rounded-full " +
                                  (simTerminated
                                    ? "bg-destructive"
                                    : isPaused
                                      ? "bg-warning"
                                      : isRunning
                                        ? "bg-success motion-safe:animate-pulse"
                                        : "bg-muted-foreground")
                                }
                              />
                              <span className="text-xs font-medium text-muted-foreground">
                                {simTerminated
                                  ? "Jammed"
                                  : isPaused
                                    ? "Paused"
                                    : isRunning
                                      ? "Running"
                                      : "Stopped"}
                              </span>
                            </div>
                            <h3 className="text-center text-sm font-medium text-muted-foreground tabular-nums">
                              After {stepsRan.toLocaleString()} steps and{" "}
                              {runTime.toFixed(2)} seconds
                            </h3>

                            {selectedCell && (
                              <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 font-mono text-xs text-foreground tabular-nums">
                                ({selectedCell.x}, {selectedCell.y}):{" "}
                                {CELL_STATE_LABELS[selectedCell.state] ??
                                  "Unknown"}
                                {selectedCell.coordination >= 0
                                  ? ` · coord ${selectedCell.coordination}`
                                  : ""}
                              </span>
                            )}
                          </div>

                          <div
                            ref={gridContainerRef}
                            className={cn(
                              "relative flex min-h-0 w-full flex-1 grow overflow-hidden",
                              compareOn
                                ? "flex-col gap-2 sm:flex-row sm:gap-3"
                                : "items-center justify-center"
                            )}
                            style={
                              {
                                touchAction: "manipulation",
                                WebkitUserSelect: "none",
                                userSelect: "none",
                                // Chrome/Firefox try to start a native HTML5
                                // drag gesture on mousedown over SVG content,
                                // which swallows the click before it reaches
                                // the hexagon's onClick. Safari doesn't do
                                // this, so this is a no-op there.
                                WebkitUserDrag: "none",
                              } as React.CSSProperties
                            }
                            draggable={false}
                            onDragStart={(e) => e.preventDefault()}
                            onPointerDown={(e) => e.preventDefault()}
                          >
                            {compareOn && (
                              <div className="flex min-h-0 min-w-0 flex-1 flex-col">
                                <p className="shrink-0 pb-1 text-center text-xs font-medium text-muted-foreground">
                                  Before · step {beforeStep.toLocaleString()}
                                </p>
                                <div className="min-h-0 flex-1">
                                  {beforeLattice ? (
                                    <DisplayHexGrid
                                      width={gridDimensions[0]}
                                      height={gridDimensions[1]}
                                      data={beforeLattice}
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center px-4 text-center text-xs text-muted-foreground">
                                      Waiting for the first saved frame
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            <div
                              className={cn(
                                "relative min-h-0 min-w-0",
                                compareOn ? "flex flex-1 flex-col" : "h-full w-full"
                              )}
                            >
                              {compareOn && (
                                <p className="shrink-0 pb-1 text-center text-xs font-medium text-muted-foreground">
                                  {historyMode
                                    ? `After · step ${snapshotStep.toLocaleString()}`
                                    : "After · live"}
                                </p>
                              )}
                              <div
                                ref={gridContentRef}
                                className={cn(
                                  "min-h-0 w-full",
                                  compareOn ? "flex-1" : "h-full grow"
                                )}
                              >
                                <DisplayHexGrid
                                  width={gridDimensions[0]}
                                  height={gridDimensions[1]}
                                  data={simState}
                                  onCellClick={
                                    historyMode
                                      ? undefined
                                      : drawingCarbon
                                        ? (x: number, y: number) =>
                                            toggleCarbonSite(x, y)
                                        : (x: number, y: number) =>
                                            inspectCell(x, y)
                                  }
                                />
                              </div>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className={cn(
                                  "absolute bottom-0 left-0 z-10 gap-1.5 rounded-xl bg-card/90 backdrop-blur",
                                  justSaved && "border-success text-success"
                                )}
                                onClick={() => saveSnapshot()}
                                disabled={!hasRunOnce}
                                title={
                                  hasRunOnce
                                    ? "Save this lattice to your snapshot gallery"
                                    : "Run the simulation first"
                                }
                              >
                                {justSaved ? (
                                  <Check aria-hidden="true" />
                                ) : (
                                  <Camera aria-hidden="true" />
                                )}
                                {justSaved ? "Saved" : "Save snapshot"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                className="absolute right-0 bottom-0 z-10 rounded-xl bg-card/90 backdrop-blur"
                                onClick={() => toggleFullscreen()}
                                aria-label={
                                  isFullscreen
                                    ? "Exit fullscreen"
                                    : "Enter fullscreen"
                                }
                                title={
                                  isFullscreen
                                    ? "Exit fullscreen (Esc)"
                                    : "Fullscreen"
                                }
                              >
                                {isFullscreen ? (
                                  <Minimize2 aria-hidden="true" />
                                ) : (
                                  <Maximize2 aria-hidden="true" />
                                )}
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <AtomColorKey isFullscreen={isFullscreen} carbonSpeciesColors={CARBON_SPECIES_COLORS} />
                  </div>
                  <div className="mt-2 flex w-full shrink-0 flex-wrap items-center gap-2">
                    <div
                      className={cn(
                        "flex min-w-0 flex-1 flex-wrap items-center gap-2",
                        snapshotCount < 2 && "opacity-50"
                      )}
                    >
                      <Button
                        type="button"
                        variant={replaying ? "default" : "outline"}
                        size="sm"
                        className="rounded-xl"
                        onClick={toggleReplay}
                        disabled={snapshotCount < 2}
                        aria-label={replaying ? "Pause replay" : "Replay growth"}
                        title={
                          replaying
                            ? "Pause replay"
                            : "Replay saved frames from the start"
                        }
                      >
                        {replaying ? (
                          <Pause aria-hidden="true" />
                        ) : (
                          <Play aria-hidden="true" />
                        )}
                        {replaying ? "Pause" : "Replay"}
                      </Button>
                      <div
                        className="flex items-center gap-1"
                        role="group"
                        aria-label="Time-lapse speed"
                      >
                        {REPLAY_SPEEDS.map((speed) => (
                          <Button
                            key={speed}
                            type="button"
                            variant={replaySpeed === speed ? "default" : "outline"}
                            size="xs"
                            className="rounded-lg px-2"
                            disabled={snapshotCount < 2}
                            aria-pressed={replaySpeed === speed}
                            onClick={() => setReplaySpeed(speed)}
                          >
                            {speed}×
                          </Button>
                        ))}
                      </div>
                      <Slider
                        min={0}
                        max={Math.max(0, snapshotCount - 1)}
                        disabled={snapshotCount < 2}
                        value={[
                          historyMode
                            ? snapshotIndex
                            : Math.max(0, snapshotCount - 1),
                        ]}
                        onValueChange={(values) => loadSnapshot(values[0])}
                        aria-label="Dendrite growth timeline"
                        className="min-w-32 flex-1"
                      />
                      <span className="text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                        {historyMode
                          ? `frame ${snapshotIndex + 1}/${snapshotCount} · step ${snapshotStep.toLocaleString()}`
                          : "live"}
                      </span>
                      {historyMode && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl text-brand"
                          onClick={returnToLive}
                        >
                          Back to Live
                        </Button>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant={compareOn ? "default" : "outline"}
                      size="sm"
                      className="shrink-0 gap-1.5 rounded-xl"
                      aria-pressed={compareOn}
                      disabled={!compareOn && !(snapshotCount > 1)}
                      onClick={toggleCompare}
                      title={
                        compareOn || snapshotCount > 1
                          ? "Show this run's first saved frame next to the current one"
                          : "Run the simulation until it has saved more than one frame"
                      }
                    >
                      <Columns2 aria-hidden="true" className="h-4 w-4" />
                      Before / after
                    </Button>
                  </div>
                </Card>
              </Reveal>
              <Reveal className="flex h-[52svh] min-h-80 flex-1 lg:min-h-0" delay={0.2}>
                <Card className="flex min-h-0 flex-1 flex-col rounded-2xl p-4">
                  <Tabs
                    defaultValue="atom-counts"
                    className="flex h-full min-h-0 w-full flex-col"
                    onValueChange={(value) => {
                      activeTabRef.current = value
                      if (value === "intercalation") refreshIntercalation()
                    }}
                  >
                    <TabsList className="max-w-full justify-start overflow-x-auto overflow-y-hidden">
                      <TabsTrigger value="atom-counts">Atom Counts</TabsTrigger>
                      <TabsTrigger value="intercalation">
                        Intercalation
                      </TabsTrigger>
                      <TabsTrigger value="batch-run">Batch Run</TabsTrigger>
                      <TabsTrigger value="snapshots" className="gap-1.5">
                        Snapshots
                        {snapshots.length > 0 && (
                          <span className="rounded-full bg-brand/15 px-1.5 text-[11px] font-semibold text-brand tabular-nums">
                            {snapshots.length}
                          </span>
                        )}
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value="atom-counts"
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <div className="min-h-0 flex-1">
                        <AtomCountsChart data={statsData} />
                      </div>

                      <div className="mt-3 flex shrink-0 flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          onClick={exportStatsCSV}
                          disabled={statsData.length === 0}
                        >
                          Export Stats CSV
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-xl"
                          onClick={exportLatticeCSV}
                          disabled={simState.length === 0}
                        >
                          Export Lattice CSV
                        </Button>
                      </div>
                    </TabsContent>
                    <TabsContent
                      value="intercalation"
                      className="flex min-h-0 flex-1 flex-col pb-2"
                    >
                      <IntercalationPanel
                        stats={intercalation}
                        supported={supportsIntercalation(wasmModule)}
                        hasRun={hasRunOnce}
                        slow={intercalationSlow}
                        onRefresh={refreshIntercalation}
                        history={intercalationHistory}
                        onExportHistory={exportIntercalationCSV}
                      />
                    </TabsContent>
                    <TabsContent
                      value="batch-run"
                      className="flex min-h-0 flex-1 flex-col overflow-y-auto pb-2"
                    >
                      <div className="mb-3 flex shrink-0 items-center justify-between">
                        <h3 className="text-lg font-semibold">Batch Run</h3>
                      </div>
                      <div className="flex flex-wrap items-end gap-2">
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="batch-param-select" className="text-xs">
                            Sweep parameter
                          </Label>
                          <Select
                            value={batchParam}
                            onValueChange={(value) =>
                              setBatchParam(value as "temp" | "dropRate")
                            }
                          >
                            <SelectTrigger
                              id="batch-param-select"
                              className="rounded-xl px-2 py-1 text-sm"
                            >
                              <SelectValue placeholder="Parameter" />
                            </SelectTrigger>

                            <SelectContent>
                              <SelectItem value="temp">Temperature</SelectItem>
                              <SelectItem value="dropRate">
                                Drop Rate
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="batch-min-input" className="text-xs">
                            Min
                          </Label>
                          <Input
                            id="batch-min-input"
                            className="w-24 rounded-xl"
                            type="number"
                            value={batchMin}
                            onChange={(e) => setBatchMin(e.target.value)}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="batch-max-input" className="text-xs">
                            Max
                          </Label>
                          <Input
                            id="batch-max-input"
                            className="w-24 rounded-xl"
                            type="number"
                            value={batchMax}
                            onChange={(e) => setBatchMax(e.target.value)}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="batch-count-input" className="text-xs">
                            Runs
                          </Label>
                          <Input
                            id="batch-count-input"
                            className="w-20 rounded-xl"
                            type="number"
                            min={1}
                            value={batchCount}
                            onChange={(e) => setBatchCount(e.target.value)}
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <Label htmlFor="batch-steps-input" className="text-xs">
                            Steps / run
                          </Label>
                          <Input
                            id="batch-steps-input"
                            className="w-28 rounded-xl"
                            type="number"
                            min={1}
                            value={batchSteps}
                            onChange={(e) => setBatchSteps(e.target.value)}
                          />
                        </div>
                        <Button
                          type="button"
                          className="rounded-xl bg-brand-strong text-primary-foreground hover:bg-brand-strong/90"
                          onClick={runBatch}
                          disabled={!wasmModule || batchRunning}
                        >
                          {batchRunning
                            ? `Running ${batchProgress.done}/${batchProgress.total}...`
                            : "Run Batch"}
                        </Button>
                        {batchResults.length > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            className="rounded-xl"
                            onClick={exportBatchCSV}
                          >
                            Export CSV
                          </Button>
                        )}
                      </div>
                      {batchError && (
                        <p
                          role="alert"
                          className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-foreground"
                        >
                          {batchError}
                        </p>
                      )}
                      {batchResults.length === 0 && !batchRunning && !batchError && (
                        <p className="mt-4 text-sm text-muted-foreground">
                          No batch results yet. Choose a sweep range and press Run
                          Batch to compare multiple independent runs.
                        </p>
                      )}
                      {batchResults.length > 0 && (
                        <div
                          tabIndex={0}
                          role="region"
                          aria-label="Batch run results"
                          className="mt-3 max-h-48 shrink-0 overflow-auto rounded-xl border border-border"
                        >
                          <table className="w-full text-xs tabular-nums">
                            <caption className="sr-only">
                              Batch simulation sweep results
                            </caption>
                            <thead className="sticky top-0 bg-muted text-foreground">
                            </thead>
                            <tbody>
                              {batchResults.map((r) => (
                                <tr
                                  key={r.index}
                                  className="border-t border-border hover:bg-brand/8"
                                >
                                  <td className="px-2 py-1.5">{r.index}</td>
                                  <td className="px-2 py-1.5">{r.T}</td>
                                  <td className="px-2 py-1.5">{r.d0}</td>
                                  <td className="px-2 py-1.5">
                                    {r.fill_pct?.toFixed(1)}
                                  </td>
                                  <td className="px-2 py-1.5">{r.passivated}</td>
                                  <td className="px-2 py-1.5">
                                    {r.terminated ? "yes" : "no"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </TabsContent>
                    <TabsContent
                      value="snapshots"
                      className="flex min-h-0 flex-1 flex-col"
                    >
                      <SnapshotGallery
                        snapshots={snapshots}
                        onRemove={removeSnapshot}
                        onRename={renameSnapshot}
                        storageFull={storageFull}
                      />
                    </TabsContent>
                  </Tabs>
                </Card>
              </Reveal>
            </div>
          </div>
        </div>
      </main>

      <HelpDialog helpOpen={helpOpen} setHelpOpen={setHelpOpen} />
    </>
  )
}
