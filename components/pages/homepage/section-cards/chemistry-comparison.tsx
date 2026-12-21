"use client"

import { cn } from "@/lib/utils"
import { useState, type ReactNode } from "react"
import { Panel } from "../layout-primitives"

type Risk = "Very high" | "Intermediate" | "Moderate" | "Very low"

const riskStyles: Record<Risk, string> = {
  "Very high":
    "border-destructive/40 bg-destructive/10 text-destructive dark:bg-destructive/20",
  Intermediate:
    "border-caution/40 bg-caution/10 text-caution dark:bg-caution/20",
  Moderate:
    "border-warning/40 bg-warning/10 text-warning dark:bg-warning/20",
  "Very low":
    "border-success/40 bg-success/10 text-success dark:bg-success/20",
}

type Anode = {
  material: string
  risk: Risk
  energy: { value: string; note: string }
  thermal: { value: string; note: string }
  cycles: { value: string; note: string }
  why: string
  usedIn: string
}

const anodes: Anode[] = [
  {
    material: "Lithium metal",
    risk: "Very high",
    energy: { value: "~350–500 Wh/kg", note: "Prototype cells; highest possible" },
    thermal: { value: "Low", note: "Very reactive, melts at ~180\u00a0°C" },
    cycles: { value: "~100–500", note: "Still in development" },
    why: "Nothing holds the lithium, so it plates bare metal onto bare metal every charge.",
    usedIn: "Next-generation and solid-state research cells",
  },
  {
    material: "Graphite",
    risk: "Intermediate",
    energy: { value: "~200–300 Wh/kg", note: "Today's standard" },
    thermal: { value: "Moderate", note: "Its protective surface film breaks down when overheated" },
    cycles: { value: "~1,000–3,000", note: "Depends on the cathode" },
    why: "Stores lithium very close to the voltage where lithium metal plates out.",
    usedIn: "Most phones, laptops, and EVs today",
  },
  {
    material: "Silicon",
    risk: "Moderate",
    energy: { value: "~300–400+ Wh/kg", note: "About 10× graphite's capacity" },
    thermal: { value: "Moderate", note: "Similar to graphite" },
    cycles: { value: "~500–1,000", note: "More silicon means fewer cycles" },
    why: "Swells up to ~3× as it charges; the cracking makes deposition uneven.",
    usedIn: "Blended into graphite in some newer phones and EVs",
  },
  {
    material: "Lithium titanate (LTO)",
    risk: "Very low",
    energy: { value: "~60–100 Wh/kg", note: "Lowest of the four" },
    thermal: { value: "Very high", note: "Highly resistant to thermal runaway" },
    cycles: { value: "~5,000–20,000+", note: "Barely changes size as it charges" },
    why: "Works at a voltage far above where lithium metal can form.",
    usedIn: "Electric buses, grid storage, very fast-charging systems",
  },
]

const rows: { label: string; render: (a: Anode) => ReactNode }[] = [
  {
    label: "Dendrite growth risk",
    render: (a) => (
      <span
        className={cn(
          "inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
          riskStyles[a.risk]
        )}
      >
        {a.risk}
      </span>
    ),
  },
  {
    label: "Typical energy density",
    render: (a) => <ValueCell {...a.energy} />,
  },
  {
    label: "Thermal stability",
    render: (a) => <ValueCell {...a.thermal} />,
  },
  {
    label: "Typical cycle life",
    render: (a) => <ValueCell {...a.cycles} />,
  },
  {
    label: "Why the dendrite risk",
    render: (a) => (
      <span className="text-xs leading-relaxed text-muted-foreground">{a.why}</span>
    ),
  },
  {
    label: "Where you'll find it",
    render: (a) => <span className="text-xs text-foreground/90">{a.usedIn}</span>,
  },
]

function ValueCell({ value, note }: { value: string; note: string }) {
  return (
    <div>
      <p className="text-foreground/90 tabular-nums">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>
    </div>
  )
}

export default function ChemistryComparison() {
  const [focus, setFocus] = useState<string | null>(null)

  return (
    <Panel className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Highlight
        </span>
        {anodes.map((a) => {
          const selected = focus === a.material
          return (
            <button
              key={a.material}
              type="button"
              aria-pressed={selected}
              onClick={() => setFocus(selected ? null : a.material)}
              className={cn(
                "min-h-11 rounded-xl border px-3.5 text-sm font-medium transition-colors sm:min-h-10",
                selected
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-background text-foreground hover:border-brand/50"
              )}
            >
              {a.material}
            </button>
          )
        })}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="anode-comparison-caption"
        className="scroll-fade-x -mx-5 overflow-x-auto px-5 sm:mx-0 sm:px-0"
      >
        <table className="w-full min-w-160 border-separate border-spacing-0 text-sm lg:min-w-0">
          <caption id="anode-comparison-caption" className="sr-only">
            Comparison of anode materials by dendrite growth risk, energy
            density, thermal stability, cycle life, and common uses
          </caption>
          <thead>
            <tr className="text-left">
              <th
                scope="col"
                className="sticky left-0 z-10 w-36 border-b border-border bg-card py-3 pr-4 font-semibold text-foreground/70"
              >
                <span className="sr-only">Property</span>
              </th>
              {anodes.map((a) => (
                <th
                  key={a.material}
                  scope="col"
                  className={cn(
                    "rounded-t-xl border-b border-border px-3 py-3 font-semibold text-balance text-foreground transition-colors duration-200",
                    focus === a.material && "bg-brand/10",
                    focus && focus !== a.material && "text-muted-foreground"
                  )}
                >
                  {a.material}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={row.label} className="align-top">
                <th
                  scope="row"
                  className={cn(
                    "sticky left-0 z-10 bg-card py-3 pr-4 text-left font-medium text-muted-foreground",
                    ri < rows.length - 1 && "border-b border-border/60"
                  )}
                >
                  {row.label}
                </th>
                {anodes.map((a) => (
                  <td
                    key={a.material}
                    className={cn(
                      "px-3 py-3 transition-colors duration-200",
                      ri < rows.length - 1 && "border-b border-border/60",
                      focus === a.material && "bg-brand/10",
                      focus === a.material &&
                        ri === rows.length - 1 &&
                        "rounded-b-xl",
                      focus && focus !== a.material && "opacity-75"
                    )}
                  >
                    {row.render(a)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Illustrative full-cell ranges compiled from general battery literature
        (e.g. Battery University and review articles in{" "}
        <a href="/references#reviews" className="text-brand underline underline-offset-2">
          References
        </a>
        ). Actual values depend on the cathode, cell design, and operating
        conditions.
      </p>
    </Panel>
  )
}