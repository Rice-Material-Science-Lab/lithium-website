"use client"

import { cn } from "@/lib/utils"
import { useEffect, useRef, useState } from "react"

export type Chapter = { id: string; label: string }

function useActiveChapter(ids: string[]) {
  const [active, setActive] = useState<string | null>(null)

  useEffect(() => {
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: "-35% 0px -60% 0px" }
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [ids])

  return active
}

export function ReadingProgress() {
  const barRef = useRef<HTMLDivElement>(null)

  // Fallback for browsers without native CSS scroll-driven animations.
  useEffect(() => {
    const el = barRef.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (
      typeof CSS !== "undefined" &&
      CSS.supports("animation-timeline", "scroll()")
    ) {
      return
    }

    let raf = 0
    const update = () => {
      raf = 0
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight
      const progress =
        scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0
      el.style.transform = `scaleX(${progress})`
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className="reading-progress-bar pointer-events-none fixed inset-x-0 top-0 z-60 h-0.5 origin-left scale-x-0 bg-linear-to-r from-brand via-chart-2 to-chart-1 motion-reduce:hidden"
    />
  )
}


export function ChapterNav({ chapters }: { chapters: Chapter[] }) {
  const [ids] = useState(() => chapters.map((c) => c.id))
  const active = useActiveChapter(ids)
  const activeIndex = chapters.findIndex((c) => c.id === active)

  return (
    <nav
      aria-label="Chapters"
      className="sticky top-28 hidden self-start py-24 lg:block"
    >
      <p className="mb-4 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
        On this page
      </p>
      <ol className="relative space-y-1 border-l border-border">
        {chapters.map((c, i) => {
          const isActive = c.id === active
          const isPast = activeIndex > i
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative -ml-px flex items-baseline gap-2 border-l-2 py-1.5 pl-4 text-sm transition-colors",
                  isActive
                    ? "border-brand font-semibold text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                  isPast && "text-foreground/70"
                )}
              >
                <span className="font-mono text-[11px] tabular-nums opacity-60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {c.label}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}