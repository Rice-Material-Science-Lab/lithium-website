"use client"

import { HexGrid, Layout, Hexagon } from "react-hexgrid"
import { memo, useEffect, useId, useState, useCallback, useRef } from "react"

function DisplayHexGrid({
  data,
  width,
  height,
  onCellClick,
}: {
  data: number[]
  width: number
  height: number
  onCellClick?: (x: number, y: number) => void
}) {
  const [mounted, setMounted] = useState(false)
  const lastInteractedCellRef = useRef<string | null>(null)
  // Two grids can be on screen at once (before / after). A shared clip id
  // would make both lattices use one path.
  const clipId = `lattice-clip-${useId().replace(/:/g, "")}`

  useEffect(() => {
    const handle = requestAnimationFrame(() => setMounted(true))
    
    const handlePointerEnd = () => {
      lastInteractedCellRef.current = null
    }

    window.addEventListener("pointerup", handlePointerEnd)
    window.addEventListener("pointercancel", handlePointerEnd)

    return () => {
      cancelAnimationFrame(handle)
      window.removeEventListener("pointerup", handlePointerEnd)
      window.removeEventListener("pointercancel", handlePointerEnd)
    }
  }, [])

  const handleInteraction = useCallback(
    (latX: number, latY: number) => {
      if (!onCellClick) return
      if (latX >= 0 && latY >= 0) {
        const cellId = `${latX},${latY}`
        
        if (lastInteractedCellRef.current !== cellId) {
          lastInteractedCellRef.current = cellId
          onCellClick(latX, latY)
        }
      }
    },
    [onCellClick]
  )

  // Mouse, touch and pen all go through pointer events on the container, so
  // a click or tap toggles a cell exactly once and a drag paints each cell
  // it passes over once. Per-cell mouse/click handlers would fire on top of
  // these (and after the ref is cleared on release), toggling cells twice.
  const interactAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      const target = document.elementFromPoint(clientX, clientY)
      const cell = target?.closest("[data-lat-x][data-lat-y]")
      if (!cell) return
      const x = Number(cell.getAttribute("data-lat-x"))
      const y = Number(cell.getAttribute("data-lat-y"))
      if (Number.isInteger(x) && Number.isInteger(y)) {
        handleInteraction(x, y)
      }
    },
    [handleInteraction]
  )

  const safeHeight = width > 0 ? Math.min(height, Math.ceil(data.length / width)) : 0
  const hexagons = []

  for (let y = 0; y < safeHeight; y++) {
    if (y % 2 === 1) {
      const x = -1
      const q = x + Math.ceil(y / 2)
      const r = -y
      hexagons.push({ q, r, s: -q - r, value: 3, latX: -1, latY: -1 })
    }

    for (let x = 0; x < width; x++) {
      const index = y * width + x
      if (index < data.length) {
        const q = x + Math.ceil(y / 2)
        const r = -y
        hexagons.push({ q, r, s: -q - r, value: data[index], latX: x, latY: y })
      }
    }

    if (y % 2 === 0) {
      const x = width
      const q = x + Math.ceil(y / 2)
      const r = -y
      hexagons.push({ q, r, s: -q - r, value: 3, latX: -1, latY: -1 })
    }
  }

  const LATTICE_VAR: Record<number, string> = {
    0: "var(--lattice-empty)",
    1: "var(--lattice-free)",
    2: "var(--lattice-deposited)",
    3: "var(--lattice-substrate)",
    4: "var(--lattice-passivated)",
    5: "var(--lattice-carbon)",
  }
  const getColor = (value: number) => LATTICE_VAR[value] ?? "var(--lattice-empty)"


  const hexSize = 10
  const hexWidth = Math.sqrt(3) * hexSize
  const clipX = -0.5 * hexWidth
  const clipY = -(height - 1) * (1.5 * hexSize) - hexSize * 2
  const clipWidth = (width + 0.5) * hexWidth
  const clipHeight = (height - 1) * (1.5 * hexSize) + 2 * hexSize
  const viewBox = `${clipX} ${clipY} ${clipWidth} ${clipHeight}`

  return mounted ? (
    <div
      className="flex h-full grow touch-none items-center select-none"
      role="region"
      aria-label="LKMC simulation hexagonal lattice"
      onDragStart={(e) => e.preventDefault()}
      onPointerDown={
        onCellClick
          ? (e) => {
              if (e.button !== 0) return
              lastInteractedCellRef.current = null
              interactAtPoint(e.clientX, e.clientY)
            }
          : undefined
      }
      onPointerMove={
        onCellClick
          ? (e) => {
              if (e.buttons !== 1 && e.pointerType !== "touch") return
              interactAtPoint(e.clientX, e.clientY)
            }
          : undefined
      }
    >
      <HexGrid width="100%" height="100%" viewBox={viewBox}>
        <defs>
          <clipPath id={clipId}>
            <rect x={clipX} y={clipY} width={clipWidth} height={clipHeight} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <Layout size={{ x: hexSize, y: hexSize }} flat={false} spacing={1} origin={{ x: 0, y: 0 }}>
            {hexagons.map((hex, i) => {
              const interactive = Boolean(onCellClick && hex.latX >= 0 && hex.latY >= 0)
              return (
                <Hexagon
                  key={`${hex.q}-${hex.r}-${i}`}
                  q={hex.q}
                  r={hex.r}
                  s={hex.s}
                  data={{ latX: hex.latX, latY: hex.latY }}
                  cellStyle={{ outline: "none" }}
                  data-lat-x={interactive ? hex.latX : undefined}
                  data-lat-y={interactive ? hex.latY : undefined}
                  style={{
                    fill: getColor(hex.value),
                    stroke: "var(--lattice-grid)",
                    strokeWidth: 0.3,
                    strokeLinejoin: "round",
                    cursor: interactive ? "crosshair" : "default",
                  }}
                />
              )
            })}
          </Layout>
        </g>
      </HexGrid>
    </div>
  ) : (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full w-full items-center justify-center text-sm text-muted-foreground"
    >
      <p>Loading lattice…</p>
    </div>
  )
}

export default memo(DisplayHexGrid)
