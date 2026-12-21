"use client"

import { FileDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { printSection } from "@/lib/print"

/**
 * Opens the browser's print dialog for one section, where visitors can choose
 * "Save as PDF". Point `targetId` at the element to save.
 */
export function SavePdfButton({
  targetId,
  fileName,
  label = "Save as PDF",
  className,
  variant = "outline",
}: {
  targetId: string
  fileName: string
  label?: string
  className?: string
  variant?: "outline" | "onBrand"
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const el = document.getElementById(targetId)
        if (el) printSection(el, fileName)
      }}
      className={cn(
        "print-hide inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors",
        variant === "outline" &&
          "border-border bg-card text-foreground hover:border-brand/50",
        variant === "onBrand" &&
          "border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10 focus-visible:outline-primary-foreground",
        className
      )}
    >
      <FileDown aria-hidden="true" className="h-4 w-4" />
      {label}
    </button>
  )
}
